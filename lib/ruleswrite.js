'use strict';
/**
 * The C2 write protocol for one rule view (B-383, M2-02; fabric-workspace spec
 * `m02-rules.md` C2 "Write protocol"; intake decision 4: every view write is a protected
 * write). One view, under its own lock:
 *
 *   (1) generation test per home: every home commit of this run equals or descends from
 *       the view's sidecar commit for that home, and at least one differs or the view's
 *       hash differs; otherwise stop `superseded-run` (an incomparable mix stops too);
 *   (2) back up the current view through `protect()`, then write `<view>.new` and
 *       `<sidecar>.new` with fsync; both carry the generation id;
 *   (3) receipt `pending` with `{generation, viewSha256, sidecarSha256, staged}`;
 *   (4) rename the sidecar; (5) rename the view; (6) receipt `ok`.
 *
 * Readers take a view only when the view's and the sidecar's generation ids are equal
 * (`read()`); recovery (`recover()`) runs at the start of every run for a `pending`
 * receipt whose lock is free and finishes or abandons the write by hash.
 *
 * The lock: Node has no flock, and the launcher takes no dependency. `<view>.lock` is
 * created exclusively (`wx`) and holds `{pid, at}`; a lock whose process no longer runs is
 * stale and taken over. A builder decision, recorded in the backlog row: the protocol
 * needs mutual exclusion between renders on one machine, which the exclusive create
 * gives; a lock across machines is not asked for (each space renders as its own user).
 *
 * Every filesystem effect goes through `deps` (`fs`, `now`, `pid`, `alive`, `protect`), so
 * the fixtures can kill the protocol after any step (`opts.crashAfter`) and prove the
 * next run recovers.
 */

const nodeFs = require('fs');
const path = require('path');
const crypto = require('crypto');

const RECEIPT_SCHEMA = 'render-receipt/1';
const SIDECAR_SCHEMA = 'rules-sidecar/1';
const REASONS = ['overflow', 'conflict', 'undeliverable', 'source-unreachable', 'write-error', 'superseded-run', 'removed-from-inventory'];
const MARKER = 'rules: generated, do not edit';
// Anchored to a line start: the header is the view's first line, or a block's first line
// in a shared file (intake decision 3); a quoted header inside a line is not the view's.
const GEN_RE = /^(?:<!-- |# )rules: generated, do not edit; generation ([0-9a-f]{64})/m;

const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex');

/** The generation id: sha256 of the snapshot, every home's commit taken together. */
function generationOf(homeCommits) {
  const keys = Object.keys(homeCommits || {}).sort();
  if (!keys.length) throw new Error('a snapshot needs at least one home commit');
  return sha256(JSON.stringify(keys.map((k) => [k, String(homeCommits[k])])));
}

/** The view's first line: its commits, "generated, do not edit" and the generation id. */
function headerLine(homeCommits, generation, comment) {
  const commits = Object.keys(homeCommits).sort().map((k) => `${k}@${String(homeCommits[k]).slice(0, 12)}`).join(' ');
  const text = `${MARKER}; generation ${generation}; commits ${commits}`;
  return comment === 'hash' ? `# ${text}` : `<!-- ${text} -->`;
}

/** The generation id a view's text carries, or null. */
function viewGeneration(text) {
  const m = GEN_RE.exec(String(text || ''));
  return m ? m[1] : null;
}

/**
 * Step (1), pure. `run` and `sidecar` map home name to commit; `descends(home, a, b)`
 * answers true when commit `a` equals or descends from `b`, false when it does not, null
 * when the two cannot be compared. Returns `{go: true}` or `{go: false, reason, detail}`.
 */
function generationTest(run, sidecar, viewSha256, descends, liveSha256) {
  if (!sidecar || !sidecar.registryCommits) return { go: true, detail: 'first-render' };
  // A live view that is gone or not the bytes its sidecar names (a hand edit, a lost
  // rename) is repaired by any run not older than the sidecar.
  const live = liveSha256 === undefined ? sidecar.sha256 : liveSha256;
  const prior = sidecar.registryCommits;
  let differs = false;
  for (const home of Object.keys(run).sort()) {
    if (!(home in prior)) { differs = true; continue; }
    if (run[home] === prior[home]) continue;
    const rel = descends(home, run[home], prior[home]);
    if (rel === true) { differs = true; continue; }
    return { go: false, reason: 'superseded-run', detail: rel === null ? `incomparable:${home}` : `older:${home}` };
  }
  if (!differs && sidecar.sha256 === viewSha256 && live === sidecar.sha256) return { go: false, reason: 'superseded-run', detail: 'same-generation' };
  return { go: true, detail: differs ? 'newer-commits' : (sidecar.sha256 === viewSha256 ? 'repair' : 'new-hash') };
}

function defaults(deps) {
  const d = deps || {};
  return {
    fs: d.fs || nodeFs,
    now: d.now || (() => new Date().toISOString()),
    pid: d.pid || process.pid,
    alive: d.alive || ((pid) => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } }),
    // Every view write is a protected write (intake decision 4): the default is the
    // repository's protect(), which refuses without a home or a backup directory.
    protect: d.protect || require('./apply.js').protect,
    sleep: d.sleep || ((ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms)),
  };
}

