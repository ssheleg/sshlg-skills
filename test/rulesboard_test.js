#!/usr/bin/env node
'use strict';
require('./tmproot.js').isolate(); // B-350: no inherited host config root reaches this suite or its children
// Fixtures for lib/rulesboard.js and `rules incidents [--file]` (B-383, M2-02, spec C2):
// the outbox is filed as one `ceo.task` per entry to the one Project com.directory lists,
// under the entry's event id; only what the board took leaves the outbox; a board that
// cannot be reached loses nothing and a retry reuses the same keys. The board is a fake
// fabric-mcp (stdio JSON-RPC) written into the temporary folder: no real board is reached.

const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const N = require('../lib/rulesincidents.js');

let checks = 0;
const failures = [];
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'rules-board-'));
function it(name, fn) {
  checks += 1;
  const dir = fs.mkdtempSync(path.join(tmp, 'c-'));
  try { fn(dir); } catch (e) { failures.push(`${name}: ${e.message}`); }
}

const FAKE = `#!/usr/bin/env node
const fs = require('fs');
const mode = process.env.FAKE_MODE || 'ok';
const log = process.env.FAKE_LOG;
let whoami = 0;
let buf = '';
const reply = (id, text, isError) => process.stdout.write(JSON.stringify({ jsonrpc: '2.0', id, result: { content: [{ type: 'text', text }], isError: !!isError } }) + '\\n');
process.stdin.on('data', (d) => {
  buf += d;
  let i;
  while ((i = buf.indexOf('\\n')) >= 0) {
    const m = JSON.parse(buf.slice(0, i)); buf = buf.slice(i + 1);
    if (m.method === 'initialize') { process.stdout.write(JSON.stringify({ jsonrpc: '2.0', id: m.id, result: {} }) + '\\n'); continue; }
    if (m.method !== 'tools/call') continue;
    const { name, arguments: a } = m.params;
    if (name === 'fabric_whoami') { whoami += 1; if (whoami === 1) reply(m.id, 'Connecting to Fabric. Call this tool again in a moment.', true); else reply(m.id, '{}'); continue; }
    if (name === 'com.directory') {
      const ceo = { id: 'ceo-project', name: 'CEO', capabilities: [{ capability: 'ceo.task', responder: 'active' }] };
      reply(m.id, JSON.stringify({ projects: mode === 'two-ceos' ? [ceo, { ...ceo, id: 'other' }] : [ceo] })); continue;
    }
    if (name === 'com.status') { reply(m.id, JSON.stringify({ idempotency: { epoch: 7 } })); continue; }
    if (name === 'com.submit') {
      if (log) fs.appendFileSync(log, JSON.stringify(a) + '\\n');
      if (mode === 'refuse-second' && a.idempotency.key.includes('codex')) { reply(m.id, 'not_authorized', true); continue; }
      reply(m.id, JSON.stringify({ message: 'msg-' + a.idempotency.key.length, thread: 'thr-1', request: { state: 'queued' } })); continue;
    }
    reply(m.id, 'unknown tool', true);
  }
});
`;

const V = 'macbook:sshlg:global-file:claude';
const X = 'macbook:sshlg:global-file:codex';
function seed(dir, views) {
  const s = N.step(N.empty(), { views: views.map((id) => ({ id, result: 'failed', reasons: ['conflict'] })) }, '2026-11-30T22:00:00.000Z', 'gen').state;
  const file = path.join(dir, '.local', 'state', 'rules', 'incidents.json');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(s));
  return file;
}
function run(dir, args, mode = 'ok', mcp = null) {
  const fake = path.join(dir, 'fabric-mcp');
  fs.writeFileSync(fake, FAKE, { mode: 0o755 });
  const bin = path.join(__dirname, '..', 'bin', 'sshlg-skills.js');
  const env = { PATH: process.env.PATH, HOME: dir, FAKE_MODE: mode, FAKE_LOG: path.join(dir, 'submits.log'),
    SSHLG_RULES_FABRIC_MCP: mcp || fake, SSHLG_RULES_BOARD_CWD: dir };
  return spawnSync(process.execPath, [bin, 'rules', 'incidents', ...args], { encoding: 'utf8', env, cwd: dir });
}
const submits = (dir) => (fs.existsSync(path.join(dir, 'submits.log'))
  ? fs.readFileSync(path.join(dir, 'submits.log'), 'utf8').trim().split('\n').map((l) => JSON.parse(l)) : []);

