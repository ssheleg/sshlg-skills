#!/usr/bin/env node
'use strict';
require('./tmproot.js').isolate(); // B-350: no inherited host config root reaches this suite or its children
// Fixtures for lib/rulescheck.js and `rules render --check` (B-383, M2-02, spec C2
// "Candidate check": overflow, conflict, undeliverable fail a view with exit 3, the view
// keeps its last render, the run is partial; a hand edit exits 1; the check receipt is
// written only when nothing of the snapshot failed). Pure cases pass sources as data; the
// CLI cases run the real launcher in a temporary HOME against a Git home.

const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const C = require('../lib/rulescheck.js');
const I = require('../lib/rulesinventory.js');
const R = require('../lib/rulerecords.js');
const W = require('../lib/ruleswrite.js');

let checks = 0;
const failures = [];
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'rules-check-'));
function it(name, fn) {
  checks += 1;
  const dir = fs.mkdtempSync(path.join(tmp, 'c-'));
  try { fn(dir); } catch (e) { failures.push(`${name}: ${e.message}`); }
}

const EMPTY = { runtimes: [], machines: [], spaces: [], roles: [], projects: [] };
function record(seq, over = {}, side = 'personal') {
  const orderId = 'ord-check';
  const scope = Object.assign({ sides: [side] }, EMPTY, over.scope || {});
  const base = {
    id: R.ruleId('PR', '2026-11-30', orderId, seq), rev: 1, state: 'active',
    text: `Rule number ${seq} for the check fixtures.`, topic: `test.r${seq}`, values: { n: seq },
    class: 'advice', binding: false, gate: null, scope, load: 'always', triggers: [], origin: null,
    source: { date: '2026-11-30', channel: 'test', orderId, orderSeq: seq, wordsRef: null },
    supersedes: [], narrows: null, recallQuery: null, recordedAt: '2026-11-30T12:00:00Z',
    recordedBy: { tool: 'test', project: 'sshlg-skills' },
  };
  const out = Object.assign(base, over);
  out.scope = scope;
  return out;
}
function exported(rules, side = 'personal', refused = []) {
  return { schema: 'rules-export/1', dir: '/x', home: side === 'personal' ? 'personal' : 'org', side, repo: 'r', rules, refused, notRead: [] };
}
const OWNER = { machine: 'macbook', space: 'sshlg', side: 'personal', spaceKind: 'owner' };
const ORG = { machine: 'studio', space: 'widgets', side: 'org:widgets', spaceKind: 'org' };
function viewsFor(space, runtimes) {
  return { schema: 'rules-views/1', views: runtimes.map((r) => ({ id: `${space.machine}:${space.space}:global-file:${r}`, kind: 'global-file', side: space.side, machine: space.machine, space: space.space, path: I.GLOBAL_FILES[r], renderer: 'sshlg-skills rules render' })) };
}
function run(rules, { space = OWNER, runtimes = ['claude'], projects = null, refused = [], commit = 'a'.repeat(40), dirty = [], live = {} } = {}) {
  const home = exported(rules, space.side, refused);
  const inventory = I.inventory({ space, homes: [home], runtimes, projects, views: viewsFor(space, runtimes) });
  return C.check({ homeCommits: { [home.home]: commit }, dirty, homes: [home], inventory, live });
}

it('a clean snapshot: every view ok, exit 0, a check receipt naming the home commits', () => {
  const res = run([record(1), record(2)]);
  assert.strictEqual(res.error, undefined);
  assert.strictEqual(res.result, 'ok');
  assert.deepStrictEqual(res.views.map((v) => [v.result, v.ruleIds.length]), [['ok', 2]]);
  assert.strictEqual(C.exitOf(res), 0);
  assert.deepStrictEqual(res.receipt, { schema: 'rules-checked/1', snapshot: W.generationOf({ personal: 'a'.repeat(40) }), homeCommits: { personal: 'a'.repeat(40) } });
});

it('overflow: more than 200 lines fails the view with exit 3 and no receipt', () => {
  const rules = Array.from({ length: 201 }, (_, i) => record(i + 1));
  const res = run(rules);
  assert.deepStrictEqual(res.views[0].reasons, ['overflow']);
  assert.match(res.views[0].details[0], /202 lines, at most 200/);
  assert.strictEqual(res.result, 'partial');
  assert.strictEqual(res.receipt, null);
  assert.strictEqual(C.exitOf(res), 3);
});

