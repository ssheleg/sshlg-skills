'use strict';
/**
 * Effective selection of rule/1 records for one session combination, and the route
 * each selected record takes (B-383, M2-02, spec C2 "Effective selection" and its
 * delivery table; narrowing as C4 defines it).
 *
 * Pure: the input is a `rules-export/1` answer (lib/rules-export.js) and a combination
 * {side, runtime, machine, space, project, role, spaceKind}; nothing here reads a file.
 *
 * Selection: `active` records of the combination's side whose scope dimensions all
 * match. An empty list means every value within the side; a non-empty list must hold
 * the combination's value, so a `projects`-scoped record never applies to a session
 * with no project (the same for roles and the other dimensions). Then, per topic, a
 * record is dropped when another selected record validly narrows it (C4: same topic,
 * N.narrows is B, N's scope a subset of B's in every dimension and smaller in one).
 * A `narrows` claim that fails that test drops nothing and is named in `notes`, so
 * `rules lint` (B-384, M2-03) can refuse it.
 *
 * Delivery (C2 table): `owner` spaces are the owner's (MacBook, Studio `sshlg`);
 * `org` spaces are an organisation's, with no Fabric pack. Codex in an organisation
 * space takes a `projects` rule through its UserPromptSubmit hook keyed on the
 * payload's cwd (intake decision, docs/evidence/specs/2026-11-28-m2-rules-intake.md,
 * builder condition 7); any runtime other than Claude and Codex reads `undeliverable`
 * there until a fixture proves its route.
 */

const SCOPE_DIMS = [
  ['runtimes', 'runtime'],
  ['machines', 'machine'],
  ['spaces', 'space'],
  ['roles', 'role'],
  ['projects', 'project'],
];
const SPACE_KINDS = ['owner', 'org'];
const SIDE_RE = /^(personal|org:[a-z0-9][a-z0-9-]*)$/;

function list(scope, key) {
  const v = scope && scope[key];
  return Array.isArray(v) ? v : [];
}

/** Why a combination is malformed, or [] when it is usable. */
function combinationErrors(c) {
  const errs = [];
  if (!c || typeof c !== 'object') return ['the combination must be an object'];
  if (typeof c.side !== 'string' || !SIDE_RE.test(c.side)) errs.push('side must be personal or org:<id>');
  for (const k of ['runtime', 'machine', 'space']) {
    if (typeof c[k] !== 'string' || !c[k]) errs.push(`${k} is required`);
  }
  for (const k of ['project', 'role']) {
    if (c[k] !== undefined && c[k] !== null && (typeof c[k] !== 'string' || !c[k])) errs.push(`${k} must be a name or absent`);
  }
  if (!SPACE_KINDS.includes(c.spaceKind)) errs.push(`spaceKind must be one of ${SPACE_KINDS.join(', ')}`);
  return errs;
}

/** The first scope dimension that excludes this combination, or null when all match. */
function mismatch(rule, c) {
  const sides = list(rule.scope, 'sides');
  if (!sides.includes(c.side)) return 'sides';
  for (const [key, field] of SCOPE_DIMS) {
    const v = list(rule.scope, key);
    if (v.length && !(c[field] && v.includes(c[field]))) return key;
  }
  return null;
}

/** Is `n` a subset of `b` in one dimension, where an empty list means every value? */
function subsetDim(n, b) {
  if (!b.length) return true;
  if (!n.length) return false;
  return n.every((x) => b.includes(x));
}

function smallerDim(n, b) {
  if (!subsetDim(n, b)) return false;
  if (!b.length) return n.length > 0;
  return n.length < b.length;
}

/** C4: N narrows B when the topics match, N.narrows is B, and N's scope is strictly inside B's. */
function narrowsValid(n, b) {
  if (n.narrows !== b.id || n.topic !== b.topic) return false;
  const keys = ['sides', ...SCOPE_DIMS.map(([k]) => k)];
  let smaller = false;
  for (const k of keys) {
    const nv = list(n.scope, k);
    const bv = list(b.scope, k);
    if (!subsetDim(nv, bv)) return false;
    if (smallerDim(nv, bv)) smaller = true;
  }
  return smaller;
}

