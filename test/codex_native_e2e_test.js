'use strict';
require('./tmproot.js').isolate(); // B-350: no inherited host config root reaches this suite or its children
/**
 * Codex native safety, end to end: `update` defers a version change without deleting
 * an old payload. Catalog state is separate from thread-loaded generations.
 *
 * The real launcher runs as a process. `npx`, `git` and `claude` are shims that log and
 * succeed — except `git ls-tree`, which reaches the real git so the pin's commit is read
 * from this checkout exactly as a run from a clone reads it. `codex` is
 * `test/fixtures/fake-codex.js`, holding its state in a temp file; HOME and CODEX_HOME are
 * sandboxes, and PATH carries no real `codex`, so the machine's own Codex is never reached.
 */
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const BIN = path.join(ROOT, 'bin', 'sshlg-skills.js');
const FAKE = path.join(__dirname, 'fixtures', 'fake-codex.js');
const SKILLS = JSON.parse(fs.readFileSync(path.join(ROOT, 'skills.json'), 'utf8')).skills;
const bySkill = (n) => SKILLS.find((s) => s.name === n);
const PIN = bySkill('agent-sync').version;
const UX = bySkill('super-ux').version;

const REAL_GIT = (() => {
  const r = spawnSync('git', ['--version']);
  if (r.status !== 0) throw new Error('git is needed to read the pin commit');
  for (const d of (process.env.PATH || '').split(path.delimiter)) {
    if (d && fs.existsSync(path.join(d, 'git'))) return path.join(d, 'git');
  }
  return 'git';
})();
const GITLINK = (() => {
  const r = spawnSync(REAL_GIT, ['-C', ROOT, 'ls-tree', 'HEAD', 'skills/agent-sync'], { encoding: 'utf8' });
  const m = /^160000 commit ([0-9a-f]{40})\t/m.exec(r.stdout || '');
  return m ? m[1] : null;
})();

let n = 0;
const tmp = [];
const failures = [];
// Every case runs even after one fails, so a run against a tree without the fix shows
// each case's own verdict rather than the first one's.
function t(name, fn) {
  try { fn(); n++; console.log('  ok  ' + name); }
  catch (e) { failures.push(name); console.log(`FAIL  ${name}\n      ${String(e.message).split('\n')[0]}`); }
}

function sandbox(opts) {
  const o = opts || {};
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'b166-'));
  tmp.push(dir);
  const home = path.join(dir, 'home');
  const codexHome = path.join(dir, 'codex');
  const shims = path.join(dir, 'shims');
  for (const d of [home, codexHome, shims]) fs.mkdirSync(d, { recursive: true });
  const log = path.join(dir, 'calls.log');
  for (const name of ['npx', 'claude']) {
    fs.writeFileSync(path.join(shims, name), `#!/bin/sh\necho "${name} $@" >> "${log}"\nexit 0\n`, { mode: 0o755 });
  }
  fs.writeFileSync(path.join(shims, 'git'),
    `#!/bin/sh\nif [ "$3" = "ls-tree" ]; then exec "${REAL_GIT}" "$@"; fi\necho "git $@" >> "${log}"\nexit 0\n`,
    { mode: 0o755 });
  if (o.codex !== false) {
    fs.writeFileSync(path.join(shims, 'codex'), `#!/bin/sh\nexec "${process.execPath}" "${FAKE}" "$@"\n`, { mode: 0o755 });
  }
  const state = {
    prefix: 'model = "gpt-5"\n\n[marketplaces.other-mk]\nsource_type = "git"\nsource = "https://github.com/someone/other-mk.git"\nref = "v9"\n\n',
    marketplaces: {
      'agent-sync': { source: 'https://github.com/ssheleg/agent-sync.git', ref: 'v1.21.7' },
      'super-ux': { source: 'https://github.com/ssheleg/super-ux.git', ref: `v${UX}` },
    },
    cache: { 'agent-sync@agent-sync': '1.21.7', 'super-ux@super-ux': UX, 'foo@other-mk': '9.0.0' },
    enabled: { 'agent-sync@agent-sync': true, 'super-ux@super-ux': true, 'foo@other-mk': true },
    catalog: {
      'agent-sync': { 'v1.21.7': '1.21.7', [`v${PIN}`]: PIN, HEAD: PIN },
      'super-ux': { [`v${UX}`]: UX },
      'make-skill': { HEAD: '0.31.0' },
    },
    calls: [],
  };
  if (GITLINK) state.catalog['agent-sync'][GITLINK] = PIN;
  (o.edit || (() => {}))(state);
  const statePath = path.join(dir, 'codex-state.json');
  fs.writeFileSync(statePath, JSON.stringify(state));
  if (o.config !== false) {
    // Written the way Codex writes it. The non-family marketplace sits in the prefix, so it
    // is in config.toml but never in the fake's own tables: nothing the hub does reaches it
    // except through the file it reads.
    const tables = Object.entries(state.marketplaces).map(([k, m]) =>
      `[marketplaces.${k}]\nsource_type = "git"\nsource = "${m.source}"\n${m.ref ? `ref = "${m.ref}"\n` : ''}`);
    fs.writeFileSync(path.join(codexHome, 'config.toml'), state.prefix + tables.join('\n'));
  }
  return { dir, home, codexHome, shims, statePath, log };
}

