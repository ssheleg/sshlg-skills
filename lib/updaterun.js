#!/usr/bin/env node
'use strict';

/**
 * The unattended set update: run the launcher while the operator is idle, record
 * what happened, exit.
 *
 * **Why idle and not session start.** Skills load AT session start, so an update
 * landing there reaches the operator only in the NEXT session — which is what
 * the session-start NOTICE already achieves, at the cost of a session start that
 * waits on npm. `idle_prompt` costs nothing: nobody is waiting on the model, and
 * the next session begins already fresh.
 *
 * **What it is allowed to do, and what it is not.** It runs the family launcher,
 * which updates every pack as a SET — never a member on its own clock, which
 * is the drift Claude Code's per-marketplace `autoUpdate` flag would produce and
 * the reason this pack leaves that flag alone. It writes the routing block only
 * through the launcher's own `protect()` path, where `authored` precedence keeps
 * the operator's wording and a copy is taken before every write. It re-applies
 * skill visibility only where the operator consented — `visibility --apply` left
 * `applied: true` in `~/.sshlg-skills/visibility.json` — and only on the hosts that
 * record lists: an unattended run never extends hiding to a host nobody applied it
 * on, never re-hides after `--revert`, and a host it cannot write is reported as
 * degraded rather than failing the run.
 *
 * **It records rather than reports.** Nothing reads its stdout; the next session
 * reads the cache and says what happened — including when it FAILED, because an
 * unattended mechanism that fails quietly is worse than one that never ran.
 *
 * **`--scheduled` (B-323).** The nightly job (`lib/updatesched.js`) runs this from the
 * launcher's own copy under `~/.sshlg-skills/scheduler/`, on a machine where no session may
 * have run: so it asks the registry first (what `updateprobe.js` does at session start), then
 * runs only on `update.mode auto` with a newer set out and no attempt in the last day, the same
 * `shouldAutoUpdate` the idle hook asks. Both write one `updateCheck` record.
 */

const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFile } = require('child_process');

const chk = require('./updatecheck.js');

const DIR = path.join(os.homedir(), '.sshlg-skills');
const TIMEOUT_MS = 1000 * 60 * 10;

const store = require('./store.js');
const STATE = path.join(DIR, 'state.json');

/**
 * Merge into `updateCheck` through the one writer (temp file, rename, 0600), as a function
 * of the file at write time (fix round 2, I): the registry probe and the session-start hook
 * write other sub-keys of the same object, and a caller-side read-modify-write erased theirs.
 */
function save(sub) {
  try {
    store.writeJson(STATE, store.nested('updateCheck', sub, { schemaVersion: store.STATE_SCHEMA }));
  } catch (e) { /* an unwritable cache means the next idle tries again */ }
}

const from = require('../package.json').version;
const SCHEDULED = process.argv.includes('--scheduled');

/**
 * Whether the launcher's exit says "another update holds the lock": exit 75, the code every
 * published launcher since 1.56.0 uses. Exit 2 is a usage error, a failure. (Until 1.59.1 an
 * exit 2 with an `update: refused —` line was also read as busy; no published launcher ever
 * refused with 2 — only pre-release builds of #192 did — so that branch is gone, B-178.)
 */
function isBusy(code) {
  return code === require('./updatelock.js').BUSY_EXIT;
}

/**
 * Where `update` writes how it ended (B-323): a Codex that holds its native plugins makes the
 * launcher exit 1 while everything else updated, and that is a partial success, not FAILED.
 */
const OUTCOME = path.join(DIR, `update-outcome.${process.pid}.json`);
function outcome() {
  try {
    const o = JSON.parse(fs.readFileSync(OUTCOME, 'utf8'));
    return o && typeof o === 'object' ? o : {};
  } catch (e) { return {}; } finally { try { fs.unlinkSync(OUTCOME); } catch (_) { /* never written */ } }
}

/**
 * What `npx --yes <spec> update` installs (1.97.7, lib/updatesource.js): `sshlg-skills@latest` on
 * an npm machine; on a git machine the tag the last probe answered, or none when no probe has.
 */
function specFor(latest) {
  const cfg = require('./config.js').readConfig(os.homedir());
  return require('./updatesource.js').installSpec(cfg, latest, process.env);
}

const SRC = require('./updatesource.js');

/** On a git machine, the tag and the source `npx` will install from; null on an npm machine. */
function gitTarget(latest) {
  const cfg = require('./config.js').readConfig(os.homedir());
  if (SRC.sourceOf(cfg) !== 'git' || !chk.parseVersion(latest)) return null;
  return { version: String(latest).trim(), url: SRC.gitUrl(process.env) };
}

/**
 * B-408 (1.97.9): ask the install source for the exact tag before `npx` runs, and wait for the
 * mirror up to `SSHLG_SKILLS_MIRROR_WAIT_S` (ten minutes). `done(null)` when the tag is there,
 * `done(reason)` when it is not: the reason names the tag and the source.
 */
function preflight(target, done) {
  const wait = SRC.mirrorWaitMs(process.env);
  const poll = Math.max(50, Number(process.env.SSHLG_SKILLS_MIRROR_POLL_MS) || 30000);
  const start = Date.now();
  const ask = () => execFile('git', ['ls-remote', '--tags', '--refs', target.url, 'v*'],
    chk.childOptions(process.platform, { timeout: 30000 }), (err, stdout, stderr) => {
      if (!err && SRC.tagOn(stdout, target.version)) { done(null); return; }
      const waited = Date.now() - start;
      if (waited < wait) { setTimeout(ask, Math.min(poll, wait - waited)); return; }
      done(err
        ? `the tags of ${target.url} could not be read (${SRC.failureReason(stderr) || SRC.failureReason(err.message) || 'git ls-remote failed'}); sshlg-skills v${target.version} was not installed`
        : SRC.missingTag({ version: target.version, url: target.url, newest: SRC.latestFromTags(stdout), waitedMs: waited }));
    });
  ask();
}