function paths(view, receiptsDir) {
  if (!view || !view.id || !view.path) throw new Error('a view needs an id and a path');
  if (!/^[A-Za-z0-9._-]+$/.test(view.id)) throw new Error(`view id ${view.id} is not a bare name`);
  const sidecar = view.sidecar || `${view.path.replace(/\.[^./]+$/, '')}.rules.json`;
  return {
    view: view.path,
    sidecar,
    viewNew: `${view.path}.new`,
    sidecarNew: `${sidecar}.new`,
    lock: `${view.path}.lock`,
    receipt: path.join(receiptsDir, `${view.id}.json`),
  };
}

function readText(fs, file) {
  try { return fs.readFileSync(file, 'utf8'); } catch (e) { if (e.code === 'ENOENT') return null; throw e; }
}
function readJson(fs, file) {
  const t = readText(fs, file);
  if (t === null) return null;
  try { return JSON.parse(t); } catch (e) { return { unreadable: true }; }
}
function syncDir(fs, dir) {
  let fd;
  try { fd = fs.openSync(dir, 'r'); fs.fsyncSync(fd); } catch (e) { /* not every platform opens a directory */ }
  finally { if (fd !== undefined) { try { fs.closeSync(fd); } catch (e) { /* closed */ } } }
}
function writeSynced(fs, file, text, mode) {
  const fd = fs.openSync(file, 'w', mode);
  try { fs.writeFileSync(fd, text, 'utf8'); fs.fsyncSync(fd); } finally { fs.closeSync(fd); }
  fs.chmodSync(file, mode);
}
function hashOf(fs, file) { const t = readText(fs, file); return t === null ? null : sha256(t); }

/** The receipt, written whole through a temporary file and a rename, mode 600. */
function writeReceipt(fs, file, body) {
  fs.mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 });
  const tmp = `${file}.tmp-${process.pid}-${crypto.randomBytes(4).toString('hex')}`;
  writeSynced(fs, tmp, `${JSON.stringify(body, null, 2)}\n`, 0o600);
  fs.renameSync(tmp, file);
  syncDir(fs, path.dirname(file));
}

/**
 * Take `<view>.lock`. The lock's content (`{pid, at, token}`) is written to a temporary
 * file first and linked into place, so no reader ever sees an empty lock. A lock whose
 * process is gone is taken over by renaming it aside and checking that the renamed file
 * is the one judged stale; another taker's fresh lock is linked back. Known limit: a
 * reused pid keeps a dead lock alive until that process ends.
 */
function lock(d, file) {
  const token = crypto.randomBytes(8).toString('hex');
  const body = JSON.stringify({ pid: d.pid, at: d.now(), token });
  for (let i = 0; i < 3; i += 1) {
    const tmp = `${file}.${d.pid}-${token}.tmp`;
    writeSynced(d.fs, tmp, body, 0o600);
    try {
      d.fs.linkSync(tmp, file);
      return { held: true, token };
    } catch (e) {
      if (e.code !== 'EEXIST') throw e;
    } finally {
      try { d.fs.unlinkSync(tmp); } catch (e) { /* gone */ }
    }
    const seen = readText(d.fs, file);
    if (seen === null) continue;
    const holder = (() => { try { return JSON.parse(seen); } catch (e) { return null; } })();
    if (holder && Number.isInteger(holder.pid) && d.alive(holder.pid)) return { held: false, holder };
    const aside = `${file}.${d.pid}-${token}.stale`;
    try { d.fs.renameSync(file, aside); } catch (e) { if (e.code === 'ENOENT') continue; throw e; }
    if (readText(d.fs, aside) !== seen) {
      // Someone took the lock between the read and the rename: give theirs back.
      try { d.fs.linkSync(aside, file); } catch (e) { /* a third taker holds it */ }
      try { d.fs.unlinkSync(aside); } catch (e) { /* gone */ }
      return { held: false, holder: null };
    }
    try { d.fs.unlinkSync(aside); } catch (e) { /* gone */ }
  }
  return { held: false, holder: null };
}
/** Release only the lock this run holds. */
function unlock(d, file, token) {
  const holder = readJson(d.fs, file);
  if (!holder || holder.token !== token) return;
  try { d.fs.unlinkSync(file); } catch (e) { if (e.code !== 'ENOENT') throw e; }
}
function lockFree(d, file) {
  const holder = readJson(d.fs, file);
  if (holder === null) return true;
  return !(holder && Number.isInteger(holder.pid) && d.alive(holder.pid));
}