function runUpdate(sb, args, env) {
  const r = spawnSync(process.execPath, [BIN, 'update'].concat(args), {
    cwd: ROOT, encoding: 'utf8', timeout: 180000, stdin: 'ignore',
    env: Object.assign({
      HOME: sb.home, CODEX_HOME: sb.codexHome, FAKE_CODEX_STATE: sb.statePath, NO_COLOR: '1',
      // Claude's source transaction is a separate boundary, not an exit-0 shell stub.
      NODE_OPTIONS: '--require=' + path.join(__dirname, 'fixtures', 'native-transaction-boundary.cjs'),
      PATH: [sb.shims, path.dirname(process.execPath), '/usr/bin', '/bin'].join(path.delimiter),
    }, env || {}),
  });
  return { status: r.status, out: `${r.stdout || ''}${r.stderr || ''}` };
}

const state = (sb) => JSON.parse(fs.readFileSync(sb.statePath, 'utf8'));
const mutating = (sb) => state(sb).calls.filter((c) => !/^(--version|plugin list)/.test(c));

t('an old family plugin is deferred; exact config and old hook payload survive repeated updates', () => {
  const sb = sandbox();
  const cfg = path.join(sb.codexHome, 'config.toml'); const before = fs.readFileSync(cfg);
  const old = path.join(sb.codexHome, 'plugins/cache/agent-sync/agent-sync/1.21.7/probe.sh');
  fs.mkdirSync(path.dirname(old), { recursive: true }); fs.writeFileSync(old, 'echo old-hook\n');
  for (let n = 0; n < 3; n++) {
    const outcome = path.join(sb.home, `outcome-${n}.json`);
    const r = runUpdate(sb, ['--agent', 'codex'], { SSHLG_SKILLS_OUTCOME: outcome });
    assert.strictEqual(r.status, 1, r.out.slice(-1500));
    // B-323: the unattended runner reads this, and records a partial success, not FAILED.
    assert.deepStrictEqual(JSON.parse(fs.readFileSync(outcome, 'utf8')), { ok: false, codexDeferredOnly: true },
      'a run where only Codex held its plugins back was not reported as such');
    assert.ok(r.out.includes('DEFERRED_ACTIVE_GENERATION_SAFETY'));
    assert.deepStrictEqual(mutating(sb), []);
    assert.ok(fs.readFileSync(cfg).equals(before));
    assert.strictEqual(spawnSync('sh', [old], { encoding: 'utf8' }).stdout.trim(), 'old-hook');
    assert.strictEqual(state(sb).cache['agent-sync@agent-sync'], '1.21.7');
  }
  const dir = path.join(sb.home, '.sshlg-skills/codex-deferred');
  const files = fs.readdirSync(dir); assert.strictEqual(files.length, 1, 'identical retries duplicate pending receipt');
  const receipt = JSON.parse(fs.readFileSync(path.join(dir, files[0])));
  assert.strictEqual(receipt.items[0].ref, GITLINK || `v${PIN}`);
  assert.strictEqual(receipt.threadLoadedVersion, 'unknown');
  assert.strictEqual(fs.statSync(path.join(dir, files[0])).mode & 0o777, 0o600);
});

