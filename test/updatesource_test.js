#!/usr/bin/env node
'use strict';
require('./tmproot.js').isolate(); // B-350: no inherited host config root reaches this suite or its children
// Fixtures for lib/updatesource.js: where the updater reads the newest set and what it runs,
// and the refusal of an update command that would roll the machine back (1.97.7).
//
// Measured 2026-12-02: npm's `latest` stayed at 1.92.7 (B-381, the owner's 2FA), the Mac Studio
// ran 1.96.0 from a git tag, and `~/.sshlg-skills/runtime/package.json` on the MacBook was
// rewritten to 1.92.7 at 2026-12-01 12:57 local by `npx --yes sshlg-skills@latest update`.

const assert = require('assert');
const S = require('../lib/updatesource.js');
const config = require('../lib/config.js');
const fs = require('fs');
const os = require('os');
const path = require('path');

let n = 0;
function t(name, fn) { fn(); n += 1; console.log(`  ok  ${name}`); }

// --- the source ------------------------------------------------------------------------
t('the source is npm by default and for anything unknown', () => {
  assert.strictEqual(S.sourceOf({}), 'npm');
  assert.strictEqual(S.sourceOf(null), 'npm');
  assert.strictEqual(S.sourceOf({ update: { source: 'ftp' } }), 'npm');
  assert.strictEqual(S.sourceOf({ update: { source: 'git' } }), 'git');
});

t('the git URL is the public repository unless SSHLG_SKILLS_GIT_URL names another', () => {
  assert.strictEqual(S.gitUrl({}), 'https://github.com/ssheleg/sshlg-skills.git');
  assert.strictEqual(S.gitUrl({ SSHLG_SKILLS_GIT_URL: 'ssh://git@127.0.0.1:2222/sshlg/sshlg-skills.git' }),
    'ssh://git@127.0.0.1:2222/sshlg/sshlg-skills.git');
});

// --- the newest tag ----------------------------------------------------------------------
t('the newest release tag wins by version, not by listing order or text order', () => {
  const out = [
    'a1\trefs/tags/v1.9.0', 'a2\trefs/tags/v1.96.0', 'a3\trefs/tags/v1.100.0',
    'a4\trefs/tags/v1.96.0^{}', 'a5\trefs/tags/v1.97.0-rc.1', 'a6\trefs/tags/release-2', 'a7\trefs/tags/v2',
  ].join('\n') + '\n';
  assert.strictEqual(S.latestFromTags(out), '1.100.0');
});

t('no release tag at all answers null, never a guess', () => {
  assert.strictEqual(S.latestFromTags(''), null);
  assert.strictEqual(S.latestFromTags('a\trefs/tags/nightly\n'), null);
  assert.strictEqual(S.latestFromTags(undefined), null);
});

t('the probe asks npm for npm and git ls-remote for git', () => {
  const npm = S.probe({}, {});
  assert.deepStrictEqual([npm.cmd, npm.args], ['npm', ['view', 'sshlg-skills', 'version']]);
  assert.strictEqual(npm.parse('1.92.7\n'), '1.92.7');
  const git = S.probe({ update: { source: 'git' } }, {});
  assert.deepStrictEqual([git.cmd, git.args],
    ['git', ['ls-remote', '--tags', '--refs', 'https://github.com/ssheleg/sshlg-skills.git', 'v*']]);
  assert.strictEqual(git.parse('x\trefs/tags/v1.97.0\nx\trefs/tags/v1.96.0\n'), '1.97.0');
});

// --- what runs -----------------------------------------------------------------------------
t('npm runs sshlg-skills@latest, as every launcher before 1.97.7 did', () => {
  assert.strictEqual(S.installSpec({}, '1.97.0', {}), 'sshlg-skills@latest');
});

t('git runs the tag through npx: github shorthand for the public repository', () => {
  assert.strictEqual(S.installSpec({ update: { source: 'git' } }, '1.97.0', {}), 'github:ssheleg/sshlg-skills#v1.97.0');
});

