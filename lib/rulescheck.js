'use strict';
/**
 * The C2 candidate check (`rules render --check`) for one machine and space (B-383, M2-02;
 * fabric-workspace spec `m02-rules.md` C2 "Candidate check", C4 "Conflicts").
 *
 * Pure: the input is a snapshot (every home's commit taken together), the homes' exports
 * (`rules-export/1`), the inventory (`rules-inventory/1`) and each viewed file's live state
 * as the C2 reader reports it (lib/ruleswrite.js `read()`); nothing here reads or writes a
 * file. The answer (`rules-check/1`) names, per view, `ok`, `failed` with the spec's reason,
 * or `not-checked` with why, and the check receipt the caller writes only when no view or
 * combination of the snapshot failed.
 *
 * Per view and for every combination it serves:
 * - overflow: the rendered view over 200 lines, or its bytes divided by 3.5 over 6,000;
 * - conflict: two selected records of the side (across its homes) on one topic whose
 *   `values` share a key with different values (narrowed records are already dropped by
 *   selection, so neither narrows the other);
 * - undeliverable: a selected record with no route in that combination;
 * - source-unreachable: a home with no commit or with uncommitted changes (the snapshot
 *   would not name what was checked), or a home whose export refused a record (a record on
 *   another side, a malformed one): the view would drop a rule silently. Builder decision,
 *   recorded in the backlog row: the spec's reason list has no "refused record", and a
 *   source the check cannot read whole is the nearest reason.
 * A failed view keeps its last render; the other views proceed and the run is `partial`.
 *
 * Hand edits: a viewed file whose generation ids differ from its sidecar's (`incoherent`)
 * or whose bytes differ from the sidecar's hash (`edited`) is named `hand-edited`.
 *
 * Scope of this unit: `global-file` views. Any other kind is rendered by the renderer its
 * views.json entry names, not by this hub, so it is `not-checked` here; the composed budget of the
 * owner's sessions (personal view plus the PassionCode pinned section) is M2-04 (B-385)
 * and the cross-side check M2-03 (B-384).
 *
 * Exit: 0 every view ok and none hand-edited, 1 a view hand-edited or incoherent and none
 * failed, 3 any view failed, 2 usage or an inventory that could not be built.
 */

const S = require('./rulesselect.js');
const W = require('./ruleswrite.js');

const LIMITS = { lines: 200, tokens: 6000, bytesPerToken: 3.5 };

function byId(a, b) { return a.id < b.id ? -1 : a.id > b.id ? 1 : 0; }

/** The view's body (without its first line, which the write protocol adds): one line per record. */
function viewBody(records) {
  return [...records].sort(byId).map((r) => `- ${r.text} (rule ${r.id})`).join('\n') + (records.length ? '\n' : '');
}

/** The overflow test on a full view text (header included). Answers null or a detail. */
function overflow(text) {
  const lines = text.split('\n').length - (text.endsWith('\n') ? 1 : 0);
  const tokens = Buffer.byteLength(text, 'utf8') / LIMITS.bytesPerToken;
  if (lines > LIMITS.lines) return `${lines} lines, at most ${LIMITS.lines}`;
  if (tokens > LIMITS.tokens) return `${Math.ceil(tokens)} tokens (bytes / ${LIMITS.bytesPerToken}), at most ${LIMITS.tokens}`;
  return null;
}

function same(a, b) { return JSON.stringify(a) === JSON.stringify(b); }

/** Conflicting pairs among one combination's selected records (C4). */
function conflicts(records) {
  const out = [];
  const sorted = [...records].sort(byId);
  for (let i = 0; i < sorted.length; i += 1) {
    for (let j = i + 1; j < sorted.length; j += 1) {
      const a = sorted[i];
      const b = sorted[j];
      if (a.topic !== b.topic) continue;
      const keys = Object.keys(a.values || {}).filter((k) => Object.prototype.hasOwnProperty.call(b.values || {}, k));
      const differ = keys.filter((k) => !same(a.values[k], b.values[k])).sort();
      if (differ.length) out.push({ ids: [a.id, b.id], topic: a.topic, keys: differ });
    }
  }
  return out;
}

/**
 * input: {homeCommits: {home: commit|null}, dirty: [home], homes: [rules-export/1],
 *         inventory: rules-inventory/1, live: {viewId: {state, edited}}}
 */