t('Codex held back beside another failing step is not "only Codex" (B-323)', () => {
  const sb = sandbox();
  const job = { darwin: path.join(sb.home, 'Library', 'LaunchAgents', 'me.sshlg.skills.update.plist'),
    linux: path.join(sb.home, '.config', 'systemd', 'user', 'sshlg-skills-update.service') }[process.platform];
  if (!job) return;
  // A folder where the job file goes: the schedule step cannot read it (EISDIR) and fails.
  // Until B-399 this case used a foreign FILE, which no longer fails install or update.
  fs.mkdirSync(job, { recursive: true });
  const outcome = path.join(sb.home, 'outcome.json');
  const r = runUpdate(sb, ['--agent', 'codex'], { SSHLG_SKILLS_OUTCOME: outcome });
  assert.strictEqual(r.status, 1, r.out.slice(-1500));
  assert.ok(r.out.includes('DEFERRED_ACTIVE_GENERATION_SAFETY'));
  assert.ok(/not scheduled: .*EISDIR/.test(r.out), r.out.slice(-1500));
  assert.deepStrictEqual(JSON.parse(fs.readFileSync(outcome, 'utf8')), { ok: false, codexDeferredOnly: false });
  assert.ok(fs.statSync(job).isDirectory());
});

t('B-399 (c): a foreign job file is said and left, and Codex holding back stays "only Codex"', () => {
  const sb = sandbox();
  const job = { darwin: path.join(sb.home, 'Library', 'LaunchAgents', 'me.sshlg.skills.update.plist'),
    linux: path.join(sb.home, '.config', 'systemd', 'user', 'sshlg-skills-update.service') }[process.platform];
  if (!job) return;
  fs.mkdirSync(path.dirname(job), { recursive: true });
  fs.writeFileSync(job, 'not ours\n');
  const outcome = path.join(sb.home, 'outcome.json');
  const r = runUpdate(sb, ['--agent', 'codex'], { SSHLG_SKILLS_OUTCOME: outcome });
  assert.strictEqual(r.status, 1, r.out.slice(-1500)); // Codex held back: the run is still not green
  assert.ok(r.out.includes('DEFERRED_ACTIVE_GENERATION_SAFETY'));
  assert.ok(/not scheduled: .*not written by sshlg-skills/.test(r.out), r.out.slice(-1500));
  assert.ok(/warning: the nightly job at that path is not this launcher's/.test(r.out), r.out.slice(-1500));
  assert.deepStrictEqual(JSON.parse(fs.readFileSync(outcome, 'utf8')), { ok: false, codexDeferredOnly: true });
  assert.strictEqual(fs.readFileSync(job, 'utf8'), 'not ours\n');
});

t('deferred receipt binds the final config after consented visibility reapplication', () => {
  const sb = sandbox();
  const cfg = path.join(sb.codexHome, 'config.toml');
  const addSkill = (name) => {
    const file = path.join(sb.home, '.agents', 'skills', name, 'SKILL.md');
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, `---\nname: ${name}\ndescription: Fixture unused skill.\n---\n# Fixture\n`);
  };
  addSkill('unused-before');
  const consent = spawnSync(process.execPath, [BIN, 'visibility', '--apply'], {
    cwd: ROOT, encoding: 'utf8', timeout: 180000, stdin: 'ignore',
    env: { HOME: sb.home, CODEX_HOME: sb.codexHome, NO_COLOR: '1',
      SSHLG_SKILLS_NO_UPDATE_CHECK: '1',
      PATH: [sb.shims, path.dirname(process.execPath), '/usr/bin', '/bin'].join(path.delimiter) },
  });
  assert.strictEqual(consent.status, 0, consent.stdout + consent.stderr);
  const before = fs.readFileSync(cfg);
  addSkill('unused-after');
  const pending = require('../lib/codex-pending');
  const sha = (bytes) => require('crypto').createHash('sha256').update(bytes).digest('hex');
  let finalBytes;
  for (let i = 0; i < 3; i++) {
    const result = runUpdate(sb, ['--agent', 'codex']);
    assert.strictEqual(result.status, 1, result.out.slice(-2000));
    const after = fs.readFileSync(cfg);
    assert.ok(!after.equals(before), 'fixture never changed visibility config');
    assert.ok(after.toString().includes('unused-after'), 'new skill was not hidden');
    const folder = path.join(sb.home, '.sshlg-skills', 'codex-deferred');
    const names = fs.readdirSync(folder);
    assert.strictEqual(names.length, 1, 'same final config produced distinct receipts');
    const receipt = pending.read(path.join(folder, names[0]));
    assert.strictEqual(receipt.configSha256, sha(after), 'deferred receipt predates own visibility write');
    let calls = 0;
    const observation = pending.observe(receipt, () => {
      calls++;
      return { status: 0, stdout: JSON.stringify({ installed: [
        { pluginId: 'agent-sync@agent-sync', version: '1.21.7', installed: true, enabled: true },
      ] }) };
    });
    assert.strictEqual(observation.status, 'deferred');
    assert.strictEqual(observation.mutationAllowed, false);
    assert.strictEqual(calls, 1, 'fresh receipt refused its own final profile');
    assert.deepStrictEqual(mutating(sb), []);
    if (finalBytes) assert.ok(after.equals(finalBytes), 'repeated update changed final config');
    finalBytes = after;
  }
});

