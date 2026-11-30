'use strict';
/**
 * Incidents of the rule views' render (B-383, M2-02, spec C2 "Write protocol", last
 * paragraph). Pure: no file, clock or network here; `rules render` passes the state it
 * read and the run's outcome, and stores what this answers through `lib/rulesstate.js`.
 *
 * An incident is one view and one reason. It opens at the first `failed` of that pair
 * (reasons `overflow`, `conflict`, `undeliverable`, `source-unreachable`, `write-error`,
 * `superseded-run`) and closes at the view's next `ok`, or when the view leaves the
 * inventory (`removed-from-inventory`, the inventory's own orphan reason). Opening puts
 * one `ceo.task` into the outbox under the event id
 * `rules-render-<view>-<reason>-<opened at>`; the same pair failing again while the
 * incident is open adds nothing, so one failure is one task however many runs repeat it.
 *
 * Builder decisions:
 * - A view absent from both the views and the orphans keeps its incidents open: a source
 *   the inventory could not read drops targets without the view having left (intake
 *   decision 7), and closing on silence would hide a failure.
 * - A view the check did not judge (`not-checked`, another kind's renderer) neither opens
 *   nor closes anything.
 * - The outbox entry carries the view id, the reason and the snapshot, never a detail
 *   string: details can hold local paths, and the board's journal is permanent.
 * - Delivery is not here. An entry leaves the outbox only through `delivered()`, with the
 *   board's receipt, so a board that cannot be reached loses nothing.
 */

const crypto = require('crypto');

const SCHEMA = 'rules-incidents/1';
const REASONS = ['overflow', 'conflict', 'undeliverable', 'source-unreachable', 'write-error', 'superseded-run'];
const CLOSED_KEPT = 50;
const KEY_MAX = 128;

function empty() { return { schema: SCHEMA, open: [], closed: [], outbox: [] }; }

/** A state read from disk, or a reason it cannot be used. Never throws. */
function parse(raw) {
  if (raw === null || raw === undefined) return { state: empty() };
  if (!raw || typeof raw !== 'object' || raw.unreadable) return { error: 'unreadable' };
  if (raw.schema !== SCHEMA) return { error: `schema ${JSON.stringify(raw.schema)} is not ${SCHEMA}` };
  for (const k of ['open', 'closed', 'outbox']) if (!Array.isArray(raw[k])) return { error: `${k} is not a list` };
  return { state: { schema: SCHEMA, open: raw.open.slice(), closed: raw.closed.slice(), outbox: raw.outbox.slice() } };
}

/**
 * The board's idempotency key for an incident: the spec's event id, characters outside
 * `[A-Za-z0-9._:-]` replaced; one longer than 128 keeps its head and a hash of the whole,
 * so two long ids never share a key.
 */
function eventId(view, reason, openedAt) {
  const full = `rules-render-${view}-${reason}-${openedAt}`.replace(/[^A-Za-z0-9._:-]/g, '_');
  if (full.length <= KEY_MAX) return full;
  const hash = crypto.createHash('sha256').update(full).digest('hex').slice(0, 16);
  return `${full.slice(0, KEY_MAX - hash.length - 1)}-${hash}`;
}

function taskText(inc, snapshot) {
  return [
    `The rule view \`${inc.view}\` failed its render: \`${inc.reason}\`.`,
    '',
    `- opened: ${inc.openedAt}`,
    `- snapshot: ${snapshot || 'none'}`,
    '- the view keeps its last render; the other views proceed',
    '- read it with `npx sshlg-skills rules render --check` and the inventory flags of that machine',
    '- the incident closes at the view\'s next `ok` render, or when it leaves the inventory',
  ].join('\n');
}

/**
 * One run's step. `run` is the render's outcome: `views` ({id, result, reasons}) and
 * `orphanViews` ({id, reason}); `at` an ISO time; `snapshot` the generation id or null.
 * Answers {state, opened, closed}: the new state and what this run changed.
 */
function step(state, run, at, snapshot = null) {
  const next = { schema: SCHEMA, open: state.open.slice(), closed: state.closed.slice(), outbox: state.outbox.slice() };
  const opened = [];
  const closed = [];
  const isOpen = (view, reason) => next.open.some((i) => i.view === view && i.reason === reason);
  const close = (inc, why) => {
    next.open = next.open.filter((i) => i !== inc);
    const done = { ...inc, closedAt: at, closedBy: why };
    next.closed.push(done);
    closed.push(done);
  };
  const views = (run && run.views) || [];
  for (const v of views) {
    if (v.result === 'failed') {
      for (const reason of v.reasons || []) {
        if (!REASONS.includes(reason) || isOpen(v.id, reason)) continue;
        const inc = { view: v.id, reason, openedAt: at, eventId: eventId(v.id, reason, at) };
        next.open.push(inc);
        next.outbox.push({ eventId: inc.eventId, capability: 'ceo.task', view: v.id, reason, openedAt: at,
          title: `Rule view ${v.id}: render failed (${reason})`, text: taskText(inc, snapshot) });
        opened.push(inc);
      }
      // An open incident of another reason stays open: the spec closes it only at the
      // view's next `ok` (or its removal), never at a different failure.
    } else if (v.result === 'ok') {
      for (const inc of next.open.filter((i) => i.view === v.id)) close(inc, 'ok');
    }
  }
  for (const o of (run && run.orphanViews) || []) {
    if (o.reason !== 'removed-from-inventory') continue;
    for (const inc of next.open.filter((i) => i.view === o.id)) close(inc, 'removed-from-inventory');
  }
  if (next.closed.length > CLOSED_KEPT) next.closed = next.closed.slice(-CLOSED_KEPT);
  return { state: next, opened, closed };
}

/** The outbox without the entry the board took; the receipt is kept on the open incident. */
function delivered(state, id, receipt) {
  return {
    ...state,
    outbox: state.outbox.filter((e) => e.eventId !== id),
    open: state.open.map((i) => (i.eventId === id ? { ...i, filed: receipt } : i)),
  };
}

module.exports = { SCHEMA, REASONS, empty, parse, eventId, step, delivered };