it('overflow by size: bytes over 3.5 x 6,000 fail even under 200 lines', () => {
  const long = 'x'.repeat(380);
  const rules = Array.from({ length: 60 }, (_, i) => record(i + 1, { text: `${long} ${i}` }));
  const res = run(rules);
  assert.ok(res.views[0].lines <= 200);
  assert.deepStrictEqual(res.views[0].reasons, ['overflow']);
  assert.match(res.views[0].details[0], /tokens/);
});

it('the overflow limits sit exactly at 200 lines and 21,000 bytes', () => {
  assert.strictEqual(C.overflow(`${'a\n'.repeat(200)}`), null);
  assert.match(C.overflow(`${'a\n'.repeat(201)}`), /201 lines/);
  assert.strictEqual(C.overflow('b'.repeat(21000)), null);
  assert.match(C.overflow('b'.repeat(21001)), /tokens/);
});

it('conflict: two active records on one topic with a shared values key that differs fail the view', () => {
  const res = run([record(1, { topic: 'wait.poll', values: { minutes: 2 } }), record(2, { topic: 'wait.poll', values: { minutes: 5 } })]);
  assert.deepStrictEqual(res.views[0].reasons, ['conflict']);
  assert.match(res.views[0].details[0], /on topic wait\.poll differ in minutes/);
  assert.strictEqual(C.exitOf(res), 3);
});

it('no conflict: equal values, disjoint keys, or a valid narrowing', () => {
  assert.strictEqual(run([record(1, { topic: 't', values: { a: 1 } }), record(2, { topic: 't', values: { a: 1, b: 2 } })]).result, 'ok');
  assert.strictEqual(run([record(1, { topic: 't', values: { a: 1 } }), record(2, { topic: 't', values: { b: 2 } })]).result, 'ok');
  const broad = record(1, { topic: 't', values: { a: 1 } });
  const narrow = record(2, { topic: 't', values: { a: 2 }, narrows: broad.id, scope: { runtimes: ['claude'] } });
  const res = run([broad, narrow]);
  assert.strictEqual(res.result, 'ok', JSON.stringify(res.views));
  assert.deepStrictEqual(res.views[0].ruleIds, [narrow.id]);
});

it('undeliverable: an org-space record scoped by both role and project fails the view', () => {
  const r = record(1, { scope: { roles: ['pm'], projects: ['p'] } }, 'org:widgets');
  const res = run([r], { space: ORG, projects: [{ name: 'p', side: 'org:widgets' }] });
  assert.deepStrictEqual(res.views[0].reasons, ['undeliverable']);
  assert.match(res.views[0].details[0], /role and project/);
  assert.strictEqual(C.exitOf(res), 3);
});

it('a mixed-side record refused by the export fails every view as source-unreachable (exit 3)', () => {
  const res = run([record(1)], { refused: [{ file: 'PR-x.yaml', line: null, reasons: ['scope.sides must equal [personal], the home\'s side'] }] });
  assert.deepStrictEqual(res.views[0].reasons, ['source-unreachable']);
  assert.match(res.views[0].details[0], /1 record\(s\) refused/);
  assert.strictEqual(res.receipt, null);
  assert.strictEqual(C.exitOf(res), 3);
});

it('a home with no commit or with uncommitted changes makes nothing adoptable', () => {
  const none = run([record(1)], { commit: null });
  assert.deepStrictEqual(none.views[0].reasons, ['source-unreachable']);
  assert.strictEqual(none.snapshot, null);
  const dirty = run([record(1)], { dirty: ['personal'] });
  assert.match(dirty.views[0].details[0], /uncommitted/);
  assert.strictEqual(dirty.receipt, null);
});

it('one failed view leaves the others ok and the run partial', () => {
  const r1 = record(1, { scope: { runtimes: ['codex'] }, topic: 'x', values: { a: 1 } });
  const r2 = record(2, { scope: { runtimes: ['codex'] }, topic: 'x', values: { a: 2 } });
  const res = run([record(3), r1, r2], { runtimes: ['claude', 'codex'] });
  assert.deepStrictEqual(res.views.map((v) => [v.id.split(':').pop(), v.result]), [['claude', 'ok'], ['codex', 'failed']]);
  assert.strictEqual(res.result, 'partial');
  assert.strictEqual(res.receipt, null);
});

