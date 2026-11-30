#!/usr/bin/env node
'use strict';
require('./tmproot.js').isolate(); // B-350: no inherited host config root reaches this suite or its children
// Fixtures for lib/ruleswrite.js (B-383, M2-02, spec C2 "Write protocol"; intake
// decision 4). The installed check the row names: "a kill at each write step recovers".
// Each kill case stops the protocol after step N, leaves the lock behind as a dead
// process would, then a later run (another pid) recovers and the reader sees one
// coherent generation.

const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const W = require('../lib/ruleswrite.js');
const { protect } = require('../lib/apply.js');

let checks = 0;
const failures = [];
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'rules-write-'));
function it(name, fn) {
  checks += 1;
  const dir = fs.mkdtempSync(path.join(tmp, 'c-'));
  try { fn(dir); } catch (e) { failures.push(`${name}: ${e.stack.split('\n').slice(0, 2).join(' ')}`); }
}

// One process per pid: the live one is the run in progress; any other is dead.
function deps(pid, dir) {
  return { pid, alive: (p) => p === pid, now: () => '2026-11-30T19:00:00.000Z',
    protect: (file, o) => protect(file, { ...o, backupDir: path.join(dir, 'backups') }) };
}
const DESC = { a2: 'a1', a3: 'a2', b2: 'b1' };
function descends(home, a, b) {
  if (a === b) return true;
  let x = a;
  while (DESC[x]) { x = DESC[x]; if (x === b) return true; }
  let y = b;
  while (DESC[y]) { y = DESC[y]; if (y === a) return false; }
  return null;
}
function setup(dir) {
  const view = { id: 'claude-global', path: path.join(dir, 'CLAUDE.md') };
  const opts = { receiptsDir: path.join(dir, 'receipts'), backupDir: path.join(dir, 'backups'), descends };
  return { view, opts };
}
function input(view, commits, text) {
  return { view, text, homeCommits: commits, ruleIds: ['R1'], markers: [], machine: 'macbook', space: 'sshlg' };
}
const receipt = (o, v) => JSON.parse(fs.readFileSync(path.join(o.receiptsDir, `${v.id}.json`), 'utf8'));
const ls = (dir) => fs.readdirSync(dir).sort();

// Generation test, pure.
it('generation test: no sidecar is a first render', () => {
  assert.deepStrictEqual(W.generationTest({ personal: 'a1' }, null, 'x', descends), { go: true, detail: 'first-render' });
});
it('generation test: a newer commit goes', () => {
  const r = W.generationTest({ personal: 'a2' }, { registryCommits: { personal: 'a1' }, sha256: 'x' }, 'x', descends);
  assert.strictEqual(r.go, true);
  assert.strictEqual(r.detail, 'newer-commits');
});
it('generation test: an older commit is superseded-run', () => {
  const r = W.generationTest({ personal: 'a1' }, { registryCommits: { personal: 'a2' }, sha256: 'x' }, 'y', descends);
  assert.deepStrictEqual(r, { go: false, reason: 'superseded-run', detail: 'older:personal' });
});
it('generation test: an incomparable commit stops', () => {
  const r = W.generationTest({ personal: 'zz' }, { registryCommits: { personal: 'a1' }, sha256: 'x' }, 'y', descends);
  assert.deepStrictEqual(r, { go: false, reason: 'superseded-run', detail: 'incomparable:personal' });
});
it('generation test: a mix of newer and older homes stops', () => {
  const r = W.generationTest({ personal: 'a3', org: 'b1' }, { registryCommits: { personal: 'a1', org: 'b2' }, sha256: 'x' }, 'y', descends);
  assert.strictEqual(r.go, false);
  assert.strictEqual(r.detail, 'older:org');
});
it('generation test: same commits and same hash stop, a new hash goes', () => {
  const side = { registryCommits: { personal: 'a1' }, sha256: 'x' };
  assert.strictEqual(W.generationTest({ personal: 'a1' }, side, 'x', descends).detail, 'same-generation');
  assert.deepStrictEqual(W.generationTest({ personal: 'a1' }, side, 'y', descends), { go: true, detail: 'new-hash' });
});
it('generation id is order-free and needs a home', () => {
  assert.strictEqual(W.generationOf({ a: '1', b: '2' }), W.generationOf({ b: '2', a: '1' }));
  assert.notStrictEqual(W.generationOf({ a: '1' }), W.generationOf({ a: '2' }));
  assert.throws(() => W.generationOf({}), /at least one home/);
});