t('git with another repository runs git+<url>#v<version>', () => {
  const env = { SSHLG_SKILLS_GIT_URL: 'ssh://git@127.0.0.1:2222/sshlg/sshlg-skills.git' };
  assert.strictEqual(S.installSpec({ update: { source: 'git' } }, '1.97.0', env),
    'git+ssh://git@127.0.0.1:2222/sshlg/sshlg-skills.git#v1.97.0');
});

t('git with no known version runs nothing rather than an unpinned spec', () => {
  assert.strictEqual(S.installSpec({ update: { source: 'git' } }, null, {}), null);
  assert.strictEqual(S.installSpec({ update: { source: 'git' } }, 'latest', {}), null);
});

// --- the rollback refusal --------------------------------------------------------------------
const exe = require('../lib/hygiene.js').executablePart;
const git = { update: { source: 'git' } };

t('the command that rolled the MacBook back is refused on a git-source machine', () => {
  const r = S.rollback('npx --yes sshlg-skills@latest update', { config: git, installed: '1.97.0', latest: '1.97.0', executablePart: exe });
  assert.ok(r, 'refused');
  assert.match(r.reason, /update\.source git/);
  assert.strictEqual(r.remedy, 'npx --yes github:ssheleg/sshlg-skills#v1.97.0 update');
});

t('on an npm machine it is refused when npm\'s latest is older than what is installed', () => {
  const r = S.rollback('npx --yes sshlg-skills@latest update', { config: {}, installed: '1.96.0', latest: '1.92.7', executablePart: exe });
  assert.ok(r, 'refused');
  assert.match(r.reason, /1\.92\.7.*1\.96\.0/);
  assert.strictEqual(r.remedy, 'npx --yes github:ssheleg/sshlg-skills#v1.96.0 update');
});

t('on an npm machine at or behind npm\'s latest the command passes', () => {
  assert.strictEqual(S.rollback('npx --yes sshlg-skills@latest update', { config: {}, installed: '1.92.7', latest: '1.92.7', executablePart: exe }), null);
  assert.strictEqual(S.rollback('npx --yes sshlg-skills@latest update', { config: {}, installed: '1.92.6', latest: '1.92.7', executablePart: exe }), null);
});

t('an unknown installed or latest version on an npm machine passes: no refusal from a guess', () => {
  assert.strictEqual(S.rollback('npx --yes sshlg-skills@latest update', { config: {}, installed: null, latest: '1.92.7', executablePart: exe }), null);
  assert.strictEqual(S.rollback('npx --yes sshlg-skills@latest update', { config: {}, installed: '1.96.0', latest: null, executablePart: exe }), null);
});

t('the forms that reach npm are refused: bare name, npm exec, -y, a pinned old version', () => {
  const ctx = { config: git, installed: '1.97.0', latest: '1.97.0', executablePart: exe };
  for (const c of ['npx sshlg-skills update', 'npx -y sshlg-skills@latest update --verbose',
    'npm exec --yes sshlg-skills@latest -- update', 'cd ~ && npx --yes sshlg-skills@1.92.7 update',
    'env -u CLAUDE_CONFIG_DIR npx --yes sshlg-skills@latest update']) {
    assert.ok(S.rollback(c, ctx), c);
  }
});

// Fabric CEO, order 7b27679d (2026-12-03): the Studio's `sshlg` space ran `update` and got agent-sync
// 1.23.7 (0e9eb5fd) while its source and the other spaces were on 1.23.11 (1e17e2b2). Cause: `update`
// installs the member commits of the launcher that runs it (claude-plugin-pins.json, the catalog's `sha`,
// claude_plugin_source_test.js), never a local checkout; that space's launcher is npm's `latest`,
// 1.92.7, whose agent-sync gitlink is 0e9eb5fd (so are 1.96.0's and 1.97.0's; 1.97.1 moved it), and npm
// cannot move past 1.92.7 until B-381's token exists. Nothing refuses it there: installed equals latest.
t('7b27679d: an npm space at npm\'s latest is not stopped, so it keeps 1.92.7\'s member pins', () => {
  assert.strictEqual(S.rollback('npx --yes sshlg-skills@latest update', { config: {}, installed: '1.92.7', latest: '1.92.7', executablePart: exe }), null);
  assert.strictEqual(S.installSpec({}, '1.92.7', {}), 'sshlg-skills@latest');
});