class Crash extends Error {}

/**
 * Write one view through steps (1) to (6).
 *
 * `input`: `{view: {id, path, sidecar?}, text, homeCommits, ruleIds, markers, machine,
 * space, comment?}`; `text` is the rendered body without its first line, which this
 * module writes. `opts`: `{receiptsDir, home|backupDir, descends, crashAfter}`.
 * Returns `{result, reason?, detail?, generation, receipt}`; `result` is `ok`, `stopped`
 * (step 1 refused, nothing written), `locked` (another render holds the view) or
 * `failed` (`write-error`, the old view left in place).
 */
function write(input, opts, deps) {
  const d = defaults(deps);
  const o = opts || {};
  if (!o.receiptsDir) throw new Error('receiptsDir is required');
  const p = paths(input.view, o.receiptsDir);
  const generation = generationOf(input.homeCommits);
  const viewText = `${headerLine(input.homeCommits, generation, input.comment)}\n${input.text}`;
  const viewSha256 = sha256(viewText);
  const base = { schema: RECEIPT_SCHEMA, view: input.view.id, machine: input.machine || null, space: input.space || null };
  const crash = (n) => { if (o.crashAfter === n) throw new Crash(`killed after step ${n}`); };

  const held = lock(d, p.lock);
  if (!held.held) return { result: 'locked', generation, holder: held.holder };
  let killed = false;
  try {
    const recovered = recoverHeld(d, p, o);
    const sidecarNow = readJson(d.fs, p.sidecar);
    const test = generationTest(input.homeCommits, sidecarNow && !sidecarNow.unreadable ? sidecarNow : null, viewSha256,
      o.descends || (() => null), hashOf(d.fs, p.view));
    if (!test.go) {
      const receipt = { ...base, generation, viewSha256, sidecarSha256: null, staged: null, at: d.now(), result: 'failed', reason: test.reason, detail: test.detail };
      // A stop records itself without overwriting a `pending` receipt the recovery could not
      // settle. A run with nothing new (same commits, same hash) leaves an `ok` receipt as it
      // is: recording it `failed` would open an incident at every unchanged hourly run.
      const prior = readJson(d.fs, p.receipt);
      const unchanged = test.detail === 'same-generation' && prior && prior.result === 'ok' && prior.generation === generation;
      if (!(prior && prior.result === 'pending') && !unchanged) writeReceipt(d.fs, p.receipt, receipt);
      return { result: 'stopped', reason: test.reason, detail: test.detail, generation, recovered };
    }
    crash(1);

    const sidecarText = `${JSON.stringify({ schema: SIDECAR_SCHEMA, generation, registryCommits: input.homeCommits,
      ruleIds: input.ruleIds || [], markers: input.markers || [], sha256: viewSha256 }, null, 2)}\n`;
    const sidecarSha256 = sha256(sidecarText);
    try {
      if (d.protect && readText(d.fs, p.view) !== null) {
        const saved = d.protect(p.view, o);
        if (saved && saved.action === 'backup-failed') throw new Error(`backup failed: ${saved.error}`);
      }
      const mode = (() => { try { return d.fs.statSync(p.view).mode & 0o7777; } catch (e) { return 0o644; } })();
      writeSynced(d.fs, p.viewNew, viewText, mode);
      writeSynced(d.fs, p.sidecarNew, sidecarText, 0o644);
      syncDir(d.fs, path.dirname(p.viewNew));
    } catch (e) {
      if (e instanceof Crash) throw e;
      for (const f of [p.viewNew, p.sidecarNew]) { try { d.fs.unlinkSync(f); } catch (err) { /* absent */ } }
      writeReceipt(d.fs, p.receipt, { ...base, generation, viewSha256, sidecarSha256, staged: null, at: d.now(), result: 'failed', reason: 'write-error', detail: e.message });
      return { result: 'failed', reason: 'write-error', detail: e.message, generation };
    }
    crash(2);

    const pending = { ...base, generation, viewSha256, sidecarSha256, staged: { view: p.viewNew, sidecar: p.sidecarNew },
      paths: { view: p.view, sidecar: p.sidecar }, at: d.now(), result: 'pending', reason: null };
    try {
      writeReceipt(d.fs, p.receipt, pending);
    } catch (e) {
      for (const f of [p.viewNew, p.sidecarNew]) { try { d.fs.unlinkSync(f); } catch (err) { /* absent */ } }
      try { writeReceipt(d.fs, p.receipt, { ...pending, staged: null, at: d.now(), result: 'failed', reason: 'write-error', detail: e.message }); } catch (err) { /* the receipt directory itself failed */ }
      return { result: 'failed', reason: 'write-error', detail: e.message, generation };
    }
    crash(3);
    finish(d, p, pending, 4, crash);
    return { result: 'ok', generation, recovered, receipt: p.receipt };
  } catch (e) {
    // A simulated kill leaves the lock behind, as a dead process would.
    if (e instanceof Crash) killed = true;
    throw e;
  } finally {
    if (!killed) unlock(d, p.lock, held.token);
  }
}