// The whole protocol.
it('a first write leaves a coherent view, its sidecar and an ok receipt (mode 600)', (dir) => {
  const { view, opts } = setup(dir);
  const r = W.write(input(view, { personal: 'a1' }, 'body\n'), opts, deps(100, dir));
  assert.strictEqual(r.result, 'ok');
  const text = fs.readFileSync(view.path, 'utf8');
  assert.ok(text.split('\n')[0].includes('rules: generated, do not edit; generation '), text);
  assert.ok(text.endsWith('body\n'));
  const side = JSON.parse(fs.readFileSync(path.join(dir, 'CLAUDE.rules.json'), 'utf8'));
  assert.strictEqual(side.schema, 'rules-sidecar/1');
  assert.deepStrictEqual(side.registryCommits, { personal: 'a1' });
  assert.deepStrictEqual(W.read(view), { state: 'coherent', generation: r.generation, edited: false });
  const rc = receipt(opts, view);
  assert.strictEqual(rc.schema, 'render-receipt/1');
  assert.strictEqual(rc.result, 'ok');
  assert.strictEqual(rc.machine, 'macbook');
  assert.strictEqual(fs.statSync(path.join(opts.receiptsDir, 'claude-global.json')).mode & 0o777, 0o600);
  assert.deepStrictEqual(ls(dir).filter((f) => /\.(new|lock)$/.test(f)), []);
});
it('a second write backs up the old view through protect() first', (dir) => {
  const { view, opts } = setup(dir);
  W.write(input(view, { personal: 'a1' }, 'one\n'), opts, deps(100, dir));
  W.write(input(view, { personal: 'a2' }, 'two\n'), opts, deps(101, dir));
  const copies = fs.readdirSync(path.join(dir, 'backups'), { recursive: true }).filter((f) => !fs.statSync(path.join(dir, 'backups', f)).isDirectory());
  assert.ok(copies.length >= 1, 'no backup copy');
  assert.ok(copies.some((f) => fs.readFileSync(path.join(dir, 'backups', f), 'utf8').endsWith('one\n')), copies.join(','));
});
it('an older run stops superseded-run and writes nothing to the view', (dir) => {
  const { view, opts } = setup(dir);
  W.write(input(view, { personal: 'a2' }, 'new\n'), opts, deps(100, dir));
  const before = fs.readFileSync(view.path, 'utf8');
  const r = W.write(input(view, { personal: 'a1' }, 'old\n'), opts, deps(101, dir));
  assert.strictEqual(r.result, 'stopped');
  assert.strictEqual(r.reason, 'superseded-run');
  assert.strictEqual(fs.readFileSync(view.path, 'utf8'), before);
  assert.strictEqual(receipt(opts, view).reason, 'superseded-run');
});
it('three identical runs give one hash (idempotence)', (dir) => {
  const { view, opts } = setup(dir);
  const hashes = [];
  for (let i = 0; i < 3; i += 1) {
    W.write(input(view, { personal: 'a1' }, 'same\n'), opts, deps(200 + i, dir));
    hashes.push(require('crypto').createHash('sha256').update(fs.readFileSync(view.path)).digest('hex'));
  }
  assert.strictEqual(new Set(hashes).size, 1);
  // An unchanged run keeps the ok receipt: no incident opens for a run with nothing new.
  assert.strictEqual(receipt(opts, view).result, 'ok');
});
it('a live lock holder makes the run return locked', (dir) => {
  const { view, opts } = setup(dir);
  fs.writeFileSync(`${view.path}.lock`, JSON.stringify({ pid: 999, at: 'x' }));
  const r = W.write(input(view, { personal: 'a1' }, 'b\n'), opts, { ...deps(100, dir), alive: (p) => p === 999 });
  assert.strictEqual(r.result, 'locked');
  assert.ok(!fs.existsSync(view.path));
});
it('a backup that fails cancels the write: write-error, old view kept, no staged files', (dir) => {
  const { view, opts } = setup(dir);
  W.write(input(view, { personal: 'a1' }, 'one\n'), opts, deps(100, dir));
  const before = fs.readFileSync(view.path, 'utf8');
  const r = W.write(input(view, { personal: 'a2' }, 'two\n'), opts,
    { ...deps(101, dir), protect: () => ({ action: 'backup-failed', error: 'disk full' }) });
  assert.strictEqual(r.result, 'failed');
  assert.strictEqual(r.reason, 'write-error');
  assert.strictEqual(fs.readFileSync(view.path, 'utf8'), before);
  assert.deepStrictEqual(ls(dir).filter((f) => f.endsWith('.new')), []);
  assert.strictEqual(receipt(opts, view).reason, 'write-error');
});