t('7b27679d: the cure is the git source, which installs the newest tag and so its pins', () => {
  const probe = S.probe(git, {});
  const newest = probe.parse('x\trefs/tags/v1.92.7\nx\trefs/tags/v1.97.1\nx\trefs/tags/v1.97.7\n');
  assert.strictEqual(newest, '1.97.7');
  assert.strictEqual(S.installSpec(git, newest, {}), 'github:ssheleg/sshlg-skills#v1.97.7');
  // Once moved, the space's old habit is refused instead of pulling 1.92.7's pins back.
  const r = S.rollback('npx --yes sshlg-skills@latest update', { config: git, installed: '1.97.7', latest: '1.92.7', executablePart: exe });
  assert.ok(r, 'refused');
  assert.strictEqual(r.remedy, 'npx --yes github:ssheleg/sshlg-skills#v1.97.7 update');
});

t('7b27679d: this tree pins agent-sync 1.23.11 at 1e17e2b2 in every pin record', () => {
  const root = path.resolve(__dirname, '..');
  const m = JSON.parse(fs.readFileSync(path.join(root, 'skills.json'), 'utf8')).skills.find((s) => s.name === 'agent-sync');
  const c = JSON.parse(fs.readFileSync(path.join(root, 'claude-plugin-pins.json'), 'utf8')).members.find((s) => s.name === 'agent-sync');
  const [maj, min, pat] = m.version.split('.').map(Number);
  assert.ok(maj > 1 || (maj === 1 && (min > 23 || (min === 23 && pat >= 11))), `agent-sync ${m.version} is behind 1.23.11`);
  assert.strictEqual(c.version, m.version);
  assert.strictEqual(c.commit, m.commit);
});

t('the forms that do not reach npm pass: the git spec, the local launcher, other subcommands', () => {
  const ctx = { config: git, installed: '1.97.0', latest: '1.97.0', executablePart: exe };
  for (const c of ['npx --yes github:ssheleg/sshlg-skills#v1.97.0 update', 'node bin/sshlg-skills.js update',
    'npx sshlg-skills list', 'npx --yes sshlg-skills@latest config set update.source git',
    'npm view sshlg-skills version', 'npx --yes sshlg-skills@1.97.0 update']) {
    assert.strictEqual(S.rollback(c, ctx), null, c);
  }
});

t('a pinned version newer than npm\'s latest is not a rollback on an npm machine', () => {
  assert.strictEqual(S.rollback('npx --yes sshlg-skills@1.96.0 update', { config: {}, installed: '1.96.0', latest: '1.92.7', executablePart: exe }), null);
  assert.ok(S.rollback('npx --yes sshlg-skills@1.92.7 update', { config: {}, installed: '1.96.0', latest: '1.92.7', executablePart: exe }));
});

t('quoted text is not judged: a heredoc body for a non-shell and a comment pass', () => {
  const ctx = { config: git, installed: '1.97.0', latest: '1.97.0', executablePart: exe };
  assert.strictEqual(S.rollback("cat > note.md <<'EOF'\nnpx --yes sshlg-skills@latest update\nEOF", ctx), null);
  assert.strictEqual(S.rollback('# npx --yes sshlg-skills@latest update', ctx), null);
});

t('the remedy names the git tag only when a version is known, else the tag listing', () => {
  const r = S.rollback('npx sshlg-skills@latest update', { config: git, installed: null, latest: null, executablePart: exe });
  assert.ok(r);
  assert.match(r.remedy, /git ls-remote --tags https:\/\/github\.com\/ssheleg\/sshlg-skills\.git/);
});

// --- config ---------------------------------------------------------------------------------
t('config set update.source git is stored, npm deletes the key, anything else is refused', () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'updatesource-'));
  try {
    config.setUpdateSource(home, 'git');
    assert.strictEqual(config.readConfig(home).update.source, 'git');
    assert.strictEqual(S.sourceOf(config.readConfig(home)), 'git');
    config.setUpdateSource(home, 'npm');
    assert.strictEqual((config.readConfig(home).update || {}).source, undefined);
    assert.throws(() => config.setUpdateSource(home, 'ftp'), /npm, git/);
  } finally { fs.rmSync(home, { recursive: true, force: true }); }
});

