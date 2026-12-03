#!/usr/bin/env node
'use strict';
require('./tmproot.js').isolate(); // B-350: no inherited host config root reaches this suite or its children
// B-397: `install` and `update` refuse to move this machine back to an older set.
//
// 2026-12-03 12:59 UTC: `npx --yes sshlg-skills@latest update` in a Studio space ran npm's
// stale `latest` (1.92.7) over a space that already held launcher 1.97.1, and moved
// task-pipeline, super-ux and agent-sync back to the older pins. These checks hold the guard
// to that case and its neighbours: npm older than the local launcher, a registry that cannot
// be reached, equal versions, and the deliberate rollback flag.
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const G = require('../lib/downgradeguard.js');
const SC = require('../lib/selfcopy.js');

const ROOT = path.resolve(__dirname, '..');
const BIN = path.join(ROOT, 'bin', 'sshlg-skills.js');
const SELF = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')).version;
let checks = 0;
const failures = [];
function it(name, fn) { checks += 1; try { fn(); } catch (e) { failures.push(`${name}: ${e.message}`); } }
const tmp = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'sshlg-downgrade-')));
let n = 0;

/** A home with the given launcher copies (`complete: false` leaves out the marker). */
function homeWith(launchers, registry) {
  const home = path.join(tmp, `home-${++n}`);
  const base = path.join(home, '.sshlg-skills', 'launcher');
  fs.mkdirSync(base, { recursive: true });
  for (const l of launchers || []) {
    const dir = path.join(base, l.name);
    fs.mkdirSync(path.join(dir, 'bin'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'bin', 'sshlg-skills.js'), '// fixture\n');
    if (l.complete !== false) fs.writeFileSync(path.join(dir, '.complete'), 'x\n');
  }
  const claudeRoot = path.join(home, '.claude');
  fs.mkdirSync(path.join(claudeRoot, 'plugins'), { recursive: true });
  if (registry !== undefined) {
    fs.writeFileSync(path.join(claudeRoot, 'plugins', 'installed_plugins.json'),
      typeof registry === 'string' ? registry : JSON.stringify({ version: 2, plugins: registry }));
  }
  return { home, claudeRoot, base };
}

const PINS = [
  { name: 'task-pipeline', version: '1.114.0', pluginInstall: 'task-pipeline@task-pipeline' },
  { name: 'super-ux', version: '0.68.0', pluginInstall: 'super-ux@super-ux' },
];

// ---- pure decision ----

it('launcher names parse as <version>-<digest>, anything else is not a launcher', () => {
  assert.deepStrictEqual(G.parseLauncherName('1.97.1-03d9dd5d72d2'), { version: '1.97.1', digest: '03d9dd5d72d2' });
  assert.strictEqual(G.parseLauncherName('1.97.1-03d9dd5d72d2.4242.tmp'), null);
  assert.strictEqual(G.parseLauncherName('notes'), null);
  assert.strictEqual(G.parseLauncherName('1.97-abc'), null);
});

it('npm older than the local launcher: refused, naming the newer launcher, where it is, and its route', () => {
  const h = homeWith([{ name: '1.97.1-03d9dd5d72d2' }, { name: '1.92.5-e0eae16997fe' }]);
  const d = G.decide({ self: '1.92.7', ...G.read(h), pins: [], allow: false });
  assert.strictEqual(d.refuse, true);
  assert.strictEqual(d.newer.length, 1, JSON.stringify(d.newer));
  assert.strictEqual(d.newer[0].kind, 'launcher');
  assert.strictEqual(d.newer[0].version, '1.97.1');
  assert.strictEqual(d.newer[0].where, path.join(h.base, '1.97.1-03d9dd5d72d2'));
  assert.ok(d.route && d.route.includes(path.join(h.base, '1.97.1-03d9dd5d72d2', 'bin', 'sshlg-skills.js')), d.route);
  const text = G.report(d, { cmd: 'update', self: '1.92.7' }).join('\n');
  assert.ok(text.includes('1.92.7') && text.includes('1.97.1'), text);
  assert.ok(text.includes(path.join(h.base, '1.97.1-03d9dd5d72d2')), text);
  assert.ok(text.includes('--allow-downgrade'), text);
});

it('the newest of several newer launchers is the route', () => {
  const h = homeWith([{ name: '1.97.0-aaaaaaaaaaaa' }, { name: '1.97.1-bbbbbbbbbbbb' }, { name: '1.96.0-cccccccccccc' }]);
  const d = G.decide({ self: '1.92.7', ...G.read(h), pins: [], allow: false });
  assert.strictEqual(d.newer.length, 1);
  assert.strictEqual(d.newer[0].version, '1.97.1');
  assert.ok(d.route.includes('1.97.1-bbbbbbbbbbbb'), d.route);
});