it('a hand-edited or incoherent view exits 1 when nothing failed; a failure still exits 3', () => {
  const id = 'macbook:sshlg:global-file:claude';
  assert.strictEqual(C.exitOf(run([record(1)], { live: { [id]: { state: 'coherent', edited: true } } })), 1);
  assert.strictEqual(run([record(1)], { live: { [id]: { state: 'incoherent' } } }).views[0].handEdited, 'incoherent');
  assert.strictEqual(C.exitOf(run([record(1)], { live: { [id]: { state: 'coherent', edited: false } } })), 0);
  assert.strictEqual(C.exitOf(run([record(1)], { live: { [id]: { state: 'absent' } } })), 0);
  const both = run([record(1, { topic: 't', values: { a: 1 } }), record(2, { topic: 't', values: { a: 2 } })], { live: { [id]: { state: 'coherent', edited: true } } });
  assert.strictEqual(C.exitOf(both), 3);
});

it('a view of another kind is not-checked (its own renderer renders it) and an inventory error exits 2', () => {
  const home = exported([record(1, {}, 'org:widgets')], 'org:widgets');
  const inventory = I.inventory({ space: ORG, homes: [home], runtimes: [],
    templates: { format: 'template-repo/1', repos: [{ org: 'widgets', template: 'alpha', status: 'live', version: '1' }] },
    views: { schema: 'rules-views/1', views: [{ id: 'etalon:widgets/template-alpha', kind: 'etalon', side: 'org:widgets', machine: 'studio', space: 'widgets', repo: 'widgets/template-alpha', renderer: 'other-renderer' }] } });
  const res = C.check({ homeCommits: { org: 'b'.repeat(40) }, homes: [home], inventory });
  assert.deepStrictEqual(res.views.map((v) => v.result), ['not-checked']);
  assert.strictEqual(res.receipt, null); // nothing checked, nothing adoptable
  assert.strictEqual(C.exitOf(C.check({ inventory: { error: 'space: x' } })), 2);
});

it('the view body is one line per record, sorted by id, three runs give one hash', () => {
  const rs = [record(2), record(1)];
  const a = C.viewBody(rs);
  const first = [...rs].sort((x, y) => (x.id < y.id ? -1 : 1))[0];
  assert.strictEqual(a.split('\n')[0], `- ${first.text} (rule ${first.id})`);
  assert.strictEqual(new Set([a, C.viewBody(rs), C.viewBody([...rs].reverse())]).size, 1);
});

// --- CLI through the real launcher ---
function git(dir, ...a) {
  const r = spawnSync('git', ['-C', dir, ...a], { encoding: 'utf8', env: { ...process.env, GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@t', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@t' } });
  if (r.status !== 0) throw new Error(`git ${a.join(' ')}: ${r.stderr}`);
  return r.stdout.trim();
}
function gitHome(dir, recs) {
  const h = path.join(dir, 'home');
  fs.mkdirSync(h);
  fs.writeFileSync(path.join(h, 'home.yaml'), 'home: personal\nside: personal\nrepo: owner/personal-home\n');
  for (const r of recs) fs.writeFileSync(path.join(h, `${r.id}.yaml`), R.dump(r));
  git(h, 'init', '-q');
  git(h, 'add', '.');
  git(h, 'commit', '-q', '-m', 'rules');
  return h;
}
function launch(dir, h, extra = [], mode = ['--check']) {
  const vf = path.join(dir, 'views.json');
  fs.writeFileSync(vf, JSON.stringify(viewsFor(OWNER, ['claude'])));
  const bin = path.join(__dirname, '..', 'bin', 'sshlg-skills.js');
  return spawnSync(process.execPath, [bin, 'rules', 'render', ...mode, '--machine', 'macbook', '--space', 'sshlg', '--runtimes', 'claude', '--home', h, '--views', vf, ...extra],
    { encoding: 'utf8', timeout: 30000, env: { PATH: process.env.PATH, HOME: dir } });
}

it('cli: a clean Git home exits 0 and writes only the check receipt (mode 600)', (dir) => {
  const h = gitHome(dir, [record(1)]);
  const res = launch(dir, h, ['--json']);
  assert.strictEqual(res.status, 0, res.stdout + res.stderr);
  const body = JSON.parse(res.stdout);
  const head = git(h, 'rev-parse', 'HEAD');
  assert.deepStrictEqual(body.homeCommits, { personal: head });
  const file = path.join(dir, '.local', 'state', 'rules', 'checked', body.snapshot);
  assert.strictEqual(body.receiptPath, file);
  assert.deepStrictEqual(JSON.parse(fs.readFileSync(file, 'utf8')).homeCommits, { personal: head });
  assert.strictEqual(fs.statSync(file).mode & 0o777, 0o600);
  assert.ok(!fs.existsSync(path.join(dir, '.claude')), 'the check writes no view');
});

