#!/usr/bin/env node
'use strict';
require('./tmproot.js').isolate(); // B-350: no inherited host config root reaches this suite or its children
// Fixtures for lib/rulesinventory.js and `rules inventory` (B-383, M2-02, spec C2
// "Inventory and authority, by side"; intake decision 7: a missing source is red, never
// guessed). Pure cases pass sources as data; the CLI cases run the real launcher in a
// temporary HOME and check that it writes nothing.

const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const I = require('../lib/rulesinventory.js');
const X = require('../lib/rules-export.js');

let checks = 0;
const failures = [];
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'rules-inventory-'));
function it(name, fn) {
  checks += 1;
  const dir = fs.mkdtempSync(path.join(tmp, 'c-'));
  try { fn(dir); } catch (e) { failures.push(`${name}: ${e.message}`); }
}

const OWNER = { machine: 'macbook', space: 'sshlg', side: 'personal', spaceKind: 'owner' };
const ORG = { machine: 'studio', space: 'widgets', side: 'org:widgets', spaceKind: 'org' };
const TEMPLATES = {
  format: 'template-repo/1',
  repos: [
    { org: 'widgets', template: 'alpha', status: 'live', version: '1.17.0' },
    { org: 'widgets', template: 'beta', status: 'retired', version: '0.1.0' },
    { org: 'acme', template: 'gamma', status: 'live', version: '2.0.0' },
  ],
};
function home(side, roles = []) {
  return { schema: 'rules-export/1', dir: `/h/${side}`, home: side, side, repo: 'r', refused: [], notRead: [],
    rules: roles.map((r, i) => ({ id: `R${i}`, scope: { sides: [side], roles: [r] } })) };
}
function views(list) { return { schema: 'rules-views/1', views: list }; }
const V_CLAUDE = { id: 'macbook:sshlg:global-file:claude', kind: 'global-file', side: 'personal', machine: 'macbook', space: 'sshlg', path: '~/.claude/CLAUDE.md', renderer: 'sshlg-skills rules render' };

it('an owner space lists one global file per installed runtime, on the personal side', () => {
  const res = I.inventory({ space: OWNER, homes: [home('personal')], runtimes: ['codex', 'claude'] });
  assert.strictEqual(res.error, undefined);
  assert.deepStrictEqual(res.targets.map((t) => [t.id, t.side, t.path]), [
    ['macbook:sshlg:global-file:claude', 'personal', '~/.claude/CLAUDE.md'],
    ['macbook:sshlg:global-file:codex', 'personal', '~/.codex/AGENTS.md'],
  ]);
});

it('a target without a views.json entry reads omitted no-view, with one it reads viewed', () => {
  const res = I.inventory({ space: OWNER, homes: [], runtimes: ['claude', 'codex'], views: views([V_CLAUDE]) });
  const st = Object.fromEntries(res.targets.map((t) => [t.runtime, [t.state, t.reason || t.renderer]]));
  assert.deepStrictEqual(st, { claude: ['viewed', 'sshlg-skills rules render'], codex: ['omitted', 'no-view'] });
  assert.strictEqual(I.exitOf(res), 1);
});

it('no views.json at all: every target omitted and the source named as unreachable', () => {
  const res = I.inventory({ space: OWNER, runtimes: ['claude'] });
  assert.strictEqual(res.targets[0].state, 'omitted');
  const s = res.sources.find((x) => x.name === 'views');
  assert.strictEqual(s.state, 'omitted');
  assert.match(s.reason, /source-unreachable/);
});

it('studio spaces and the copy registry always read omitted with the intake reason (never guessed)', () => {
  const res = I.inventory({ space: OWNER, runtimes: ['claude'], views: views([V_CLAUDE]) });
  const byName = Object.fromEntries(res.sources.map((s) => [s.name, s]));
  assert.strictEqual(byName['studio-spaces'].state, 'omitted');
  assert.match(byName['studio-spaces'].reason, /studio-agent/);
  assert.strictEqual(byName['copy-registry'].state, 'omitted');
  assert.strictEqual(I.exitOf(res), 1);
});