it('a partial copy (no .complete) and a copy in progress are not evidence', () => {
  const h = homeWith([{ name: '1.99.0-aaaaaaaaaaaa', complete: false }]);
  fs.mkdirSync(path.join(h.base, '1.99.1-bbbbbbbbbbbb.777.tmp'));
  const d = G.decide({ self: '1.92.7', ...G.read(h), pins: [], allow: false });
  assert.strictEqual(d.refuse, false, JSON.stringify(d));
});

it('equal versions: the same launcher version (any digest) and the same plugin version pass', () => {
  const h = homeWith([{ name: '1.97.1-03d9dd5d72d2' }],
    { 'task-pipeline@task-pipeline': [{ scope: 'user', version: '1.114.0' }] });
  const d = G.decide({ self: '1.97.1', ...G.read(h), pins: PINS, allow: false });
  assert.strictEqual(d.refuse, false, JSON.stringify(d));
  assert.deepStrictEqual(d.newer, []);
});

it('an older launcher and older plugins are an upgrade, not a refusal', () => {
  const h = homeWith([{ name: '1.92.7-481e2f335539' }],
    { 'task-pipeline@task-pipeline': [{ scope: 'user', version: '1.100.0' }] });
  const d = G.decide({ self: '1.97.1', ...G.read(h), pins: PINS, allow: false });
  assert.strictEqual(d.refuse, false, JSON.stringify(d));
});

it('an installed plugin newer than this package pins: refused, naming the plugin, both versions and the registry', () => {
  const h = homeWith([], {
    'task-pipeline@task-pipeline': [{ scope: 'user', version: '1.129.1' }],
    'super-ux@super-ux': [{ scope: 'user', version: '0.68.0' }],
  });
  const d = G.decide({ self: '1.97.1', ...G.read(h), pins: PINS, allow: false });
  assert.strictEqual(d.refuse, true);
  assert.strictEqual(d.newer.length, 1, JSON.stringify(d.newer));
  assert.deepStrictEqual([d.newer[0].kind, d.newer[0].name, d.newer[0].version, d.newer[0].offered],
    ['plugin', 'task-pipeline', '1.129.1', '1.114.0']);
  assert.ok(d.newer[0].where.includes(path.join(h.claudeRoot, 'plugins', 'installed_plugins.json')), d.newer[0].where);
  assert.strictEqual(d.route, null, 'no newer launcher here, so no launcher route is offered');
  const text = G.report(d, { cmd: 'update', self: '1.97.1' }).join('\n');
  assert.ok(text.includes('task-pipeline 1.129.1') && text.includes('1.114.0'), text);
});

it('a project- or local-scope plugin record does not decide the user install', () => {
  const h = homeWith([], { 'task-pipeline@task-pipeline': [{ scope: 'project', projectPath: '/p', version: '9.0.0' }] });
  const d = G.decide({ self: '1.97.1', ...G.read(h), pins: PINS, allow: false });
  assert.strictEqual(d.refuse, false, JSON.stringify(d));
});

it('an unreadable version is listed as unread, never counted as newer or older', () => {
  const h = homeWith([], { 'task-pipeline@task-pipeline': [{ scope: 'user', version: 'unknown' }] });
  const d = G.decide({ self: '1.97.1', ...G.read(h), pins: PINS, allow: false });
  assert.strictEqual(d.refuse, false);
  assert.ok(d.unread.some((u) => u.includes('task-pipeline')), JSON.stringify(d.unread));
});

it('an unreadable registry or a missing launcher folder is no evidence and no crash', () => {
  const h = homeWith([], '{ not json');
  fs.rmSync(h.base, { recursive: true, force: true });
  const r = G.read(h);
  assert.deepStrictEqual(r.launchers, []);
  assert.deepStrictEqual(r.installed, {});
  const d = G.decide({ self: '1.0.0', ...r, pins: PINS, allow: false });
  assert.strictEqual(d.refuse, false);
});

it('--allow-downgrade keeps the old behaviour: no refusal, the newer state still named', () => {
  const h = homeWith([{ name: '1.97.1-03d9dd5d72d2' }]);
  const d = G.decide({ self: '1.92.7', ...G.read(h), pins: [], allow: true });
  assert.strictEqual(d.refuse, false);
  assert.strictEqual(d.allowed, true);
  assert.strictEqual(d.newer.length, 1);
  const text = G.report(d, { cmd: 'update', self: '1.92.7' }).join('\n');
  assert.ok(/rollback/i.test(text) && text.includes('1.97.1'), text);
});