/** The C2 delivery route of one selected record in this combination. */
function route(rule, c) {
  if (rule.load === 'topic') return { route: 'topic-hook' };
  const roles = list(rule.scope, 'roles').length > 0;
  const projects = list(rule.scope, 'projects').length > 0;
  if (!roles && !projects) return { route: 'global-file' };
  if (c.spaceKind === 'owner') return { route: 'pinned-section' };
  if (roles && projects) {
    return { route: 'undeliverable', reason: 'an organisation space cannot scope a record by both role and project in one file' };
  }
  if (roles) return { route: 'role-etalon' };
  if (c.runtime === 'claude') return { route: 'path-scoped-file', file: `~/.claude/rules/${c.project}.md` };
  if (c.runtime === 'codex') return { route: 'codex-prompt-hook' };
  return { route: 'undeliverable', reason: `no proven path-scoped route for runtime ${c.runtime}` };
}

function byId(a, b) {
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}

/**
 * Selects from one `rules-export/1` answer. Answers `rules-select/1`:
 * {selected: [{id, topic, class, binding, load, route, ...}], excluded: [{id, reason}],
 *  narrowed: [{id, by}], undeliverable: [id], notes: [...], error?}.
 */
function select(exported, combination) {
  const out = {
    schema: 'rules-select/1',
    combination: combination || null,
    home: exported ? exported.home : null,
    selected: [],
    excluded: [],
    narrowed: [],
    undeliverable: [],
    notes: [],
  };
  const errs = combinationErrors(combination);
  if (errs.length) { out.error = `combination: ${errs.join('; ')}`; return out; }
  if (!exported || exported.fatal) { out.error = `home: ${exported ? exported.fatal : 'no export given'}`; return out; }
  if (exported.side !== combination.side) {
    out.error = `home ${exported.home} is on side ${exported.side}; a ${combination.side} combination never reads it (C1 crossing)`;
    return out;
  }
  if (exported.refused && exported.refused.length) {
    out.notes.push(`${exported.refused.length} record(s) refused by the export are not selectable`);
  }
  const candidates = [];
  for (const rule of [...(exported.rules || [])].sort(byId)) {
    if (rule.state !== 'active') { out.excluded.push({ id: rule.id, reason: `state ${rule.state}` }); continue; }
    const miss = mismatch(rule, combination);
    if (miss) { out.excluded.push({ id: rule.id, reason: `scope.${miss}` }); continue; }
    candidates.push(rule);
  }
  const ids = new Map(candidates.map((r) => [r.id, r]));
  const dropped = new Map();
  for (const n of candidates) {
    if (!n.narrows) continue;
    const b = ids.get(n.narrows);
    if (!b) continue;
    if (narrowsValid(n, b)) {
      if (!dropped.has(b.id)) dropped.set(b.id, n.id);
    } else {
      out.notes.push(`${n.id} claims to narrow ${b.id} but is not a strict subset on the same topic; both stay`);
    }
  }
  for (const rule of candidates) {
    if (dropped.has(rule.id)) { out.narrowed.push({ id: rule.id, by: dropped.get(rule.id) }); continue; }
    const r = route(rule, combination);
    out.selected.push({
      id: rule.id,
      topic: rule.topic,
      class: rule.class,
      binding: rule.binding === true,
      load: rule.load,
      ...r,
    });
    if (r.route === 'undeliverable') out.undeliverable.push(rule.id);
  }
  return out;
}

/** Exit: 0 selected and every record deliverable, 1 any record undeliverable, 2 usage or an unreadable home. */
function exitOf(res) {
  if (res.error) return 2;
  return res.undeliverable.length ? 1 : 0;
}

module.exports = { select, route, narrowsValid, mismatch, combinationErrors, exitOf, SPACE_KINDS };