it('etalons are listed only on their organisation side, live ones only', () => {
  const org = I.inventory({ space: ORG, runtimes: [], templates: TEMPLATES });
  assert.deepStrictEqual(org.targets.map((t) => [t.id, t.side, t.repo]), [
    ['etalon:widgets/template-alpha', 'org:widgets', 'widgets/template-alpha'],
  ]);
  const own = I.inventory({ space: OWNER, runtimes: [], templates: TEMPLATES });
  assert.deepStrictEqual(own.targets, []);
  assert.strictEqual(own.sources.find((s) => s.name === 'template-repos').count, 0);
});

it('a templates document of another format is omitted as unreadable', () => {
  const res = I.inventory({ space: ORG, runtimes: [], templates: { format: 'other/1', repos: [] } });
  assert.match(res.sources.find((s) => s.name === 'template-repos').reason, /source-unreadable/);
});

it('a view whose side differs from its target is refused as a crossing', () => {
  const v = Object.assign({}, V_CLAUDE, { side: 'org:acme' });
  const res = I.inventory({ space: OWNER, runtimes: ['claude'], views: views([v]) });
  assert.strictEqual(res.refusedViews.length, 1);
  assert.match(res.refusedViews[0].reasons[0], /crossing/);
  assert.strictEqual(res.targets[0].state, 'omitted');
});

it('a view with both path and repo, or an unknown key, is refused', () => {
  const a = Object.assign({}, V_CLAUDE, { repo: 'x/y' });
  const b = Object.assign({}, V_CLAUDE, { id: 'other', extra: 1 });
  const res = I.inventory({ space: OWNER, runtimes: ['claude'], views: views([a, b]) });
  assert.strictEqual(res.refusedViews.length, 2);
  assert.match(res.refusedViews[0].reasons.join(), /exactly one of path or repo/);
  assert.match(res.refusedViews[1].reasons.join(), /unknown key "extra"/);
});

it('a view listed twice is refused the second time', () => {
  const res = I.inventory({ space: OWNER, runtimes: ['claude'], views: views([V_CLAUDE, V_CLAUDE]) });
  assert.strictEqual(res.targets[0].state, 'viewed');
  assert.deepStrictEqual(res.refusedViews.map((v) => v.reasons[0]), ['id listed twice']);
});

it('a view whose target left the inventory is an orphan, removed-from-inventory', () => {
  const res = I.inventory({ space: OWNER, runtimes: ['codex'], views: views([V_CLAUDE]) });
  assert.deepStrictEqual(res.orphanViews, [{ id: V_CLAUDE.id, kind: 'global-file', reason: 'removed-from-inventory' }]);
});

it('combinations: runtimes x (no project + projects of the side) x (no role + roles of the side records)', () => {
  const projects = [{ name: 'shop', side: 'personal' }, { name: 'admin', side: 'org:acme' }];
  const res = I.inventory({ space: OWNER, runtimes: ['claude', 'codex'], projects, homes: [home('personal', ['ceo']), home('org:acme', ['pm'])] });
  assert.strictEqual(res.combinations.length, 2 * 2 * 2);
  assert.ok(res.combinations.every((c) => c.side === 'personal' && c.spaceKind === 'owner'));
  assert.deepStrictEqual([...new Set(res.combinations.map((c) => c.project))], [null, 'shop']);
  assert.deepStrictEqual([...new Set(res.combinations.map((c) => c.role))], [null, 'ceo']);
});

it('a home of another side is named as a crossing and gives no roles', () => {
  const res = I.inventory({ space: OWNER, runtimes: ['claude'], homes: [home('org:acme', ['pm'])] });
  assert.ok(res.notes.some((n) => /C1 crossing/.test(n)));
  assert.deepStrictEqual(res.combinations.map((c) => c.role), [null]);
});

it('no project list: the source is omitted and combinations carry no project', () => {
  const res = I.inventory({ space: OWNER, runtimes: ['claude'] });
  assert.strictEqual(res.sources.find((s) => s.name === 'fabric-projects').state, 'omitted');
  assert.deepStrictEqual(res.combinations.map((c) => c.project), [null]);
});