// A kill after each step, then the next run (another pid) recovers.
for (const step of [1, 2, 3, 4, 5]) {
  it(`a kill after step ${step} recovers to one coherent generation`, (dir) => {
    const { view, opts } = setup(dir);
    W.write(input(view, { personal: 'a1' }, 'old\n'), opts, deps(100, dir));
    const oldGen = W.read(view).generation;
    assert.throws(() => W.write(input(view, { personal: 'a2' }, 'new\n'), { ...opts, crashAfter: step }, deps(101, dir)), /killed after step/);
    assert.ok(fs.existsSync(`${view.path}.lock`), 'the kill left no lock');
    const mid = W.read(view, deps(300, dir));
    if (step === 4) assert.strictEqual(mid.state, 'incoherent'); // sidecar renamed, view not yet
    else assert.strictEqual(mid.state, 'coherent');
    const rec = W.recover(view, opts, deps(102, dir));
    const expected = { 1: null, 2: null, 3: 'renamed-both', 4: 'renamed-view', 5: 'receipt-ok' }[step];
    assert.strictEqual(rec, expected);
    const after = W.read(view, deps(102, dir));
    assert.strictEqual(after.state, 'coherent');
    if (step >= 3) assert.notStrictEqual(after.generation, oldGen);
    // The next run converges on the new generation either way, with nothing left staged or locked.
    const again = W.write(input(view, { personal: 'a2' }, 'new\n'), opts, deps(103, dir));
    assert.ok(['ok', 'stopped'].includes(again.result), again.result);
    assert.ok(fs.readFileSync(view.path, 'utf8').endsWith('new\n'));
    assert.strictEqual(W.read(view, deps(103, dir)).state, 'coherent');
    assert.deepStrictEqual(ls(dir).filter((f) => /\.(new|lock)$/.test(f)), []);
    assert.strictEqual(receipt(opts, view).result, 'ok');
  });
}
it('recovery waits while the lock holder lives', (dir) => {
  const { view, opts } = setup(dir);
  W.write(input(view, { personal: 'a1' }, 'old\n'), opts, deps(100, dir));
  assert.throws(() => W.write(input(view, { personal: 'a2' }, 'new\n'), { ...opts, crashAfter: 3 }, deps(101, dir)));
  assert.strictEqual(W.recover(view, opts, { ...deps(102, dir), alive: (p) => p === 101 }), 'locked');
  assert.strictEqual(receipt(opts, view).result, 'pending');
});
it('a pending receipt whose staged files vanished is abandoned and the run redoes', (dir) => {
  const { view, opts } = setup(dir);
  W.write(input(view, { personal: 'a1' }, 'old\n'), opts, deps(100, dir));
  assert.throws(() => W.write(input(view, { personal: 'a2' }, 'new\n'), { ...opts, crashAfter: 3 }, deps(101, dir)));
  fs.unlinkSync(`${view.path}.new`);
  assert.strictEqual(W.recover(view, opts, deps(102, dir)), 'redo');
  assert.strictEqual(receipt(opts, view).result, 'failed');
  assert.ok(fs.readFileSync(view.path, 'utf8').endsWith('old\n'));
  assert.strictEqual(W.write(input(view, { personal: 'a2' }, 'new\n'), opts, deps(103, dir)).result, 'ok');
});
it('the reader: absent, a hand edit flagged, an unknown sidecar incoherent', (dir) => {
  const { view, opts } = setup(dir);
  assert.deepStrictEqual(W.read(view), { state: 'absent' });
  W.write(input(view, { personal: 'a1' }, 'body\n'), opts, deps(100, dir));
  fs.appendFileSync(view.path, 'a hand edit\n');
  assert.strictEqual(W.read(view).edited, true);
  fs.writeFileSync(path.join(dir, 'CLAUDE.rules.json'), '{"generation":"0"}');
  assert.strictEqual(W.read(view, deps(100, dir)).state, 'incoherent');
});
it('with no protect in deps the default protect() refuses without a backup place', (dir) => {
  const { view, opts } = setup(dir);
  W.write(input(view, { personal: 'a1' }, 'one\n'), opts, deps(100, dir));
  const { backupDir, ...bare } = opts;
  const r = W.write(input(view, { personal: 'a2' }, 'two\n'), bare, { pid: 101, alive: (q) => q === 101 });
  assert.strictEqual(r.result, 'failed');
  assert.strictEqual(r.reason, 'write-error');
  assert.ok(fs.readFileSync(view.path, 'utf8').endsWith('one\n'));
});
it('a deleted view is regenerated by an unchanged run', (dir) => {
  const { view, opts } = setup(dir);
  W.write(input(view, { personal: 'a1' }, 'body\n'), opts, deps(100, dir));
  fs.unlinkSync(view.path);
  const r = W.write(input(view, { personal: 'a1' }, 'body\n'), opts, deps(101, dir));
  assert.strictEqual(r.result, 'ok');
  assert.strictEqual(W.read(view).state, 'coherent');
});
it('a hand-edited view is repaired by an unchanged run, the edit kept in a backup', (dir) => {
  const { view, opts } = setup(dir);
  W.write(input(view, { personal: 'a1' }, 'body\n'), opts, deps(100, dir));
  fs.appendFileSync(view.path, 'hand edit\n');
  assert.strictEqual(W.generationTest({ personal: 'a1' }, JSON.parse(fs.readFileSync(path.join(dir, 'CLAUDE.rules.json'), 'utf8')),
    'x', descends, 'other').go, true);
  const r = W.write(input(view, { personal: 'a1' }, 'body\n'), opts, deps(101, dir));
  assert.strictEqual(r.result, 'ok');
  assert.strictEqual(W.read(view).edited, false);
  const copies = fs.readdirSync(path.join(dir, 'backups'), { recursive: true }).map((f) => path.join(dir, 'backups', f)).filter((f) => fs.statSync(f).isFile());
  assert.ok(copies.some((f) => fs.readFileSync(f, 'utf8').includes('hand edit')));
});
it('the lock is never empty and an unlock leaves another holder alone', (dir) => {
  const { view, opts } = setup(dir);
  assert.throws(() => W.write(input(view, { personal: 'a1' }, 'b\n'), { ...opts, crashAfter: 2 }, deps(100, dir)));
  const left = JSON.parse(fs.readFileSync(`${view.path}.lock`, 'utf8'));
  assert.strictEqual(left.pid, 100);
  assert.match(left.token, /^[0-9a-f]{16}$/);
  fs.writeFileSync(`${view.path}.lock`, JSON.stringify({ pid: 5, at: 'x', token: 'z' }));
  const r = W.write(input(view, { personal: 'a1' }, 'b\n'), opts, { ...deps(101, dir), alive: (q) => q === 5 || q === 101 });
  assert.strictEqual(r.result, 'locked');
  assert.strictEqual(JSON.parse(fs.readFileSync(`${view.path}.lock`, 'utf8')).pid, 5);
  assert.deepStrictEqual(ls(dir).filter((f) => /\.(tmp|stale)$/.test(f)), []);
});
it('the reader waits once for a live render, then reads incoherent', (dir) => {
  const { view, opts } = setup(dir);
  W.write(input(view, { personal: 'a1' }, 'old\n'), opts, deps(100, dir));
  fs.writeFileSync(path.join(dir, 'CLAUDE.rules.json'), '{"generation":"0"}');
  fs.writeFileSync(`${view.path}.lock`, JSON.stringify({ pid: 7, at: 'x', token: 't' }));
  let slept = 0;
  const r = W.read(view, { pid: 1, alive: (q) => q === 7, sleep: () => { slept += 1; } });
  assert.strictEqual(slept, 1);
  assert.deepStrictEqual(r, { state: 'incoherent', locked: true });
});
it('a header quoted inside a line is not the view generation', () => {
  assert.strictEqual(W.viewGeneration(`text <!-- rules: generated, do not edit; generation ${'a'.repeat(64)} -->`), null);
  assert.strictEqual(W.viewGeneration(`own\n# rules: generated, do not edit; generation ${'b'.repeat(64)}; commits x`), 'b'.repeat(64));
});
it('a view id that is not a bare name is refused', (dir) => {
  assert.throws(() => W.write(input({ id: '../x', path: path.join(dir, 'v.md') }, { p: '1' }, 'b'), { receiptsDir: dir }), /bare name/);
});

