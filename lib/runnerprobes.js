'use strict';
/**
 * The trigger half of `audit runner <id>` (B-371, ST-16): does a member's own trigger
 * sentence route a runner's model to that member's skill?
 *
 * Two steps, because only the nightly runner matrix holds each runner's model:
 * - `--probes` prints one probe per family skill: a trigger phrase taken from the
 *   skill's own `SKILL.md` description (the text the runtime itself reads to route), and
 *   the skill it must load. The matrix sends each prompt to the runner and records which
 *   skills the runner loaded.
 * - `--grade <answers.json>` reads those records and says, per probe, whether the
 *   expected skill loaded.
 *
 * Pure: the CLI (`lib/cli-audit.js`) reads the descriptions and the answers file and
 * passes text in, so the fixtures need no `HOME` and no submodule.
 *
 * A phrase is a quoted run after the description's "Triggers" label, or, without one,
 * before its first negative clause ("Not for", an opt-out or refusal phrase), so a
 * refusal phrase such as "no design" is never sent as a trigger. A skill whose description quotes no phrase
 * there is probed with its own "Use when ..." clause (`source: use-when`); one with neither
 * gets no probe and is listed with the reason, because that is itself a routing gap.
 */

const PROBES = 'runner-probes/1';
const ANSWERS = 'runner-answers/1';
const GRADE = 'runner-trigger/1';

/** Front-matter `description` of a SKILL.md, YAML quoting and folding undone; null if none. */
function descriptionOf(skillMd) {
  const m = String(skillMd || '').match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!m) return null;
  const lines = m[1].split(/\r?\n/);
  const i = lines.findIndex((l) => /^description:/.test(l));
  if (i < 0) return null;
  let v = lines[i].replace(/^description:\s*/, '');
  const more = [];
  for (let j = i + 1; j < lines.length && /^\s+\S/.test(lines[j]); j++) more.push(lines[j].trim());
  if (/^[>|][-+]?$/.test(v)) v = more.join(' ');
  else if (more.length) v = `${v} ${more.join(' ')}`;
  v = v.replace(/\s+/g, ' ').trim();
  if (v.length > 1 && v[0] === '"' && v[v.length - 1] === '"') v = v.slice(1, -1).replace(/\\"/g, '"');
  else if (v.length > 1 && v[0] === "'" && v[v.length - 1] === "'") v = v.slice(1, -1).replace(/''/g, "'");
  return v || null;
}

// A quoted phrase runs to the next mark of its own kind (lib/brief.js explains why);
// a single quote must open and close a word, so an apostrophe never starts one.
const QUOTED = /"([^"]+)"|“([^”]+)”|«([^»]+)»|(?<=^|[\s(/,;:—–-])'([^']+)'(?=[\s.,;:)/—–-]|$)/g;
const NEGATIVE = /\b(?:not for|opt(?:s)? out|refusal phrase)\b/i;
const LABEL = /(?:^|[\s.,;:—–-])Triggers?\s*[-–—:]\s*/i;
const USE_WHEN = /\bUse (?:when|for|this when)\s+([\s\S]+?)(?:\.\s+(?=[A-ZА-Я])|\.?$)/i;

/** The description's own "Use when ..." clause, for a skill that quotes no phrase. */
function useWhen(description) {
  const m = String(description || '').match(USE_WHEN);
  return m ? m[1].replace(/\s+/g, ' ').trim() : null;
}

/**
 * The trigger phrases of a description, in order. With a "Triggers" label, the quoted
 * run after it up to the next negative clause; without one, the quoted phrases before the
 * first negative clause. A refusal phrase sits in a negative clause, so it is never one.
 */
function triggerPhrases(description) {
  const d = String(description || '');
  const lab = d.match(LABEL);
  let seg;
  if (lab) {
    seg = d.slice(lab.index + lab[0].length);
    const neg = seg.search(NEGATIVE);
    if (neg >= 0) seg = seg.slice(0, neg);
  } else {
    const neg = d.search(NEGATIVE);
    seg = neg < 0 ? d : d.slice(0, neg);
  }
  const out = [];
  for (const m of seg.matchAll(QUOTED)) {
    const p = (m[1] || m[2] || m[3] || m[4] || '').replace(/\s+/g, ' ').trim();
    if (p && !out.includes(p)) out.push(p);
  }
  return out;
}

/**
 * @param {string} runner
 * @param {Array<{name:string, version?:string, skillNames?:string[]}>} members
 * @param {Map<string,string|null>|object} descriptions `member/skill` -> description, null when the file was not read
 */