/** A failure the next session reads (`reason`, `spec`) and the scheduler's log shows (stderr). */
function fail(spec, reason) {
  save(Object.assign(chk.ranRecord(from, null, false, Date.now()), { reason, spec }));
  process.stderr.write(`[sshlg-skills] unattended update FAILED: ${reason}\n`);
}

function cachedLatest() {
  try { return (JSON.parse(fs.readFileSync(STATE, 'utf8')).updateCheck || {}).latest || null; } catch (e) { return null; }
}

function runUpdate(spec, target) {
  // A git machine whose probe has not answered yet has no tag to pin: nothing runs, and the
  // next probe writes one (an unpinned spec would be npm's `latest` again).
  if (!spec) process.exit(0);
  if (target) {
    preflight(target, (missing) => {
      if (!missing) { install(spec); return; }
      fail(spec, missing);
      process.exit(0);
    });
    return;
  }
  install(spec);
}

function install(spec) {
  // Stamp BEFORE running, not after: a launcher that hangs or is killed mid-run would
  // otherwise leave no record and be retried on every single idle ping. The stamp CLEARS the
  // previous outcome (fix round 2, B) — `ranAt` beside the last run's `ok/from/to` read as this
  // attempt's outcome while it ran — and the outcome it cleared is kept here, read in the same
  // locked write, so a busy exit can put all of it back.
  let previous = {};
  try {
    store.writeJson(STATE, (cur) => {
      previous = Object.assign({}, cur.updateCheck);
      return store.nested('updateCheck', chk.startRecord(Date.now()), { schemaVersion: store.STATE_SCHEMA })(cur);
    });
  } catch (e) { /* an unwritable cache: the run still happens, and says nothing next session */ }

  execFile('npx', ['--yes', spec, 'update'],
    chk.childOptions(process.platform, { timeout: TIMEOUT_MS, maxBuffer: 1024 * 1024 * 8,
      // The job marks its own update, so it never re-registers the job it runs inside (B-323).
    env: Object.assign({}, process.env, { SSHLG_SKILLS_OUTCOME: OUTCOME },
      SCHEDULED ? { SSHLG_SKILLS_JOB: '1' } : {}) }),
    (err, stdout, stderr) => {
      // Exit 75 (EX_TEMPFAIL) is `update.lock` held by another update (the operator's, Fabric
      // Dashboards'): busy, not failed (fix round #4; its own code since the final polish —
      // exit 2 is a usage error). The whole previous outcome goes back (fix round 2, B), so no
      // FAILED line is printed for an attempt that never ran, and `busyAt` makes the next idle
      // wait ten minutes before trying again (G).
      if (err && isBusy(err.code)) {
        save(chk.busyRecord(Date.now(), previous));
        process.exit(0);
        return;
      }
      // Unknown is its own answer. This used to fall back to `from`, which records
      // "the version did not move" — and `ranLine` is silent on that, so an update
      // that DID move the set would tell the operator nothing and they would keep
      // running the old one in this session. A null `to` is reported as a real
      // update whose version could not be read (FIX-RT-01).
      let to = null;
      try {
        // Read the version the launcher just installed, not the one this process
        // started with — this file is the OLD copy while it runs. The nightly job reads
        // the copy it runs from, which `update` refreshes the same way (B-323).
        const p = path.join(DIR, SCHEDULED ? 'scheduler' : 'runtime', 'package.json');
        if (fs.existsSync(p)) to = JSON.parse(fs.readFileSync(p, 'utf8')).version || null;
      } catch (e) { /* stays null, and the record says unknown rather than unchanged */ }
      const end = outcome();
      const deferred = Boolean(err && end.codexDeferredOnly === true);
      if (err && !deferred) {
        // B-408: the reason goes into the record and the scheduler's log, never only `ok: false`.
        fail(spec, SRC.failureReason(stderr) || SRC.failureReason(stdout)
          || `\`npx --yes ${spec} update\` exited ${err.code == null ? 'without a code' : err.code}`);
        process.exit(0);
        return;
      }
      save(Object.assign(chk.ranRecord(from, to, true, Date.now(), deferred), { reason: undefined, spec: undefined }));
      process.exit(0);
    });
}

if (!SCHEDULED) {
  const latest = cachedLatest();
  runUpdate(specFor(latest), gitTarget(latest));
} else {
  // The nightly job: decide from a fresh answer of the registry, not a cache a session wrote.
  const cfg = require('./config.js').readConfig(os.homedir());
  if (require('./config.js').updateMode(cfg) !== 'auto') process.exit(0);
  const ask = require('./updatesource.js').probe(cfg, process.env);
  execFile(ask.cmd, ask.args, chk.childOptions(process.platform, { timeout: 30000 }), (err, stdout) => {
    // No answer, no decision: a cache a session wrote days ago is not tonight's registry.
    const latest = err ? null : ask.parse(stdout);
    if (!latest) process.exit(0);
    try {
      store.writeJson(STATE, store.nested('updateCheck', chk.record(latest, Date.now()),
        { schemaVersion: store.STATE_SCHEMA }));
    } catch (e) { process.exit(0); /* an unwritten answer means no run */ }
    let st = {};
    try { st = JSON.parse(fs.readFileSync(STATE, 'utf8')); } catch (e) { st = {}; }
    const cache = Object.assign({}, st.updateCheck, { self: from });
    if (chk.shouldAutoUpdate(cfg, cache, Date.now(), chk.SCHEDULED_INTERVAL_MS).run) runUpdate(specFor(latest), gitTarget(latest));
    else process.exit(0);
  });
}
