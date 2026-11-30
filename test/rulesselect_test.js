#!/usr/bin/env node
'use strict';
require('./tmproot.js').isolate(); // B-350: no inherited host config root reaches this suite or its children
// Fixtures for lib/rulesselect.js and `rules select` (B-383, M2-02, spec C2 effective
// selection and delivery table, C4 narrowing). Pure cases build a `rules-export/1`
// answer in memory; the CLI cases write a home and run the real launcher, which must
// write nothing into it.

const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const R = require('../lib/rulerecords.js');
const S = require('../lib/rulesselect.js');
const X = require('../lib/rules-export.js');

let checks = 0;
const failures = [];
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'rules-select-'));
function it(name, fn) {
  checks += 1;
  const dir = fs.mkdtempSync(path.join(tmp, 'h-'));
  try { fn(dir); } catch (e) { failures.push(`${name}: ${e.message}`); }
}

const EMPTY = { runtimes: [], machines: [], spaces: [], roles: [], projects: [] };
function record(seq, over = {}, side = 'personal') {
  const orderId = 'ord-select';
  const scope = Object.assign({ sides: [side] }, EMPTY, over.scope || {});
  const base = {
    id: R.ruleId('PR', '2026-11-30', orderId, seq), rev: 1, state: 'active',
    text: `Rule number ${seq} for the selection fixtures.`, topic: `test.r${seq}`, values: { n: seq },
    class: 'advice', binding: false, gate: null, scope, load: 'always', triggers: [], origin: null,
    source: { date: '2026-11-30', channel: 'test', orderId, orderSeq: seq, wordsRef: null },
    supersedes: [], narrows: null, recallQuery: null, recordedAt: '2026-11-30T12:00:00Z',
    recordedBy: { tool: 'test', project: 'sshlg-skills' },
  };
  const out = Object.assign(base, over);
  out.scope = scope;
  return out;
}
function exported(rules, side = 'personal') {
  return { schema: 'rules-export/1', dir: '/x', home: side === 'personal' ? 'personal' : 'org', side, repo: 'r', rules, refused: [], notRead: [] };
}
const OWNER = { side: 'personal', runtime: 'claude', machine: 'macbook', space: 'sshlg', project: null, role: null, spaceKind: 'owner' };
const ids = (res) => res.selected.map((r) => r.id);

it('an unscoped active record is selected with the global-file route', () => {
  const r = record(1);
  const res = S.select(exported([r]), OWNER);
  assert.strictEqual(res.error, undefined);
  assert.deepStrictEqual(ids(res), [r.id]);
  assert.strictEqual(res.selected[0].route, 'global-file');
  assert.strictEqual(S.exitOf(res), 0);
});

it('superseded and retired records are excluded with their state', () => {
  const a = record(1, { state: 'superseded' });
  const b = record(2, { state: 'retired' });
  const res = S.select(exported([a, b]), OWNER);
  assert.deepStrictEqual(ids(res), []);
  assert.deepStrictEqual(res.excluded.map((e) => e.reason).sort(), ['state retired', 'state superseded']);
});

it('each scope dimension excludes a combination outside it', () => {
  const recs = [
    record(1, { scope: { runtimes: ['codex'] } }),
    record(2, { scope: { machines: ['studio'] } }),
    record(3, { scope: { spaces: ['space-b'] } }),
    record(4, { scope: { roles: ['ceo'] } }),
    record(5, { scope: { projects: ['riffly'] } }),
  ];
  const res = S.select(exported(recs), OWNER);
  assert.deepStrictEqual(ids(res), []);
  const reasonOf = Object.fromEntries(res.excluded.map((e) => [e.id, e.reason]));
  assert.deepStrictEqual(recs.map((r) => reasonOf[r.id]),
    ['scope.runtimes', 'scope.machines', 'scope.spaces', 'scope.roles', 'scope.projects']);
});

it('a projects-scoped record applies only to a session in that project', () => {
  const r = record(1, { scope: { projects: ['riffly'] } });
  assert.deepStrictEqual(ids(S.select(exported([r]), OWNER)), []);
  const res = S.select(exported([r]), Object.assign({}, OWNER, { project: 'riffly' }));
  assert.deepStrictEqual(ids(res), [r.id]);
  assert.strictEqual(res.selected[0].route, 'pinned-section');
});