// --- the session notice --------------------------------------------------------------------
t('the session notice on a git machine names the tag command, on npm the old one', () => {
  const chk = require('../lib/updatecheck.js');
  assert.match(chk.line('1.96.0', '1.97.0', { update: { source: 'git' } }), /npx --yes github:ssheleg\/sshlg-skills#v1\.97\.0 update/);
  assert.match(chk.line('1.96.0', '1.97.0', {}), /npx sshlg-skills@latest update/);
});

// --- the hook process ------------------------------------------------------------------------
const { spawnSync } = require('child_process');
function hook(home, command) {
  const env = Object.assign({}, process.env, { HOME: home, USERPROFILE: home, SSHLG_SKILLS_NO_PROBE: '1' });
  const r = spawnSync(process.execPath, [path.join(__dirname, '..', 'hooks', 'pre-tool-use.js')],
    { input: JSON.stringify({ hook_event_name: 'PreToolUse', tool_name: 'Bash', tool_input: { command } }), encoding: 'utf8', env });
  try { return JSON.parse(r.stdout); } catch (e) { return null; }
}
const decision = (out) => (out && out.hookSpecificOutput ? out.hookSpecificOutput.permissionDecision : null);
const installed = require('../package.json').version;

t('the hook refuses the rollback on a git machine and names the tag; other commands pass', () => {
  const home = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'updatesource-hook-')));
  try {
    config.setUpdateSource(home, 'git');
    const out = hook(home, 'npx --yes sshlg-skills@latest update');
    assert.strictEqual(decision(out), 'deny');
    assert.match(out.hookSpecificOutput.permissionDecisionReason, new RegExp(`github:ssheleg/sshlg-skills#v${installed.replace(/\./g, '\\.')} update`));
    assert.notStrictEqual(decision(hook(home, `npx --yes github:ssheleg/sshlg-skills#v${installed} update`)), 'deny');
    assert.notStrictEqual(decision(hook(home, 'npx sshlg-skills list')), 'deny');
  } finally { fs.rmSync(home, { recursive: true, force: true }); }
});

t('the hook refuses npm latest older than installed on an npm machine, from the cached answer', () => {
  const home = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'updatesource-hook-')));
  try {
    fs.mkdirSync(path.join(home, '.sshlg-skills'), { recursive: true });
    fs.writeFileSync(path.join(home, '.sshlg-skills', 'state.json'), JSON.stringify({ updateCheck: { latest: '1.0.0', at: 1 } }));
    assert.strictEqual(decision(hook(home, 'npx --yes sshlg-skills@latest update')), 'deny');
    fs.writeFileSync(path.join(home, '.sshlg-skills', 'state.json'), JSON.stringify({ updateCheck: { latest: '999.0.0', at: 1 } }));
    assert.notStrictEqual(decision(hook(home, 'npx --yes sshlg-skills@latest update')), 'deny');
  } finally { fs.rmSync(home, { recursive: true, force: true }); }
});

t('a broken state file or config passes: hooks never break a session', () => {
  const home = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'updatesource-hook-')));
  try {
    fs.mkdirSync(path.join(home, '.sshlg-skills'), { recursive: true });
    fs.writeFileSync(path.join(home, '.sshlg-skills', 'state.json'), '{not json');
    fs.writeFileSync(path.join(home, '.sshlg-skills', 'config.json'), '{not json');
    assert.notStrictEqual(decision(hook(home, 'npx --yes sshlg-skills@latest update')), 'deny');
  } finally { fs.rmSync(home, { recursive: true, force: true }); }
});