function check(input) {
  const src = input || {};
  const out = { schema: 'rules-check/1', snapshot: null, homeCommits: src.homeCommits || {}, result: 'ok', views: [], receipt: null, notes: [] };
  const inv = src.inventory;
  if (!inv || inv.error) { out.error = `inventory: ${inv ? inv.error : 'not given'}`; return out; }
  const side = inv.space && inv.space.side;
  const homes = (src.homes || []).filter((h) => h && !h.fatal && h.side === side);

  // Sources the check cannot read whole fail every view of the run (source-unreachable).
  const unreachable = [];
  for (const h of src.homes || []) {
    if (!h) continue;
    if (h.fatal) unreachable.push(`home ${h.dir}: ${h.fatal}`);
    else if (h.side !== side) continue; // another side's home is never read (C1 crossing); the inventory names it
    else if (h.refused && h.refused.length) unreachable.push(`home ${h.home}: ${h.refused.length} record(s) refused (${h.refused.map((r) => `${r.file}: ${r.reasons.join('; ')}`).join(' | ')})`);
  }
  for (const h of homes) {
    const commit = out.homeCommits[h.home];
    if (!commit) unreachable.push(`home ${h.home}: no commit (not a Git checkout)`);
  }
  for (const d of src.dirty || []) unreachable.push(`home ${d}: uncommitted changes; the snapshot would not name what was checked`);
  if (!homes.length) unreachable.push(`no readable home on side ${side}`);

  const snapshotCommits = {};
  for (const h of homes) if (out.homeCommits[h.home]) snapshotCommits[h.home] = out.homeCommits[h.home];
  if (Object.keys(snapshotCommits).length) out.snapshot = W.generationOf(snapshotCommits);

  const rulesById = new Map();
  for (const h of homes) for (const r of h.rules || []) rulesById.set(r.id, r);

  for (const t of [...(inv.targets || [])].sort(byId)) {
    if (t.state !== 'viewed') continue;
    const view = { id: t.id, kind: t.kind, path: t.path || null, repo: t.repo || null, result: 'ok', reasons: [], details: [], combinations: 0, ruleIds: [] };
    out.views.push(view);
    if (t.kind !== 'global-file') {
      Object.assign(view, { result: 'not-checked', details: [`rendered by its own renderer (${t.renderer || 'unnamed'}), not by this hub`] });
      continue;
    }
    const fail = (reason, detail) => {
      view.result = 'failed';
      if (!view.reasons.includes(reason)) view.reasons.push(reason);
      view.details.push(detail);
    };
    for (const u of unreachable) fail('source-unreachable', u);
    const inView = new Map();
    for (const c of (inv.combinations || []).filter((x) => x.runtime === t.runtime)) {
      view.combinations += 1;
      const selected = [];
      for (const h of homes) {
        const s = S.select(h, c);
        if (s.error) { fail('source-unreachable', `${h.home}: ${s.error}`); continue; }
        for (const r of s.selected) {
          selected.push(rulesById.get(r.id));
          if (r.route === 'global-file') inView.set(r.id, rulesById.get(r.id));
        }
        for (const id of s.undeliverable) {
          const r = s.selected.find((x) => x.id === id);
          fail('undeliverable', `${id} in ${label(c)}: ${r && r.reason ? r.reason : 'no route'}`);
        }
      }
      for (const k of conflicts(selected)) fail('conflict', `${k.ids.join(' and ')} on topic ${k.topic} differ in ${k.keys.join(', ')} for ${label(c)}`);
    }
    view.ruleIds = [...inView.keys()].sort();
    const header = out.snapshot ? W.headerLine(snapshotCommits, out.snapshot) : '<!-- rules: generated, do not edit -->';
    const text = `${header}\n${viewBody([...inView.values()])}`;
    view.lines = text.split('\n').length - 1;
    view.bytes = Buffer.byteLength(text, 'utf8');
    const over = overflow(text);
    if (over) fail('overflow', over);
    view.details = [...new Set(view.details)];
    const live = (src.live || {})[t.id];
    if (live && (live.state === 'incoherent' || (live.state === 'coherent' && live.edited))) {
      view.handEdited = live.state === 'incoherent' ? 'incoherent' : 'edited';
    }
    if (live) view.live = live.state;
  }
  const failed = out.views.filter((v) => v.result === 'failed').length;
  if (failed) out.result = 'partial';
  if (!failed && out.snapshot && out.views.some((v) => v.result === 'ok')) out.receipt = { schema: 'rules-checked/1', snapshot: out.snapshot, homeCommits: snapshotCommits };
  if (!out.views.length) out.notes.push('no viewed target: nothing to check (see `rules inventory`)');
  return out;
}

function label(c) {
  return `${c.runtime}/${c.machine}/${c.space}${c.project ? `/project ${c.project}` : ''}${c.role ? `/role ${c.role}` : ''}`;
}

function exitOf(res) {
  if (res.error) return 2;
  if (res.views.some((v) => v.result === 'failed')) return 3;
  if (res.views.some((v) => v.handEdited)) return 1;
  return 0;
}

module.exports = { check, conflicts, overflow, viewBody, exitOf, LIMITS };