it('a role-scoped record in the owner space goes to the pinned section', () => {
  const r = record(1, { scope: { roles: ['ceo'] } });
  const res = S.select(exported([r]), Object.assign({}, OWNER, { role: 'ceo' }));
  assert.strictEqual(res.selected[0].route, 'pinned-section');
});

it('a topic record routes to the topic hook in either space kind', () => {
  const r = record(1, { load: 'topic', triggers: [{ kind: 'word', pattern: 'deploy' }], scope: { projects: ['riffly'] } });
  for (const kind of ['owner', 'org']) {
    const res = S.select(exported([r]), Object.assign({}, OWNER, { project: 'riffly', spaceKind: kind }));
    assert.strictEqual(res.selected[0].route, 'topic-hook', kind);
  }
});

const ORG = { side: 'org:acme', runtime: 'claude', machine: 'studio', space: 'acme', project: 'shop', role: 'pm', spaceKind: 'org' };

it('organisation space: a project rule is a path-scoped file for Claude', () => {
  const r = record(1, { scope: { projects: ['shop'] } }, 'org:acme');
  const res = S.select(exported([r], 'org:acme'), ORG);
  assert.strictEqual(res.selected[0].route, 'path-scoped-file');
  assert.strictEqual(res.selected[0].file, '~/.claude/rules/shop.md');
});

it('organisation space: Codex takes a project rule through its prompt hook, other runtimes are undeliverable', () => {
  const r = record(1, { scope: { projects: ['shop'] } }, 'org:acme');
  const codex = S.select(exported([r], 'org:acme'), Object.assign({}, ORG, { runtime: 'codex' }));
  assert.strictEqual(codex.selected[0].route, 'codex-prompt-hook');
  const gemini = S.select(exported([r], 'org:acme'), Object.assign({}, ORG, { runtime: 'gemini' }));
  assert.strictEqual(gemini.selected[0].route, 'undeliverable');
  assert.deepStrictEqual(gemini.undeliverable, [r.id]);
  assert.strictEqual(S.exitOf(gemini), 1);
});

it('organisation space: a role rule goes through the etalon; role plus project is undeliverable', () => {
  const role = record(1, { scope: { roles: ['pm'] } }, 'org:acme');
  const both = record(2, { scope: { roles: ['pm'], projects: ['shop'] } }, 'org:acme');
  const res = S.select(exported([role, both], 'org:acme'), ORG);
  const byId = Object.fromEntries(res.selected.map((s) => [s.id, s.route]));
  assert.strictEqual(byId[role.id], 'role-etalon');
  assert.strictEqual(byId[both.id], 'undeliverable');
  // The owner's space delivers the same record through the pinned section.
  const own = S.select(exported([Object.assign({}, both, { scope: Object.assign({}, both.scope, { sides: ['personal'] }) })]),
    Object.assign({}, OWNER, { role: 'pm', project: 'shop' }));
  assert.strictEqual(own.selected[0].route, 'pinned-section');
});

it('a valid narrowing selects only the narrower record', () => {
  const b = record(1, { topic: 'deploy.window' });
  const n = record(2, { topic: 'deploy.window', narrows: b.id, scope: { projects: ['riffly'] } });
  const res = S.select(exported([b, n]), Object.assign({}, OWNER, { project: 'riffly' }));
  assert.deepStrictEqual(ids(res), [n.id]);
  assert.deepStrictEqual(res.narrowed, [{ id: b.id, by: n.id }]);
  // Outside the narrower scope the broad record applies alone.
  assert.deepStrictEqual(ids(S.select(exported([b, n]), OWNER)), [b.id]);
});

it('a narrowing claim on another topic or a wider scope drops nothing and is noted', () => {
  const b = record(1, { topic: 'deploy.window', scope: { projects: ['riffly'] } });
  const other = record(2, { topic: 'deploy.other', narrows: b.id, scope: { projects: ['riffly'], roles: [] } });
  const wider = record(3, { topic: 'deploy.window', narrows: b.id });
  const res = S.select(exported([b, other, wider]), Object.assign({}, OWNER, { project: 'riffly' }));
  assert.deepStrictEqual(ids(res).sort(), [b.id, other.id, wider.id].sort());
  assert.strictEqual(res.notes.length, 2);
  assert.strictEqual(S.narrowsValid(wider, b), false);
});