t('already-current native catalog stays current without claiming a loaded-thread generation', () => {
  const sb = sandbox({ edit: (s) => { s.cache['agent-sync@agent-sync'] = PIN; } });
  const r = runUpdate(sb, ['--agent', 'codex']);
  assert.strictEqual(r.status, 0, r.out.slice(-1500));
  assert.deepStrictEqual(mutating(sb), []);
  assert.ok(r.out.includes('thread-loaded generations unknown'));
  assert.ok(!fs.existsSync(path.join(sb.home, '.sshlg-skills/codex-deferred')));
});

t('a non-family marketplace, a plugin already at the pin and one not installed are left alone', () => {
  const sb = sandbox();
  runUpdate(sb, ['--agent', 'codex']);
  const calls = mutating(sb);
  assert.ok(!calls.some((c) => c.includes('other-mk')), `touched other-mk: ${calls}`);
  assert.ok(!calls.some((c) => c.includes('super-ux')), `touched super-ux, already at its pin: ${calls}`);
  assert.ok(!calls.some((c) => c.includes('make-skill')), `installed make-skill into Codex: ${calls}`);
  assert.strictEqual(state(sb).cache['foo@other-mk'], '9.0.0');
  assert.ok(fs.readFileSync(path.join(sb.codexHome, 'config.toml'), 'utf8').includes('[marketplaces.other-mk]'));
});

t('a family-named marketplace from another source is not touched', () => {
  const sb = sandbox({ edit: (s) => { s.marketplaces['agent-sync'].source = '/Users/dev/agent-sync'; } });
  const r = runUpdate(sb, ['--agent', 'codex']);
  assert.strictEqual(r.status, 0, r.out.slice(-1500));
  assert.deepStrictEqual(mutating(sb), []);
  assert.ok(/agent-sync@agent-sync: left alone: marketplace source is \/Users\/dev\/agent-sync/.test(r.out));
});

