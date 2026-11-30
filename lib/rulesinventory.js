'use strict';
/**
 * The C2 inventory of rule views for one machine and space: the targets the render
 * serves, each with its side, matched against `views.json`, and the session
 * combinations those views must serve (B-383, M2-02, spec C2 "Inventory and authority,
 * by side"; intake decision 7, docs/evidence/specs/2026-11-28-m2-rules-intake.md).
 *
 * Pure: every source arrives as data (null when the caller could not read it); nothing
 * here reads a file. A source that is null leaves its targets `omitted` and is named in
 * `sources` with its reason, never guessed (intake decision 7).
 *
 * Sources and the targets they give:
 * - runtimes installed on the machine (the block writer's host detection): one
 *   `global-file` target per runtime, on the space's side.
 * - `template-repo/1` (the agents database's `docs/template-repos.json`): one `etalon`
 *   target per live repository, side `org:<org>`. Read only on the space whose side is
 *   that organisation's; elsewhere the etalons are another side's and are not listed.
 * - Studio spaces (`harness_parity.spaces`) and the copy registry: their shapes are not
 *   agreed yet (intake, "Needed from other projects"), so they always read `omitted`.
 * - Fabric projects of the machine with their sides, and the roles named in the side's
 *   records: they shape the combinations, not the targets.
 *
 * `views.json` (`rules-views/1`) holds `{id, kind, side, machine, space, path|repo,
 * renderer}` per view. A target with no view entry is `omitted` (`no-view`); a view
 * whose target is not in the inventory is named in `orphanViews` (the render records it
 * as `removed-from-inventory`); a view whose side differs from its target's is refused
 * as a crossing.
 */

const SIDE_RE = /^(personal|org:[a-z0-9][a-z0-9-]*)$/;
const GLOBAL_FILES = {
  claude: '~/.claude/CLAUDE.md',
  codex: '~/.codex/AGENTS.md',
  gemini: '~/.gemini/GEMINI.md',
  pi: '~/.pi/agent/AGENTS.md',
};
const RUNTIMES = Object.keys(GLOBAL_FILES);
const VIEW_KINDS = ['global-file', 'etalon', 'space-file', 'path-scoped-file', 'copy'];
const VIEW_KEYS = ['id', 'kind', 'side', 'machine', 'space', 'path', 'repo', 'renderer'];

function isMap(v) { return v !== null && typeof v === 'object' && !Array.isArray(v); }
function byId(a, b) { return a.id < b.id ? -1 : a.id > b.id ? 1 : 0; }

/** Why the space description is unusable, or []. */
function spaceErrors(s) {
  if (!isMap(s)) return ['the space must be an object {machine, space, side, spaceKind}'];
  const errs = [];
  for (const k of ['machine', 'space']) if (typeof s[k] !== 'string' || !s[k]) errs.push(`${k} is required`);
  if (typeof s.side !== 'string' || !SIDE_RE.test(s.side)) errs.push('side must be personal or org:<id>');
  if (!['owner', 'org'].includes(s.spaceKind)) errs.push('spaceKind must be owner or org');
  return errs;
}

/** Checks one `views.json` entry. Answers a list of reasons. */
function viewErrors(v) {
  if (!isMap(v)) return ['a view is an object'];
  const errs = [];
  for (const k of Object.keys(v)) if (!VIEW_KEYS.includes(k)) errs.push(`unknown key "${k}"`);
  for (const k of ['id', 'machine', 'renderer']) if (typeof v[k] !== 'string' || !v[k]) errs.push(`${k} is required`);
  if (!VIEW_KINDS.includes(v.kind)) errs.push(`kind must be one of ${VIEW_KINDS.join(', ')}`);
  if (typeof v.side !== 'string' || !SIDE_RE.test(v.side)) errs.push('side must be personal or org:<id>');
  if (v.space !== undefined && v.space !== null && (typeof v.space !== 'string' || !v.space)) errs.push('space must be a name or null');
  const hasPath = typeof v.path === 'string' && v.path.length > 0;
  const hasRepo = typeof v.repo === 'string' && v.repo.length > 0;
  if (hasPath === hasRepo) errs.push('exactly one of path or repo is required');
  return errs;
}

function globalTargets(space, runtimes) {
  return runtimes.map((r) => ({
    id: `${space.machine}:${space.space}:global-file:${r}`,
    kind: 'global-file', side: space.side, machine: space.machine, space: space.space,
    runtime: r, path: GLOBAL_FILES[r], source: 'runtimes',
  }));
}

function etalonTargets(space, templates) {
  const out = [];
  for (const repo of templates.repos) {
    if (repo.status !== 'live') continue;
    const side = `org:${repo.org}`;
    if (side !== space.side) continue;
    out.push({
      id: `etalon:${repo.org}/template-${repo.template}`,
      kind: 'etalon', side, machine: space.machine, space: space.space,
      repo: `${repo.org}/template-${repo.template}`, version: repo.version, source: 'template-repos',
    });
  }
  return out;
}

/** The roles named in the space side's records, sorted. */
function rolesOf(homes, side) {
  const roles = new Set();
  for (const h of homes) {
    if (!h || h.side !== side) continue;
    for (const r of h.rules || []) for (const role of (r.scope && r.scope.roles) || []) roles.add(role);
  }
  return [...roles].sort();
}

/**
 * The session combinations a space's views serve: every installed runtime, with no
 * project or with each Fabric project of the space's side, with no role or each role
 * the side's records name (spec C2, "Combinations are enumerated from ...").
 */
