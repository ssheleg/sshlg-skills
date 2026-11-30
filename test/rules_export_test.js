#!/usr/bin/env node
'use strict';
require('./tmproot.js').isolate(); // B-350: no inherited host config root reaches this suite or its children
// Fixtures for lib/rules-export.js: `rules export --home <path> [--json]` (B-383, M2-02).
// A home of valid records exports them sorted, exit 0; a record outside the subset is
// refused with its file and line, a record that fails rule/1 with its reasons, a file
// not named for its id and a repeated id are refused, exit 1; no home.yaml or a bad one
// exits 2; usage errors exit 2; retired.yaml and gold/ are named as not read; the real
// launcher answers the same and writes nothing into the home.

const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const R = require('../lib/rulerecords.js');
const X = require('../lib/rules-export.js');

let checks = 0;
const failures = [];
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'rules-export-'));
function it(name, fn) {
  checks += 1;
  const dir = fs.mkdtempSync(path.join(tmp, 'h-'));
  try { fn(dir); } catch (e) { failures.push(`${name}: ${e.message}`); }
}

function record(seq, over = {}) {
  const orderId = 'ord-test';
  return Object.assign({
    id: R.ruleId('PR', '2026-11-30', orderId, seq), rev: 1, state: 'active',
    text: `Rule number ${seq} for the export fixtures.`, topic: `test.r${seq}`, values: { n: seq },
    class: 'advice', binding: false, gate: null,
    scope: { sides: ['personal'], runtimes: [], machines: [], spaces: [], roles: [], projects: [] },
    load: 'always', triggers: [], origin: null,
    source: { date: '2026-11-30', channel: 'test', orderId, orderSeq: seq, wordsRef: null },
    supersedes: [], narrows: null, recallQuery: null, recordedAt: '2026-11-30T12:00:00Z',
    recordedBy: { tool: 'test', project: 'sshlg-skills' },
  }, over);
}
function home(dir, recs, homeText = 'home: personal\nside: personal\nrepo: ssheleg/sshlg-personal-os\n') {
  if (homeText !== null) fs.writeFileSync(path.join(dir, 'home.yaml'), homeText);
  for (const r of recs) fs.writeFileSync(path.join(dir, `${r.id}.yaml`), R.dump(r));
}
function cli(args) {
  let out = '';
  const code = X.cli(args, (s) => { out += s; });
  return { code, out };
}

it('a home of valid records exports them sorted, exit 0', (dir) => {
  const recs = [record(2), record(1), record(3)];
  home(dir, recs);
  const res = X.exportHome(dir);
  assert.strictEqual(res.schema, 'rules-export/1');
  assert.deepStrictEqual([res.home, res.side, res.repo], ['personal', 'personal', 'ssheleg/sshlg-personal-os']);
  assert.deepStrictEqual(res.rules.map((r) => r.id), recs.map((r) => r.id).sort());
  assert.deepStrictEqual(res.refused, []);
  const j = cli(['--home', dir, '--json']);
  assert.strictEqual(j.code, 0);
  assert.strictEqual(JSON.parse(j.out).rules.length, 3);
});

it('a record outside the subset is refused with its file and line, exit 1', (dir) => {
  home(dir, [record(1)]);
  fs.writeFileSync(path.join(dir, 'PR-20261130-0000000000.yaml'), 'id: x\ntext: |\n  block\n');
  const res = X.exportHome(dir);
  assert.strictEqual(res.rules.length, 1);
  assert.deepStrictEqual(res.refused.map((r) => [r.file, r.line]), [['PR-20261130-0000000000.yaml', 2]]);
  const t = cli(['--home', dir]);
  assert.strictEqual(t.code, 1);
  assert.match(t.out, /refused PR-20261130-0000000000\.yaml:2: block scalars/);
});

it('a record that fails rule/1, a misnamed file and a repeated id are refused', (dir) => {
  const good = record(1);
  home(dir, [good, record(2, { text: 'has — a dash' })]);
  fs.writeFileSync(path.join(dir, 'misnamed.yaml'), R.dump(record(3)));
  fs.writeFileSync(path.join(dir, `${good.id}.copy.yaml`), R.dump(good));
  const res = X.exportHome(dir);
  const by = Object.fromEntries(res.refused.map((r) => [r.file, r.reasons.join('; ')]));
  assert.match(by[`${record(2).id}.yaml`], /em dash/);
  assert.match(by['misnamed.yaml'], /file name must be/);
  assert.match(by[`${good.id}.copy.yaml`], /file name must be/);
  assert.deepStrictEqual(res.rules.map((r) => r.id), [good.id]);
});

it('a record of another side is refused against home.yaml', (dir) => {
  home(dir, [record(1, { scope: { sides: ['org:passioncode'], runtimes: [], machines: [], spaces: [], roles: [], projects: [] } })]);
  assert.match(X.exportHome(dir).refused[0].reasons.join(' '), /home's side/);
});

it('no home.yaml, or a malformed one, exits 2', (dir) => {
  home(dir, [record(1)], null);
  assert.match(X.exportHome(dir).fatal, /home\.yaml: not found/);
  assert.strictEqual(cli(['--home', dir]).code, 2);
  fs.writeFileSync(path.join(dir, 'home.yaml'), 'home: x\nside: Personal\nrepo: r\n');
  assert.match(X.exportHome(dir).fatal, /malformed/);
  fs.writeFileSync(path.join(dir, 'home.yaml'), 'home: [a, b]\n');
  assert.match(X.exportHome(dir).fatal, /home\.yaml:1: flow/);
});

it('usage errors exit 2', () => {
  assert.strictEqual(cli([]).code, 2);
  assert.strictEqual(cli(['--home']).code, 2);
  assert.strictEqual(cli(['--home', '/x', '--json', '--json']).code, 2);
  assert.strictEqual(cli(['--apply']).code, 2);
});

it('retired.yaml and gold/ are named as not read, other files skipped', (dir) => {
  home(dir, [record(1)]);
  fs.writeFileSync(path.join(dir, 'retired.yaml'), 'anything: here\n');
  fs.mkdirSync(path.join(dir, 'gold'));
  fs.writeFileSync(path.join(dir, 'README.md'), '# notes\n');
  const res = X.exportHome(dir);
  assert.deepStrictEqual(res.notRead, ['gold', 'retired.yaml']);
  assert.deepStrictEqual(res.refused, []);
});

it('the launcher answers the same and writes nothing into the home', (dir) => {
  home(dir, [record(1), record(2)]);
  const before = fs.readdirSync(dir).map((f) => [f, fs.readFileSync(path.join(dir, f), 'utf8')]);
  const bin = path.join(__dirname, '..', 'bin', 'sshlg-skills.js');
  const r = spawnSync(process.execPath, [bin, 'rules', 'export', '--home', dir, '--json'], { encoding: 'utf8', timeout: 30000 });
  assert.strictEqual(r.status, 0, r.stdout + r.stderr);
  assert.strictEqual(JSON.parse(r.stdout).rules.length, 2);
  const after = fs.readdirSync(dir).map((f) => [f, fs.readFileSync(path.join(dir, f), 'utf8')]);
  assert.deepStrictEqual(after, before);
});

fs.rmSync(tmp, { recursive: true, force: true });
if (failures.length) {
  console.error(`FAIL: rules export, ${failures.length} of ${checks}`);
  for (const f of failures) console.error(`  ${f}`);
  process.exit(1);
}
console.log(`OK (${checks} checks)`);