t('a plugin the operator disabled is not refreshed', () => {
  const sb = sandbox({ edit: (s) => { s.enabled['agent-sync@agent-sync'] = false; } });
  const r = runUpdate(sb, ['--agent', 'codex']);
  assert.deepStrictEqual(mutating(sb), []);
  assert.ok(/agent-sync@agent-sync: left alone: disabled in Codex/.test(r.out));
});

t('update reads Codex one family marketplace at a time; a Codex without -m falls back (B-317)', () => {
  const sb = sandbox({ edit: (s) => { s.enabled['agent-sync@agent-sync'] = false; } });
  const r = runUpdate(sb, ['--agent', 'codex']);
  assert.ok(/agent-sync@agent-sync: left alone: disabled in Codex/.test(r.out), r.out.slice(-1500));
  const lists = state(sb).calls.filter((c) => c.startsWith('plugin list'));
  assert.ok(lists.length > 1 && lists.every((c) => /^plugin list --json -m [a-z0-9.-]+$/.test(c)), String(lists));
  const old = sandbox({ edit: (s) => { s.noScope = true; s.enabled['agent-sync@agent-sync'] = false; } });
  const o = runUpdate(old, ['--agent', 'codex']);
  assert.ok(/agent-sync@agent-sync: left alone: disabled in Codex/.test(o.out), o.out.slice(-1500));
  assert.deepStrictEqual(state(old).calls.filter((c) => c.startsWith('plugin list')).slice(-1), ['plugin list --json']);
});

t('Codex absent: skipped with a named reason, exit 0', () => {
  const sb = sandbox({ codex: false });
  const r = runUpdate(sb, ['--agent', 'codex']);
  assert.strictEqual(r.status, 0, r.out.slice(-1500));
  assert.ok(/Codex plugins ==\n  skipped: codex is not on PATH/.test(r.out), r.out.slice(-1500));
});

t('no Codex config: skipped without spawning codex', () => {
  const sb = sandbox({ config: false });
  const r = runUpdate(sb, ['--agent', 'codex']);
  assert.ok(/skipped: no Codex config at /.test(r.out), r.out.slice(-1500));
  assert.deepStrictEqual(state(sb).calls, []);
});

t('--claude-only and an --agent list without codex leave Codex out of scope', () => {
  for (const args of [['--claude-only'], ['--agent', 'cursor']]) {
    const sb = sandbox();
    const r = runUpdate(sb, args);
    assert.deepStrictEqual(state(sb).calls, [], `${args}: codex was called`);
    assert.ok(/Codex plugins ==\n  skipped: --(claude-only|agent cursor)/.test(r.out), r.out.slice(-1200));
  }
});

t('--dry-run declares deferral without destructive commands or receipt writes', () => {
  const sb = sandbox();
  const r = runUpdate(sb, ['--agent', 'codex', '--dry-run']);
  assert.strictEqual(r.status, 0, r.out.slice(-1500));
  assert.deepStrictEqual(state(sb).calls, [], 'dry-run called codex');
  assert.ok(!fs.existsSync(sb.log) || !fs.readFileSync(sb.log, 'utf8').trim(), 'dry-run ran a subprocess');
  assert.ok(r.out.includes('codex-deferred'));
  assert.ok(r.out.includes(`v${PIN}`));
  assert.ok(!r.out.includes('codex plugin marketplace remove'));
  assert.ok(!r.out.includes('codex plugin add'));
  assert.ok(!fs.existsSync(path.join(sb.home, '.sshlg-skills/codex-deferred')));
});

for (const d of tmp) fs.rmSync(d, { recursive: true, force: true });
if (failures.length) {
  console.log(`\nFAIL: codex native e2e — ${failures.length} of ${failures.length + n} cases`);
  process.exit(1);
}
console.log('\nPASS: codex native e2e — ' + n + ' cases');