function combinations(space, runtimes, projects, roles) {
  const out = [];
  const projs = [null, ...(projects || []).filter((p) => p.side === space.side).map((p) => p.name).sort()];
  for (const runtime of runtimes) {
    for (const project of projs) {
      for (const role of [null, ...roles]) {
        out.push({ side: space.side, runtime, machine: space.machine, space: space.space, project, role, spaceKind: space.spaceKind });
      }
    }
  }
  return out;
}

/**
 * Builds `rules-inventory/1` from
 * {space: {machine, space, side, spaceKind}, homes: [rules-export/1], runtimes: [name] | null,
 *  templates: template-repo/1 | null, projects: [{name, side, checkout}] | null,
 *  views: rules-views/1 | null}.
 */
function inventory(input) {
  const src = input || {};
  const out = {
    schema: 'rules-inventory/1', space: src.space || null,
    sources: [], targets: [], orphanViews: [], refusedViews: [], combinations: [], notes: [],
  };
  const errs = spaceErrors(src.space);
  if (errs.length) { out.error = `space: ${errs.join('; ')}`; return out; }
  const space = src.space;
  const homes = (src.homes || []).filter(Boolean);
  for (const h of homes) {
    if (h.fatal) out.notes.push(`home ${h.dir}: ${h.fatal}`);
    else if (h.side !== space.side) out.notes.push(`home ${h.home} is on side ${h.side}; this ${space.side} space never reads it (C1 crossing)`);
  }
  const ownHomes = homes.filter((h) => !h.fatal && h.side === space.side);

  let runtimes = [];
  if (Array.isArray(src.runtimes)) {
    const unknown = src.runtimes.filter((r) => !RUNTIMES.includes(r));
    if (unknown.length) { out.error = `runtimes: unknown ${unknown.join(', ')} (known: ${RUNTIMES.join(', ')})`; return out; }
    runtimes = [...new Set(src.runtimes)].sort();
    out.sources.push({ name: 'runtimes', state: 'read', count: runtimes.length });
    out.targets.push(...globalTargets(space, runtimes));
  } else {
    out.sources.push({ name: 'runtimes', state: 'omitted', reason: 'source-unreachable: no host detection given' });
  }

  if (isMap(src.templates) && src.templates.format === 'template-repo/1' && Array.isArray(src.templates.repos)) {
    const t = etalonTargets(space, src.templates);
    out.sources.push({ name: 'template-repos', state: 'read', count: t.length });
    out.targets.push(...t);
  } else if (src.templates) {
    out.sources.push({ name: 'template-repos', state: 'omitted', reason: 'source-unreadable: not a template-repo/1 document' });
  } else {
    out.sources.push({ name: 'template-repos', state: 'omitted', reason: 'source-unreachable: docs/template-repos.json not given' });
  }

  out.sources.push({ name: 'studio-spaces', state: 'omitted', reason: 'shape of harness_parity.spaces not agreed with studio-agent (intake)' });
  out.sources.push({ name: 'copy-registry', state: 'omitted', reason: 'format not agreed with fabric-agents-database (intake)' });

  let projects = null;
  if (Array.isArray(src.projects)) {
    const bad = src.projects.filter((p) => !isMap(p) || typeof p.name !== 'string' || !p.name || typeof p.side !== 'string' || !SIDE_RE.test(p.side));
    if (bad.length) { out.error = `projects: ${bad.length} entry(ies) lack {name, side}`; return out; }
    projects = src.projects;
    out.sources.push({ name: 'fabric-projects', state: 'read', count: projects.length });
  } else {
    out.sources.push({ name: 'fabric-projects', state: 'omitted', reason: 'source-unreachable: no project list given; combinations carry no project' });
  }

  const byTarget = new Map(out.targets.map((t) => [t.id, t]));
  const viewed = new Map();
  if (isMap(src.views) && src.views.schema === 'rules-views/1' && Array.isArray(src.views.views)) {
    out.sources.push({ name: 'views', state: 'read', count: src.views.views.length });
    for (const v of src.views.views) {
      const reasons = viewErrors(v);
      const t = isMap(v) ? byTarget.get(v.id) : null;
      if (!reasons.length && t && t.side !== v.side) reasons.push(`side ${v.side} differs from the target's ${t.side} (crossing)`);
      if (!reasons.length && viewed.has(v.id)) reasons.push('id listed twice');
      if (reasons.length) { out.refusedViews.push({ id: isMap(v) ? v.id || null : null, reasons }); continue; }
      if (!t) { out.orphanViews.push({ id: v.id, kind: v.kind, reason: 'removed-from-inventory' }); continue; }
      viewed.set(v.id, v);
    }
  } else if (src.views) {
    out.sources.push({ name: 'views', state: 'omitted', reason: 'source-unreadable: not a rules-views/1 document' });
  } else {
    out.sources.push({ name: 'views', state: 'omitted', reason: 'source-unreachable: views.json not given; every target reads omitted' });
  }
  for (const t of out.targets) {
    const v = viewed.get(t.id);
    if (v) Object.assign(t, { state: 'viewed', renderer: v.renderer });
    else Object.assign(t, { state: 'omitted', reason: 'no-view' });
  }
  out.targets.sort(byId);
  out.orphanViews.sort(byId);

  out.combinations = combinations(space, runtimes, projects, rolesOf(ownHomes, space.side));
  return out;
}

/** Exit: 0 every target viewed and every source read, 1 any omitted target, source or refused view, 2 usage. */
function exitOf(res) {
  if (res.error) return 2;
  const red = res.targets.some((t) => t.state !== 'viewed') || res.refusedViews.length > 0
    || res.sources.some((s) => s.state !== 'read');
  return red ? 1 : 0;
}

module.exports = { inventory, combinations, viewErrors, spaceErrors, exitOf, GLOBAL_FILES, RUNTIMES, VIEW_KINDS };