it('a malformed space, an unknown runtime or a project without a side is a usage error', () => {
  assert.match(I.inventory({ space: { machine: 'm' } }).error, /space:/);
  assert.match(I.inventory({ space: OWNER, runtimes: ['vim'] }).error, /unknown vim/);
  const bad = I.inventory({ space: OWNER, runtimes: [], projects: [{ name: 'x' }] });
  assert.match(bad.error, /projects/);
  assert.strictEqual(I.exitOf(bad), 2);
});

it('the generated combinations are valid rules select combinations', () => {
  const S = require('../lib/rulesselect.js');
  const res = I.inventory({ space: ORG, runtimes: ['claude'], projects: [{ name: 'p', side: 'org:widgets' }] });
  for (const c of res.combinations) assert.deepStrictEqual(S.combinationErrors(c), []);
});

function cli(args, home = tmp) {
  let out = '';
  const code = X.inventoryCli(args, (s) => { out += s; }, { home, env: {} });
  return { code, out };
}

it('cli: runtimes are detected from the host folders under HOME', (dir) => {
  fs.mkdirSync(path.join(dir, '.claude'));
  fs.mkdirSync(path.join(dir, '.codex'));
  const { code, out } = cli(['--machine', 'macbook', '--space', 'sshlg', '--json'], dir);
  assert.strictEqual(code, 1);
  assert.deepStrictEqual(JSON.parse(out).targets.map((t) => t.runtime), ['claude', 'codex']);
});

it('cli: a missing --views file is named in notes and the views source reads omitted', (dir) => {
  const { out } = cli(['--machine', 'm', '--space', 's', '--runtimes', 'claude', '--views', path.join(dir, 'none.json'), '--json'], dir);
  const res = JSON.parse(out);
  assert.ok(res.notes.some((n) => /not found/.test(n)));
  assert.strictEqual(res.sources.find((s) => s.name === 'views').state, 'omitted');
});

it('cli: usage errors exit 2 (a repeated flag, an unknown argument, an org space without --side)', () => {
  assert.strictEqual(cli(['--machine', 'a', '--machine', 'b']).code, 2);
  assert.strictEqual(cli(['--nope']).code, 2);
  assert.strictEqual(cli(['--machine', 'm', '--space', 's', '--org-space', '--runtimes', 'claude']).code, 2);
});

it('the launcher answers --json and writes nothing into HOME or the views file', (dir) => {
  fs.mkdirSync(path.join(dir, '.claude'));
  const vf = path.join(dir, 'views.json');
  fs.writeFileSync(vf, JSON.stringify(views([V_CLAUDE])));
  const snap = () => fs.readdirSync(dir, { recursive: true }).sort().map((f) => [f, fs.statSync(path.join(dir, f)).isFile() ? fs.readFileSync(path.join(dir, f), 'utf8') : null]);
  const before = snap();
  const bin = path.join(__dirname, '..', 'bin', 'sshlg-skills.js');
  const res = spawnSync(process.execPath, [bin, 'rules', 'inventory', '--machine', 'macbook', '--space', 'sshlg', '--views', vf, '--json'],
    { encoding: 'utf8', timeout: 30000, env: { PATH: process.env.PATH, HOME: dir } });
  assert.strictEqual(res.status, 1, res.stdout + res.stderr);
  const body = JSON.parse(res.stdout);
  assert.strictEqual(body.schema, 'rules-inventory/1');
  assert.strictEqual(body.targets[0].state, 'viewed');
  assert.strictEqual(body.targets[0].coherence, 'absent'); // no render yet (lib/ruleswrite.js read)
  assert.deepStrictEqual(snap(), before);
});

fs.rmSync(tmp, { recursive: true, force: true });
if (failures.length) {
  console.error(`FAIL: rules inventory, ${failures.length} of ${checks}`);
  for (const f of failures) console.error(`  ${f}`);
  process.exit(1);
}
console.log(`OK (${checks} checks)`);