it('cli: a byte changed in a rendered view exits 1; a conflict exits 3 with no receipt', (dir) => {
  const h = gitHome(dir, [record(1)]);
  const head = git(h, 'rev-parse', 'HEAD');
  const view = path.join(dir, '.claude', 'CLAUDE.md');
  fs.mkdirSync(path.dirname(view));
  fs.writeFileSync(view, '# Owner text\n');
  const w = W.write({ view: { id: 'v', path: view, block: true }, text: '- rule\n', homeCommits: { personal: head }, ruleIds: [], markers: [], machine: 'macbook', space: 'sshlg' },
    { receiptsDir: path.join(dir, 'receipts'), backupDir: path.join(dir, 'bk'), descends: () => true });
  assert.strictEqual(w.result, 'ok', JSON.stringify(w));
  assert.strictEqual(launch(dir, h).status, 0);
  fs.appendFileSync(view, 'owner text after the block\n');
  assert.strictEqual(launch(dir, h).status, 0, 'an edit outside the block is no hand edit');
  fs.writeFileSync(view, fs.readFileSync(view, 'utf8').replace('- rule\n', '- rule, edited\n'));
  const edited = launch(dir, h);
  assert.strictEqual(edited.status, 1, edited.stdout);
  assert.match(edited.stdout, /hand-edited \(edited\)/);
  fs.writeFileSync(path.join(h, `${record(2).id}.yaml`), R.dump(record(2, { topic: 'test.r1', values: { n: 9 } })));
  git(h, 'add', '.');
  git(h, 'commit', '-q', '-m', 'conflict');
  const bad = launch(dir, h);
  assert.strictEqual(bad.status, 3, bad.stdout);
  assert.match(bad.stdout, /failed \(conflict\)/);
  assert.match(bad.stdout, /no check receipt/);
});

it('cli: uncommitted changes in a home exit 3; `rules render` with no viewed target writes nothing; bad flags exit 2', (dir) => {
  const h = gitHome(dir, [record(1)]);
  fs.writeFileSync(path.join(h, `${record(2).id}.yaml`), R.dump(record(2)));
  const res = launch(dir, h);
  assert.strictEqual(res.status, 3, res.stdout);
  assert.match(res.stdout, /uncommitted/);
  const bin = path.join(__dirname, '..', 'bin', 'sshlg-skills.js');
  const env = { PATH: process.env.PATH, HOME: dir };
  const none = spawnSync(process.execPath, [bin, 'rules', 'render', '--machine', 'm', '--space', 's', '--runtimes', 'claude'], { encoding: 'utf8', env });
  assert.strictEqual(none.status, 0, none.stdout + none.stderr);
  assert.match(none.stdout, /no viewed target/);
  assert.ok(!fs.existsSync(path.join(dir, '.claude')) && !fs.existsSync(path.join(dir, '.local', 'state', 'rules', 'receipts')), 'a render with no view wrote something');
  assert.strictEqual(spawnSync(process.execPath, [bin, 'rules', 'render', '--check', '--nope'], { encoding: 'utf8', env }).status, 2);
});

// --- `rules render` (the write) through the real launcher ---
const sha = (f) => require('crypto').createHash('sha256').update(fs.readFileSync(f)).digest('hex');
it('cli render: writes the block into the global file, keeps the owner text, three runs give one hash', (dir) => {
  const h = gitHome(dir, [record(1)]);
  const view = path.join(dir, '.claude', 'CLAUDE.md');
  fs.mkdirSync(path.dirname(view));
  const own = '# Owner rules\n\nKeep me.\n';
  fs.writeFileSync(view, own);
  const hashes = [];
  for (let i = 0; i < 3; i += 1) {
    const r = launch(dir, h, [], []);
    assert.strictEqual(r.status, 0, r.stdout + r.stderr);
    hashes.push(sha(view));
  }
  assert.strictEqual(new Set(hashes).size, 1);
  const t = fs.readFileSync(view, 'utf8');
  assert.ok(t.startsWith(own), 'owner text changed');
  assert.ok(t.includes(`<!-- ${W.BLOCK_ID}:BEGIN -->`) && t.includes(`(rule ${record(1).id})`), t);
  assert.strictEqual(W.read({ path: view, block: true }).state, 'coherent');
  const receipt = JSON.parse(fs.readFileSync(path.join(dir, '.local', 'state', 'rules', 'receipts', 'macbook_sshlg_global-file_claude.json'), 'utf8'));
  assert.strictEqual(receipt.result, 'ok');
  assert.strictEqual(launch(dir, h).status, 0, 'the check reads the rendered view as current');
});
it('cli render: a hand edit in the block exits 1 and is repaired; a conflict exits 3 and keeps the last render', (dir) => {
  const h = gitHome(dir, [record(1)]);
  const view = path.join(dir, '.claude', 'CLAUDE.md');
  fs.mkdirSync(path.dirname(view));
  fs.writeFileSync(view, '# Owner\n');
  assert.strictEqual(launch(dir, h, [], []).status, 0);
  const good = fs.readFileSync(view, 'utf8');
  fs.writeFileSync(view, good.replace(`(rule ${record(1).id})`, '(edited)'));
  const fixed = launch(dir, h, [], []);
  assert.strictEqual(fixed.status, 1, fixed.stdout);
  assert.strictEqual(fs.readFileSync(view, 'utf8'), good, 'the hand edit was not repaired');
  assert.strictEqual(launch(dir, h, [], []).status, 0);
  fs.writeFileSync(path.join(h, `${record(2).id}.yaml`), R.dump(record(2, { topic: 'test.r1', values: { n: 9 } })));
  git(h, 'add', '.');
  git(h, 'commit', '-q', '-m', 'conflict');
  const bad = launch(dir, h, [], []);
  assert.strictEqual(bad.status, 3, bad.stdout);
  assert.strictEqual(fs.readFileSync(view, 'utf8'), good, 'a failed view must keep its last render');
});