// --- a tag the primary forge has and the install source does not yet (B-408, 1.97.9) --------
// Measured 2026-12-04 (Fabric CEO, request d94980e3, found by task-pipeline-8a): releases are
// tagged on Forgejo first (order 722) and GitHub, where `npx github:` installs from, gets the tag
// when the mirror runs. A git machine asked for a tag GitHub did not hold yet; `npx` failed, the
// unattended runner kept only `ok: false`, printed nothing (the launchd log stayed empty), and the
// next session said "FAILED: run `npx sshlg-skills@latest update` to see why", which on a git
// machine is the rollback command the hook refuses.
t('a tag is on the source only when ls-remote lists it exactly', () => {
  const out = 'a\trefs/tags/v1.97.6\nb\trefs/tags/v1.97.70\nc\trefs/tags/v1.97.7-rc.1\n';
  assert.strictEqual(S.tagOn(out, '1.97.7'), false);
  assert.strictEqual(S.tagOn(out, '1.97.6'), true);
  assert.strictEqual(S.tagOn(out + 'd\trefs/tags/v1.97.7\n', '1.97.7'), true);
  assert.strictEqual(S.tagOn('', '1.97.7'), false);
  assert.strictEqual(S.tagOn(out, 'garbage'), false);
});

t('the mirror wait is ten minutes unless SSHLG_SKILLS_MIRROR_WAIT_S names another, 0 for none', () => {
  assert.strictEqual(S.mirrorWaitMs({}), 10 * 60 * 1000);
  assert.strictEqual(S.mirrorWaitMs({ SSHLG_SKILLS_MIRROR_WAIT_S: '0' }), 0);
  assert.strictEqual(S.mirrorWaitMs({ SSHLG_SKILLS_MIRROR_WAIT_S: '90' }), 90 * 1000);
  assert.strictEqual(S.mirrorWaitMs({ SSHLG_SKILLS_MIRROR_WAIT_S: 'soon' }), 10 * 60 * 1000);
  assert.strictEqual(S.mirrorWaitMs({ SSHLG_SKILLS_MIRROR_WAIT_S: '-5' }), 10 * 60 * 1000);
});

t('the missing-tag error names the tag, the source, its newest tag and the wait', () => {
  const m = S.missingTag({ version: '1.97.7', url: 'https://github.com/ssheleg/sshlg-skills.git', newest: '1.97.6', waitedMs: 600000 });
  for (const part of ['v1.97.7', 'https://github.com/ssheleg/sshlg-skills.git', 'v1.97.6', '10 min', 'nothing was installed']) {
    assert.ok(m.includes(part), `${part} missing from: ${m}`);
  }
  const none = S.missingTag({ version: '1.97.7', url: 'https://example.org/x.git', newest: null, waitedMs: 0 });
  assert.ok(none.includes('no release tag') && !none.includes('waited'), none);
  const cred = S.missingTag({ version: '1.97.7', url: 'https://u:tok@forge.example/x.git', newest: null, waitedMs: 0 });
  assert.ok(!cred.includes('tok') && cred.includes('https://***@forge.example/x.git'), cred);
});

t('a failed install keeps its last error line, without credentials, at most 300 characters', () => {
  const err = 'npm warn exec x\nnpm error code 128\nnpm error fatal: unable to access https://user:s3cr3t@github.com/ssheleg/sshlg-skills.git/\n\n';
  const r = S.failureReason(err);
  assert.ok(r.includes('unable to access') && !r.includes('s3cr3t') && r.includes('https://***@github.com'), r);
  assert.ok(S.failureReason('x'.repeat(1000)).length <= 300);
  assert.strictEqual(S.failureReason(''), null);
  assert.strictEqual(S.failureReason(undefined), null);
});