it('an equal scope is not a narrowing', () => {
  const b = record(1, { topic: 't' });
  const n = record(2, { topic: 't', narrows: b.id });
  assert.strictEqual(S.narrowsValid(n, b), false);
});

it('a combination on another side never reads the home', () => {
  const res = S.select(exported([record(1)]), Object.assign({}, ORG));
  assert.match(res.error, /never reads it/);
  assert.strictEqual(S.exitOf(res), 2);
  assert.deepStrictEqual(res.selected, []);
});

it('a malformed combination is refused with every reason', () => {
  const res = S.select(exported([record(1)]), { side: 'Personal', spaceKind: 'lab' });
  assert.match(res.error, /side must be/);
  assert.match(res.error, /runtime is required/);
  assert.match(res.error, /spaceKind must be/);
  assert.strictEqual(S.exitOf(res), 2);
});

it('an export that failed is an error, not an empty selection', () => {
  const res = S.select({ fatal: 'home.yaml: not found' }, OWNER);
  assert.match(res.error, /home\.yaml: not found/);
});

function writeHome(dir, recs, homeText = 'home: personal\nside: personal\nrepo: owner/personal-home\n') {
  fs.writeFileSync(path.join(dir, 'home.yaml'), homeText);
  for (const r of recs) fs.writeFileSync(path.join(dir, `${r.id}.yaml`), R.dump(r));
}
function cli(args) {
  let out = '';
  const code = X.selectCli(args, (s) => { out += s; });
  return { code, out };
}
const BASE = ['--side', 'personal', '--runtime', 'claude', '--machine', 'macbook', '--space', 'sshlg'];

it('cli: text answer and exit 0 for a deliverable selection', (dir) => {
  const r = record(1);
  writeHome(dir, [r]);
  const { code, out } = cli(['--home', dir, ...BASE]);
  assert.strictEqual(code, 0, out);
  assert.match(out, /1 selected, 0 narrowed, 0 excluded/);
  assert.ok(out.includes(`${r.id} test.r1 -> global-file`), out);
});

it('cli: usage errors exit 2', (dir) => {
  assert.strictEqual(cli(BASE).code, 2);
  assert.strictEqual(cli(['--home', dir, '--side']).code, 2);
  assert.strictEqual(cli(['--home', dir, '--home', dir]).code, 2);
  assert.strictEqual(cli(['--home', dir, '--bogus']).code, 2);
  assert.strictEqual(cli(['--home', path.join(dir, 'none'), ...BASE]).code, 2);
});

it('cli: a refused record in the home makes the exit 1', (dir) => {
  writeHome(dir, [record(1)]);
  fs.writeFileSync(path.join(dir, 'PR-20261130-0000000000.yaml'), 'id: [flow]\n');
  const { code } = cli(['--home', dir, ...BASE, '--json']);
  assert.strictEqual(code, 1);
});

it('the launcher answers --json and writes nothing into the home', (dir) => {
  const r = record(1, { scope: { projects: ['shop'] } }, 'org:acme');
  writeHome(dir, [r], 'home: acme\nside: org:acme\nrepo: acme/admin\n');
  const before = fs.readdirSync(dir).map((f) => [f, fs.readFileSync(path.join(dir, f), 'utf8')]);
  const bin = path.join(__dirname, '..', 'bin', 'sshlg-skills.js');
  const args = [bin, 'rules', 'select', '--home', dir, '--side', 'org:acme', '--runtime', 'claude', '--machine', 'studio',
    '--space', 'acme', '--project', 'shop', '--org-space', '--json'];
  const res = spawnSync(process.execPath, args, { encoding: 'utf8', timeout: 30000 });
  assert.strictEqual(res.status, 0, res.stdout + res.stderr);
  const body = JSON.parse(res.stdout);
  assert.strictEqual(body.schema, 'rules-select/1');
  assert.strictEqual(body.selected[0].route, 'path-scoped-file');
  const after = fs.readdirSync(dir).map((f) => [f, fs.readFileSync(path.join(dir, f), 'utf8')]);
  assert.deepStrictEqual(after, before);
});

fs.rmSync(tmp, { recursive: true, force: true });
if (failures.length) {
  console.error(`FAIL: rules select, ${failures.length} of ${checks}`);
  for (const f of failures) console.error(`  ${f}`);
  process.exit(1);
}
console.log(`OK (${checks} checks)`);