it('bare `rules incidents` lists and files nothing; exit 1 while the outbox waits', (dir) => {
  seed(dir, [V]);
  const r = run(dir, []);
  assert.strictEqual(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stdout, /1 open, 1 waiting for the board/);
  assert.strictEqual(submits(dir).length, 0);
});

it('--file files one ceo.task per entry to the one CEO Project under the event id, then the outbox is empty', (dir) => {
  const file = seed(dir, [V, X]);
  const r = run(dir, ['--file']);
  assert.strictEqual(r.status, 0, r.stdout + r.stderr);
  const s = submits(dir);
  assert.strictEqual(s.length, 2);
  for (const a of s) {
    assert.strictEqual(a.request.capability, 'ceo.task');
    assert.strictEqual(a.request.target, 'ceo-project');
    assert.deepStrictEqual(a.thread.new.participants, ['ceo-project']);
    assert.strictEqual(a.idempotency.epoch, 7);
    assert.match(a.idempotency.key, /^rules-render-macbook:sshlg:global-file:(claude|codex)-conflict-/);
  }
  const st = JSON.parse(fs.readFileSync(file, 'utf8'));
  assert.strictEqual(st.outbox.length, 0);
  assert.ok(st.open.every((i) => i.filed && i.filed.thread === 'thr-1'));
  assert.strictEqual(fs.statSync(file).mode & 0o777, 0o600);
  const again = run(dir, ['--file']);
  assert.strictEqual(again.status, 0);
  assert.strictEqual(submits(dir).length, 2, 'an empty outbox filed again');
  assert.ok(!fs.existsSync(`${file}.lock`), 'the lock was left behind');
});

it('a refused entry stays in the outbox (exit 1) and is retried under the same key', (dir) => {
  const file = seed(dir, [V, X]);
  const r = run(dir, ['--file'], 'refuse-second');
  assert.strictEqual(r.status, 1, r.stdout);
  assert.match(r.stdout, /not filed: rules-render-macbook:sshlg:global-file:codex/);
  const st = JSON.parse(fs.readFileSync(file, 'utf8'));
  assert.deepStrictEqual(st.outbox.map((e) => e.view), [X]);
  run(dir, ['--file']);
  const keys = submits(dir).map((a) => a.idempotency.key).filter((k) => k.includes('codex'));
  assert.strictEqual(keys.length, 2);
  assert.strictEqual(keys[0], keys[1]);
});

it('two Projects taking ceo.task file nothing; a board that cannot start loses nothing', (dir) => {
  const file = seed(dir, [V]);
  const two = run(dir, ['--file'], 'two-ceos');
  assert.strictEqual(two.status, 1, two.stdout);
  assert.match(two.stdout, /board: 2 Projects take ceo.task; filed nothing/);
  assert.strictEqual(submits(dir).length, 0);
  const gone = run(dir, ['--file'], 'ok', path.join(dir, 'no-such-mcp'));
  assert.strictEqual(gone.status, 1, gone.stdout);
  assert.match(gone.stdout, /board: fabric-mcp did not start/);
  assert.strictEqual(JSON.parse(fs.readFileSync(file, 'utf8')).outbox.length, 1);
});

it('an unreadable state exits 2 and is left as it is; a bad flag exits 2; no state reads empty', (dir) => {
  const file = path.join(dir, '.local', 'state', 'rules', 'incidents.json');
  assert.strictEqual(run(dir, []).status, 0);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, '{ broken');
  const r = run(dir, ['--file']);
  assert.strictEqual(r.status, 2, r.stdout);
  assert.strictEqual(fs.readFileSync(file, 'utf8'), '{ broken');
  assert.strictEqual(run(dir, ['--nope']).status, 2);
});

fs.rmSync(tmp, { recursive: true, force: true });
if (failures.length) {
  console.error(`FAIL: rules board, ${failures.length} of ${checks}`);
  for (const f of failures) console.error(`  ${f}`);
  process.exit(1);
}
console.log(`OK (${checks} checks)`);