it('cli render: a failed view opens one incident with one ceo.task, a repeat adds none, the next ok closes it; --check records none', (dir) => {
  const h = gitHome(dir, [record(1)]);
  const view = path.join(dir, '.claude', 'CLAUDE.md');
  fs.mkdirSync(path.dirname(view));
  fs.writeFileSync(view, '# Owner\n');
  const file = path.join(dir, '.local', 'state', 'rules', 'incidents.json');
  assert.strictEqual(launch(dir, h, [], []).status, 0);
  fs.writeFileSync(path.join(h, `${record(2).id}.yaml`), R.dump(record(2, { topic: 'test.r1', values: { n: 9 } })));
  git(h, 'add', '.');
  git(h, 'commit', '-q', '-m', 'conflict');
  const checkOnly = launch(dir, h);
  assert.strictEqual(checkOnly.status, 3);
  const before = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')).open.length : 0;
  assert.strictEqual(before, 0, '`render --check` must not open an incident');
  const bad = launch(dir, h, [], []);
  assert.strictEqual(bad.status, 3, bad.stdout);
  assert.match(bad.stdout, /incident opened: macbook:sshlg:global-file:claude conflict/);
  let st = JSON.parse(fs.readFileSync(file, 'utf8'));
  assert.strictEqual(st.schema, 'rules-incidents/1');
  assert.strictEqual(st.open.length, 1);
  assert.strictEqual(st.outbox.length, 1);
  assert.strictEqual(st.outbox[0].capability, 'ceo.task');
  assert.strictEqual(fs.statSync(file).mode & 0o777, 0o600);
  const again = launch(dir, h, [], []);
  assert.strictEqual(again.status, 3);
  assert.doesNotMatch(again.stdout, /incident opened/);
  st = JSON.parse(fs.readFileSync(file, 'utf8'));
  assert.strictEqual(st.outbox.length, 1, 'a repeated failure filed a second task');
  git(h, 'rm', '-q', `${record(2).id}.yaml`);
  git(h, 'commit', '-q', '-m', 'fix');
  const fixed = launch(dir, h, [], []);
  assert.strictEqual(fixed.status, 0, fixed.stdout);
  assert.match(fixed.stdout, /incident closed: macbook:sshlg:global-file:claude conflict \(ok\)/);
  st = JSON.parse(fs.readFileSync(file, 'utf8'));
  assert.strictEqual(st.open.length, 0);
  assert.strictEqual(st.closed.length, 1);
  assert.ok(!fs.existsSync(`${file}.lock`), 'the incidents lock was left behind');
});
it('cli render: an unreadable incidents file is left as it is and named', (dir) => {
  const h = gitHome(dir, [record(1)]);
  const file = path.join(dir, '.local', 'state', 'rules', 'incidents.json');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, '{ not json');
  fs.mkdirSync(path.join(dir, '.claude'));
  const r = launch(dir, h, [], []);
  assert.strictEqual(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /incidents: not updated \(incidents.json unreadable\)/);
  assert.strictEqual(fs.readFileSync(file, 'utf8'), '{ not json');
});

fs.rmSync(tmp, { recursive: true, force: true });
if (failures.length) {
  console.error(`FAIL: rules check, ${failures.length} of ${checks}`);
  for (const f of failures) console.error(`  ${f}`);
  process.exit(1);
}
console.log(`OK (${checks} checks)`);
