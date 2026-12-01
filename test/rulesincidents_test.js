#!/usr/bin/env node
'use strict';
require('./tmproot.js').isolate(); // B-350: no inherited host config root reaches this suite or its children
// Fixtures for lib/rulesincidents.js (B-383, M2-02, spec C2): an incident is one view and
// one reason, opened at its first `failed` with one `ceo.task` in the outbox, never a
// second while it is open, closed at the view's next `ok` or its removal from the
// inventory. Pure: states and runs are data.

const assert = require('assert');
const N = require('../lib/rulesincidents.js');

let checks = 0;
const failures = [];
function it(name, fn) {
  checks += 1;
  try { fn(); } catch (e) { failures.push(`${name}: ${e.message}`); }
}

const V = 'macbook:sshlg:global-file:claude';
const W = 'macbook:sshlg:global-file:codex';
const T1 = '2026-11-30T22:00:00.000Z';
const T2 = '2026-11-30T23:00:00.000Z';
const T3 = '2026-12-01T00:00:00.000Z';
const failed = (id, ...reasons) => ({ id, result: 'failed', reasons });
const ok = (id) => ({ id, result: 'ok', reasons: [] });

it('the first failure of a view and reason opens one incident and one ceo.task', () => {
  const r = N.step(N.empty(), { views: [failed(V, 'conflict'), ok(W)] }, T1, 'gen1');
  assert.strictEqual(r.opened.length, 1);
  assert.strictEqual(r.state.open.length, 1);
  assert.strictEqual(r.state.outbox.length, 1);
  const e = r.state.outbox[0];
  assert.strictEqual(e.capability, 'ceo.task');
  assert.strictEqual(e.eventId, `rules-render-${V}-conflict-${T1}`);
  assert.strictEqual(e.view, V);
  assert.match(e.text, /conflict/);
  assert.match(e.text, /gen1/);
});

it('the same view and reason failing again while open adds nothing', () => {
  let s = N.step(N.empty(), { views: [failed(V, 'conflict')] }, T1).state;
  const r = N.step(s, { views: [failed(V, 'conflict')] }, T2);
  assert.strictEqual(r.opened.length, 0);
  assert.strictEqual(r.state.open.length, 1);
  assert.strictEqual(r.state.outbox.length, 1);
  s = r.state;
  assert.strictEqual(s.open[0].openedAt, T1, 'the incident keeps its first opening time');
});

it('two reasons on one view are two incidents; another reason does not close the first', () => {
  let r = N.step(N.empty(), { views: [failed(V, 'overflow', 'conflict')] }, T1);
  assert.strictEqual(r.opened.length, 2);
  r = N.step(r.state, { views: [failed(V, 'write-error')] }, T2);
  assert.strictEqual(r.opened.length, 1);
  assert.strictEqual(r.closed.length, 0);
  assert.strictEqual(r.state.open.length, 3);
});

it('the view\'s next ok closes every incident of that view, and only that view', () => {
  let s = N.step(N.empty(), { views: [failed(V, 'overflow', 'conflict'), failed(W, 'conflict')] }, T1).state;
  const r = N.step(s, { views: [ok(V), failed(W, 'conflict')] }, T2);
  assert.strictEqual(r.closed.length, 2);
  assert.ok(r.closed.every((c) => c.view === V && c.closedBy === 'ok' && c.closedAt === T2));
  assert.deepStrictEqual(r.state.open.map((i) => i.view), [W]);
  s = r.state;
  const again = N.step(s, { views: [failed(V, 'conflict')] }, T3);
  assert.strictEqual(again.opened.length, 1, 'a failure after a close opens a new incident');
  assert.strictEqual(again.opened[0].eventId, `rules-render-${V}-conflict-${T3}`);
});

it('a view that leaves the inventory closes as removed-from-inventory; silence keeps it open', () => {
  const s = N.step(N.empty(), { views: [failed(V, 'source-unreachable')] }, T1).state;
  const quiet = N.step(s, { views: [], orphanViews: [] }, T2);
  assert.strictEqual(quiet.closed.length, 0, 'a view absent from both lists must stay open');
  const gone = N.step(s, { views: [], orphanViews: [{ id: V, reason: 'removed-from-inventory' }] }, T2);
  assert.strictEqual(gone.closed.length, 1);
  assert.strictEqual(gone.closed[0].closedBy, 'removed-from-inventory');
  assert.strictEqual(gone.state.open.length, 0);
});

it('not-checked views and unknown reasons neither open nor close', () => {
  const s = N.step(N.empty(), { views: [failed(V, 'conflict')] }, T1).state;
  const r = N.step(s, { views: [{ id: V, result: 'not-checked', reasons: [] }, failed(W, 'hand-edited')] }, T2);
  assert.strictEqual(r.opened.length, 0);
  assert.strictEqual(r.closed.length, 0);
});

it('the outbox carries no detail text; delivery removes the entry and keeps the receipt', () => {
  const r = N.step(N.empty(), { views: [{ ...failed(V, 'write-error'), details: ['/Users/someone/.claude/CLAUDE.md: EACCES'] }] }, T1);
  assert.ok(!JSON.stringify(r.state.outbox).includes('/Users/'), 'a local path reached the outbox');
  const id = r.state.outbox[0].eventId;
  const d = N.delivered(r.state, id, { id: 'm1', thread: 't1' });
  assert.strictEqual(d.outbox.length, 0);
  assert.deepStrictEqual(d.open[0].filed, { id: 'm1', thread: 't1' });
});

it('event ids keep the board\'s key alphabet and length, and long ones stay distinct', () => {
  assert.strictEqual(N.eventId('a b/c', 'conflict', T1), `rules-render-a_b_c-conflict-${T1}`);
  const long1 = N.eventId(`${'x'.repeat(150)}1`, 'conflict', T1);
  const long2 = N.eventId(`${'x'.repeat(150)}2`, 'conflict', T1);
  for (const k of [long1, long2]) assert.match(k, /^[A-Za-z0-9._:-]{8,128}$/);
  assert.notStrictEqual(long1, long2);
});

it('parse: absent is empty, a foreign or broken state is refused, never guessed', () => {
  assert.deepStrictEqual(N.parse(null).state, N.empty());
  assert.ok(N.parse({ unreadable: true }).error);
  assert.ok(N.parse({ schema: 'other/1', open: [], closed: [], outbox: [] }).error);
  assert.ok(N.parse({ schema: N.SCHEMA, open: {}, closed: [], outbox: [] }).error);
  assert.ok(N.parse({ schema: N.SCHEMA, open: [], closed: [], outbox: [] }).state);
});

it('the closed list keeps the last 50; the step never mutates its input', () => {
  let s = N.empty();
  for (let i = 0; i < 60; i += 1) {
    s = N.step(s, { views: [failed(`v${i}`, 'conflict')] }, T1).state;
    s = N.step(s, { views: [ok(`v${i}`)] }, T2).state;
  }
  assert.strictEqual(s.closed.length, 50);
  const frozen = JSON.stringify(s);
  N.step(s, { views: [failed(V, 'conflict'), ok('v59')] }, T3);
  assert.strictEqual(JSON.stringify(s), frozen);
});

if (failures.length) {
  console.error(`FAIL: rules incidents, ${failures.length} of ${checks}`);
  for (const f of failures) console.error(`  ${f}`);
  process.exit(1);
}
console.log(`OK (${checks} checks)`);