it('check() reads this package: its own version and its plugin pins', () => {
  const h = homeWith([{ name: '999.0.0-aaaaaaaaaaaa' }]);
  const d = G.check({ root: ROOT, home: h.home, claudeRoot: h.claudeRoot, allow: false });
  assert.strictEqual(d.self, SELF);
  assert.strictEqual(d.refuse, true);
  assert.ok(d.pins.length > 0, 'claude-plugin-pins.json was read');
});

// ---- through the real launcher ----

/** Run the launcher with a fixture home and a registry nobody can reach. */
function run(args, h, root) {
  const env = {
    PATH: process.env.PATH, HOME: h.home, USERPROFILE: h.home, CLAUDE_CONFIG_DIR: h.claudeRoot,
    TMPDIR: process.env.TMPDIR || os.tmpdir(), SSHLG_SKILLS_NO_NOTIFY: '1',
    // npm unreachable: the guard must decide from this machine alone.
    npm_config_registry: 'http://127.0.0.1:9/', npm_config_offline: 'true',
  };
  return spawnSync(process.execPath, [path.join(root || ROOT, 'bin', 'sshlg-skills.js'), ...args],
    { env, encoding: 'utf8', timeout: 120000 });
}

/** A copy of this package as npx lays it out, at a chosen version. */
function npxCopy(h, version) {
  const dest = path.join(h.home, '.npm', '_npx', 'f00d', 'node_modules', 'sshlg-skills');
  for (const f of SC.packageFiles(ROOT)) {
    fs.mkdirSync(path.dirname(path.join(dest, f)), { recursive: true });
    fs.copyFileSync(path.join(ROOT, f), path.join(dest, f));
  }
  const pkgFile = path.join(dest, 'package.json');
  const pkg = JSON.parse(fs.readFileSync(pkgFile, 'utf8'));
  pkg.version = version;
  fs.writeFileSync(pkgFile, JSON.stringify(pkg, null, 2) + '\n');
  return dest;
}

it('e2e: an older package from the npx cache refuses before it copies itself or prunes a launcher', () => {
  const h = homeWith([{ name: '999.0.0-aaaaaaaaaaaa' }, { name: '998.0.0-bbbbbbbbbbbb' }]);
  const old = npxCopy(h, '0.0.1');
  const r = run(['update'], h, old);
  assert.strictEqual(r.status, G.DOWNGRADE_EXIT, `exit ${r.status}\n${r.stderr}\n${r.stdout}`);
  const out = r.stderr + r.stdout;
  assert.ok(out.includes('999.0.0') && out.includes('0.0.1'), out);
  assert.ok(out.includes(path.join(h.base, '999.0.0-aaaaaaaaaaaa', 'bin', 'sshlg-skills.js')), out);
  assert.deepStrictEqual(fs.readdirSync(h.base).sort(), ['998.0.0-bbbbbbbbbbbb', '999.0.0-aaaaaaaaaaaa'],
    'the refused run wrote or removed a launcher copy');
});

it('e2e: install refuses the same way, and --dry-run shows the refusal instead of a plan', () => {
  const h = homeWith([{ name: '999.0.0-aaaaaaaaaaaa' }]);
  for (const args of [['install'], ['update', '--dry-run'], ['up']]) {
    const r = run(args, h);
    assert.strictEqual(r.status, G.DOWNGRADE_EXIT, `${args.join(' ')}: exit ${r.status}\n${r.stderr}`);
  }
});

it('e2e: npm unreachable and nothing newer here: the guard passes and says nothing', () => {
  const h = homeWith([{ name: `${SELF}-aaaaaaaaaaaa` }]);
  const r = run(['update', '--dry-run'], h);
  assert.notStrictEqual(r.status, G.DOWNGRADE_EXIT, r.stderr);
  assert.ok(!/older than|refus/i.test(r.stderr.split('\n').filter((l) => /launcher|downgrade/i.test(l)).join('\n')), r.stderr);
});

it('e2e: --allow-downgrade runs on, saying it is a deliberate rollback', () => {
  const h = homeWith([{ name: '999.0.0-aaaaaaaaaaaa' }]);
  const r = run(['update', '--allow-downgrade', '--dry-run'], h);
  assert.notStrictEqual(r.status, G.DOWNGRADE_EXIT, r.stderr);
  assert.ok(/rollback/i.test(r.stderr + r.stdout), r.stderr);
});

fs.rmSync(tmp, { recursive: true, force: true });
if (failures.length) { failures.forEach((f) => console.log('FAIL: ' + f)); console.log(`${failures.length} failure(s) out of ${checks} checks`); process.exit(1); }
console.log(`OK (${checks} checks)`);