if (process.platform !== 'win32') {
  const { spawnSync } = require('child_process');
  const RUNNER = path.join(__dirname, '..', 'lib', 'updaterun.js');
  // The idle runner on a git machine whose cache names `latest`; `git` and `npx` are stubs.
  function idleRun({ latest, tags, tagsLater, npx, env }) {
    const home = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'updatesource-run-')));
    const stubs = fs.mkdtempSync(path.join(os.tmpdir(), 'updatesource-stubs-'));
    const count = path.join(home, 'git-calls');
    const lines = (vs) => vs.map((v) => `x\trefs/tags/v${v}`).join('\\n');
    fs.writeFileSync(path.join(stubs, 'git'), '#!/bin/sh\n'
      + `n=$(cat "${count}" 2>/dev/null || echo 0); n=$((n+1)); echo $n > "${count}"\n`
      + (tagsLater ? `if [ $n -ge 2 ]; then printf '${lines(tagsLater)}\\n'; exit 0; fi\n` : '')
      + `printf '${lines(tags)}\\n'\n`, { mode: 0o755 });
    fs.writeFileSync(path.join(stubs, 'npx'), `#!/bin/sh\necho "$*" > "$HOME/npx-ran"\n${npx || 'exit 0'}\n`, { mode: 0o755 });
    fs.mkdirSync(path.join(home, '.sshlg-skills'), { recursive: true });
    fs.writeFileSync(path.join(home, '.sshlg-skills', 'config.json'), JSON.stringify({ update: { source: 'git' } }));
    fs.writeFileSync(path.join(home, '.sshlg-skills', 'state.json'), JSON.stringify({ updateCheck: { at: 1, latest } }));
    const r = spawnSync(process.execPath, [RUNNER], { encoding: 'utf8', timeout: 60000,
      env: Object.assign({}, process.env, { HOME: home, USERPROFILE: home, PATH: `${stubs}:${process.env.PATH}`,
        SSHLG_SKILLS_MIRROR_WAIT_S: '0' }, env || {}) });
    let st = {};
    try { st = JSON.parse(fs.readFileSync(path.join(home, '.sshlg-skills', 'state.json'), 'utf8')); } catch (_) { st = {}; }
    const ran = fs.existsSync(path.join(home, 'npx-ran')) ? fs.readFileSync(path.join(home, 'npx-ran'), 'utf8').trim() : null;
    const out = { code: r.status, stderr: r.stderr || '', ran, uc: st.updateCheck || {} };
    fs.rmSync(home, { recursive: true, force: true });
    fs.rmSync(stubs, { recursive: true, force: true });
    return out;
  }
  const chk = require('../lib/updatecheck.js');

  t('a tag GitHub does not hold yet: nothing runs, the error names tag and source, the record keeps it', () => {
    const r = idleRun({ latest: '1.97.7', tags: ['1.97.5', '1.97.6'] });
    assert.strictEqual(r.ran, null, `npx ran for a tag the source does not hold: ${r.ran}`);
    assert.ok(/v1\.97\.7/.test(r.stderr) && r.stderr.includes('https://github.com/ssheleg/sshlg-skills.git'),
      `the launchd log gets nothing to read: ${JSON.stringify(r.stderr)}`);
    assert.strictEqual(r.uc.ok, false);
    assert.ok(/v1\.97\.7/.test(r.uc.reason || ''), JSON.stringify(r.uc));
    const line = chk.ranLine(r.uc, Date.now());
    assert.ok(line.includes('v1.97.7') && !line.includes('sshlg-skills@latest'), line);
  });

  t('the mirror catches up inside the wait: the tag installs', () => {
    const r = idleRun({ latest: '1.97.7', tags: ['1.97.6'], tagsLater: ['1.97.6', '1.97.7'],
      env: { SSHLG_SKILLS_MIRROR_WAIT_S: '5', SSHLG_SKILLS_MIRROR_POLL_MS: '200' } });
    assert.strictEqual(r.ran, '--yes github:ssheleg/sshlg-skills#v1.97.7 update', JSON.stringify(r));
    assert.strictEqual(r.uc.ok, true, JSON.stringify(r.uc));
  });

  t('a failed install says why, in the log and in the record', () => {
    const r = idleRun({ latest: '1.97.7', tags: ['1.97.7'],
      npx: 'echo "npm error code 128" >&2\necho "npm error fatal: remote error: upload-pack: not our ref d3ac3263" >&2\nexit 1' });
    assert.ok(r.ran, 'npx did not run for a tag the source holds');
    assert.strictEqual(r.uc.ok, false);
    assert.ok((r.uc.reason || '').includes('not our ref'), JSON.stringify(r.uc));
    assert.ok(r.stderr.includes('not our ref'), JSON.stringify(r.stderr));
    const line = chk.ranLine(r.uc, Date.now());
    assert.ok(line.includes('not our ref') && line.includes('github:ssheleg/sshlg-skills#v1.97.7') && !line.includes('sshlg-skills@latest'), line);
  });
}

console.log(`PASS: updatesource — ${n} cases`);