function probes(runner, members, descriptions) {
  const get = (k) => (descriptions instanceof Map ? descriptions.get(k) : (descriptions || {})[k]);
  const out = { format: PROBES, runner, readOnly: true, probes: [], noProbe: [],
    how: `send each prompt to ${runner} in a fresh session; record the skills it loaded as ${ANSWERS} {runner, answers:[{id, loaded:[skill names]}]}; then: audit runner ${runner} --grade <file>` };
  for (const m of members || []) {
    const skills = Array.isArray(m.skillNames) && m.skillNames.length ? m.skillNames : [m.name];
    for (const s of skills) {
      const id = `${m.name}/${s}`;
      const d = get(id);
      if (d === undefined || d === null) { out.noProbe.push({ id, why: 'its SKILL.md was not read at the pin' }); continue; }
      const phrases = triggerPhrases(d);
      if (phrases.length) {
        out.probes.push({ id, member: m.name, pin: m.version || null, expect: s, source: 'quoted', prompt: phrases[0], alternates: phrases.slice(1, 3) });
        continue;
      }
      const uw = useWhen(d);
      if (uw) out.probes.push({ id, member: m.name, pin: m.version || null, expect: s, source: 'use-when', prompt: uw, alternates: [] });
      else out.noProbe.push({ id, why: 'its description quotes no trigger phrase and has no "Use when" clause' });
    }
  }
  return out;
}

/** A loaded name matches the expected skill bare or plugin-qualified (`plugin:skill`). */
function matches(loaded, skill) {
  const n = String(loaded);
  return n === skill || n.endsWith(`:${skill}`) || n.endsWith(`/${skill}`);
}

/**
 * @param {object} probeSet what `probes` returned for this runner
 * @param {object} answers a runner-answers/1 record
 * @returns {object} runner-trigger/1; `error` set when the answers cannot be graded
 */
function grade(probeSet, answers) {
  const out = { format: GRADE, runner: probeSet.runner, readOnly: true, verdict: null,
    routed: [], misrouted: [], silent: [], unanswered: [], noProbe: probeSet.noProbe || [] };
  if (!answers || typeof answers !== 'object' || !Array.isArray(answers.answers)) {
    out.verdict = 'not-run';
    out.error = `the answers file is not ${ANSWERS}: it needs {runner, answers:[{id, loaded:[...]}]}`;
    return out;
  }
  if (answers.runner && answers.runner !== probeSet.runner) {
    out.verdict = 'not-run';
    out.error = `the answers are for ${answers.runner}, not ${probeSet.runner}`;
    return out;
  }
  const byId = new Map();
  for (const a of answers.answers) if (a && typeof a.id === 'string') byId.set(a.id, a);
  for (const p of probeSet.probes) {
    const a = byId.get(p.id);
    if (!a || !Array.isArray(a.loaded)) { out.unanswered.push(p.id); continue; }
    if (a.loaded.some((n) => matches(n, p.expect))) out.routed.push(p.id);
    else if (a.loaded.length) out.misrouted.push({ id: p.id, prompt: p.prompt, loaded: a.loaded.map(String) });
    else out.silent.push({ id: p.id, prompt: p.prompt });
  }
  if (out.misrouted.length || out.silent.length) out.verdict = 'misrouted';
  else if (!out.routed.length) out.verdict = 'not-run';
  else if (out.unanswered.length) out.verdict = 'partial';
  else out.verdict = 'routed';
  return out;
}

/** Exit code for the matrix: 0 routed, 1 a probe misrouted or silent, 3 nothing (or not all) answered. */
function exitCode(report) {
  if (report.verdict === 'routed') return 0;
  if (report.verdict === 'misrouted') return 1;
  return 3;
}

function renderProbes(set) {
  const lines = [`runner ${set.runner}: ${set.probes.length} probes`];
  for (const p of set.probes) lines.push(`  ${p.id}: ${p.prompt}`);
  for (const n of set.noProbe) lines.push(`  none ${n.id}: ${n.why}`);
  lines.push(`  ${set.how}`);
  return lines.join('\n');
}

function renderGrade(r) {
  const lines = [`runner ${r.runner} trigger: ${r.verdict} (${r.routed.length} routed)`];
  if (r.error) lines.push(`  ${r.error}`);
  for (const m of r.misrouted) lines.push(`  MISROUTED ${m.id} ("${m.prompt}") loaded ${m.loaded.join(', ')}`);
  for (const s of r.silent) lines.push(`  SILENT ${s.id} ("${s.prompt}") loaded nothing`);
  for (const u of r.unanswered) lines.push(`  unanswered ${u}`);
  for (const n of r.noProbe) lines.push(`  none ${n.id}: ${n.why}`);
  return lines.join('\n');
}

module.exports = { PROBES, ANSWERS, GRADE, descriptionOf, triggerPhrases, useWhen, probes, grade, exitCode, renderProbes, renderGrade, matches };