/** Steps (4) to (6) from `from`, for a write in progress or a recovery. */
function finish(d, p, receipt, from, crash) {
  if (from <= 4) { d.fs.renameSync(p.sidecarNew, p.sidecar); syncDir(d.fs, path.dirname(p.sidecar)); crash(4); }
  if (from <= 5) { d.fs.renameSync(p.viewNew, p.view); syncDir(d.fs, path.dirname(p.view)); crash(5); }
  writeReceipt(d.fs, p.receipt, { ...receipt, at: d.now(), result: 'ok', reason: null });
}

/** Recovery by hash for the view whose lock this run holds. */
function recoverHeld(d, p, o) {
  const receipt = readJson(d.fs, p.receipt);
  if (!receipt || receipt.unreadable || receipt.result !== 'pending') return null;
  const h = {
    viewNew: hashOf(d.fs, p.viewNew), sidecarNew: hashOf(d.fs, p.sidecarNew),
    view: hashOf(d.fs, p.view), sidecar: hashOf(d.fs, p.sidecar),
  };
  const none = () => {};
  // The view rename overwrites the live view: back it up first, as the original run did.
  const guard = () => {
    if (readText(d.fs, p.view) === null) return true;
    const saved = d.protect(p.view, o);
    return !(saved && saved.action === 'backup-failed');
  };
  if (h.viewNew === receipt.viewSha256 && (h.sidecarNew === receipt.sidecarSha256 || h.sidecar === receipt.sidecarSha256)) {
    if (!guard()) return 'backup-failed';
    const both = h.sidecarNew === receipt.sidecarSha256;
    finish(d, p, receipt, both ? 4 : 5, none); return both ? 'renamed-both' : 'renamed-view';
  }
  if (h.view === receipt.viewSha256 && h.sidecar === receipt.sidecarSha256) {
    finish(d, p, receipt, 6, none); return 'receipt-ok';
  }
  // Staged files missing and the live files not at the receipt's hashes: the write is
  // abandoned; leftovers go and the run redoes from step (1).
  for (const f of [p.viewNew, p.sidecarNew]) { try { d.fs.unlinkSync(f); } catch (e) { /* absent */ } }
  writeReceipt(d.fs, p.receipt, { ...receipt, at: d.now(), result: 'failed', reason: 'write-error', detail: 'abandoned: staged files missing, redo from step 1' });
  return 'redo';
}

/**
 * Recovery at the start of a run, for one view: settles a `pending` receipt when the
 * view's lock is free. Returns `null` (nothing pending), `locked`, or the action taken.
 */
function recover(view, opts, deps) {
  const d = defaults(deps);
  const p = paths(view, (opts || {}).receiptsDir);
  const receipt = readJson(d.fs, p.receipt);
  if (!receipt || receipt.result !== 'pending') return null;
  if (!lockFree(d, p.lock)) return 'locked';
  const held = lock(d, p.lock);
  if (!held.held) return 'locked';
  try { return recoverHeld(d, p, opts || {}); } finally { unlock(d, p.lock, held.token); }
}

/**
 * The reader's rule: a view is taken only when its generation id equals its sidecar's.
 * Returns `{state: 'coherent', generation, edited}`, `{state: 'incoherent', locked}` (a render
 * holds the view: the reader waits once, then reads `incoherent`, `unmeasured`) or
 * `{state: 'absent'}`.
 */
function read(view, deps) {
  const d = defaults(deps);
  const first = readOnce(d, view);
  if (first.state !== 'incoherent' || !first.locked) return first;
  // A render holds the view: wait for it once, then read again; still incoherent is final.
  d.sleep((view && view.waitMs) || 1000);
  return readOnce(d, view);
}
function readOnce(d, view) {
  const p = paths({ id: view.id || 'v', path: view.path, sidecar: view.sidecar }, '/');
  const text = readText(d.fs, p.view);
  const side = readJson(d.fs, p.sidecar);
  if (text === null && side === null) return { state: 'absent' };
  const g = viewGeneration(text);
  // The spec's rule is the generation ids alone; a byte changed by hand is `render --check`'s.
  if (g && side && !side.unreadable && side.generation === g) return { state: 'coherent', generation: g, edited: side.sha256 !== sha256(text) };
  return { state: 'incoherent', locked: !lockFree(d, p.lock) };
}

module.exports = { write, recover, read, generationTest, generationOf, headerLine, viewGeneration, paths, RECEIPT_SCHEMA, SIDECAR_SCHEMA, REASONS, Crash };