// Block mode (intake decision 3): a view inside a shared global file is the block
// SSHLG:RULES:VIEW; every byte outside it is the owner's and is kept.
const OWN_TOP = '# Owner rules\n\nKeep this line.\n';
const OWN_BOTTOM = '\n## Later\n\nAnd this one.\n';
function blockSetup(dir, withBlock) {
  const { view, opts } = setup(dir);
  const bview = { ...view, block: true };
  fs.writeFileSync(view.path, withBlock ? `${OWN_TOP}\n${W.blockText('<!-- old -->', '- old\n')}${OWN_BOTTOM}` : OWN_TOP);
  return { view: bview, opts };
}
it('block: a first render appends the block and keeps the owner text byte for byte', (dir) => {
  const { view, opts } = blockSetup(dir, false);
  assert.strictEqual(W.write(input(view, { personal: 'a1' }, '- R1\n'), opts, deps(100, dir)).result, 'ok');
  const t = fs.readFileSync(view.path, 'utf8');
  assert.ok(t.startsWith(OWN_TOP), 'owner text moved');
  const span = W.blockSpan(t);
  assert.ok(span && !span.error && span.text.includes('- R1'));
  assert.strictEqual(W.read(view).state, 'coherent');
  assert.strictEqual(W.read(view).edited, false);
  const side = JSON.parse(fs.readFileSync(path.join(dir, 'CLAUDE.rules.json'), 'utf8'));
  assert.strictEqual(side.block, W.BLOCK_ID);
});
it('block: a newer render replaces only the span; three identical runs give one hash', (dir) => {
  const { view, opts } = blockSetup(dir, true);
  const hashes = [];
  for (let i = 0; i < 3; i += 1) {
    W.write(input(view, { personal: 'a2' }, '- R2\n'), opts, deps(100 + i, dir));
    hashes.push(require('crypto').createHash('sha256').update(fs.readFileSync(view.path)).digest('hex'));
  }
  assert.strictEqual(new Set(hashes).size, 1);
  const t = fs.readFileSync(view.path, 'utf8');
  assert.ok(t.startsWith(`${OWN_TOP}\n<!-- ${W.BLOCK_ID}:BEGIN -->`) && t.endsWith(OWN_BOTTOM), 'bytes outside the block changed');
  assert.ok(!t.includes('- old'));
});
it('block: an owner edit outside the block is no hand edit and survives the next render', (dir) => {
  const { view, opts } = blockSetup(dir, false);
  W.write(input(view, { personal: 'a1' }, '- R1\n'), opts, deps(100, dir));
  fs.appendFileSync(view.path, 'Owner added this.\n');
  assert.strictEqual(W.read(view).edited, false);
  const r = W.write(input(view, { personal: 'a2' }, '- R2\n'), opts, deps(101, dir));
  assert.strictEqual(r.result, 'ok');
  assert.ok(fs.readFileSync(view.path, 'utf8').endsWith('Owner added this.\n'));
});
it('block: an edit inside the block is a hand edit, repaired by an unchanged run', (dir) => {
  const { view, opts } = blockSetup(dir, false);
  W.write(input(view, { personal: 'a1' }, '- R1\n'), opts, deps(100, dir));
  fs.writeFileSync(view.path, fs.readFileSync(view.path, 'utf8').replace('- R1', '- R1 changed'));
  assert.strictEqual(W.read(view).edited, true);
  assert.strictEqual(W.write(input(view, { personal: 'a1' }, '- R1\n'), opts, deps(101, dir)).result, 'ok');
  assert.strictEqual(W.read(view).edited, false);
  assert.ok(fs.readFileSync(view.path, 'utf8').startsWith(OWN_TOP));
});
it('block: two BEGIN markers fail write-error and leave the file as it was', (dir) => {
  const { view, opts } = blockSetup(dir, true);
  const twice = `${fs.readFileSync(view.path, 'utf8')}<!-- ${W.BLOCK_ID}:BEGIN -->\n`;
  fs.writeFileSync(view.path, twice);
  const r = W.write(input(view, { personal: 'a1' }, '- R1\n'), opts, deps(100, dir));
  assert.strictEqual(r.reason, 'write-error');
  assert.strictEqual(fs.readFileSync(view.path, 'utf8'), twice);
});
it('block: a file changed by its owner during the render is not overwritten', (dir) => {
  const { view, opts } = blockSetup(dir, false);
  let edited = false;
  // The backup in step (2) runs after the render read the file: the owner types right then.
  const base = deps(100, dir);
  const d = { ...base, protect: (file, o) => { const r = base.protect(file, o); if (!edited) { edited = true; fs.appendFileSync(view.path, 'typed meanwhile\n'); } return r; } };
  const r = W.write(input(view, { personal: 'a1' }, '- R1\n'), opts, d);
  assert.strictEqual(r.reason, 'write-error');
  assert.strictEqual(fs.readFileSync(view.path, 'utf8'), `${OWN_TOP}typed meanwhile\n`);
  assert.ok(!fs.existsSync(`${view.path}.new`));
  assert.strictEqual(W.write(input(view, { personal: 'a1' }, '- R1\n'), opts, deps(101, dir)).result, 'ok');
  assert.ok(fs.readFileSync(view.path, 'utf8').includes('typed meanwhile\n'));
});
for (const step of [1, 2, 3, 4, 5]) {
  it(`block: a kill after step ${step} recovers and keeps the owner text`, (dir) => {
    const { view, opts } = blockSetup(dir, true);
    assert.throws(() => W.write(input(view, { personal: 'a2' }, '- R2\n'), { ...opts, crashAfter: step }, deps(101, dir)), /killed after step/);
    const r = W.write(input(view, { personal: 'a2' }, '- R2\n'), opts, deps(102, dir));
    assert.ok(['ok', 'stopped'].includes(r.result), JSON.stringify(r));
    const t = fs.readFileSync(view.path, 'utf8');
    assert.ok(t.startsWith(OWN_TOP) && t.endsWith(OWN_BOTTOM) && t.includes('- R2'), t);
    assert.strictEqual(W.read(view).state, 'coherent');
  });
}
it('block: a recovery that finds the file changed after staging abandons the staged copy', (dir) => {
  const { view, opts } = blockSetup(dir, true);
  assert.throws(() => W.write(input(view, { personal: 'a2' }, '- R2\n'), { ...opts, crashAfter: 3 }, deps(101, dir)));
  fs.appendFileSync(view.path, 'typed after the kill\n');
  assert.strictEqual(W.recover(view, opts, deps(102, dir)), 'redo-changed');
  assert.ok(fs.readFileSync(view.path, 'utf8').endsWith('typed after the kill\n'));
  assert.ok(!fs.existsSync(`${view.path}.new`));
  assert.strictEqual(W.write(input(view, { personal: 'a2' }, '- R2\n'), opts, deps(103, dir)).result, 'ok');
  const t = fs.readFileSync(view.path, 'utf8');
  assert.ok(t.includes('- R2') && t.endsWith('typed after the kill\n'));
});

fs.rmSync(tmp, { recursive: true, force: true });
if (failures.length) {
  console.error(`FAIL: rules write, ${failures.length} of ${checks}`);
  for (const f of failures) console.error(`  ${f}`);
  process.exit(1);
}
console.log(`OK (${checks} checks)`);
