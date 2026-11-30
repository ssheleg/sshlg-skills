'use strict';
/**
 * `audit runner <id>`: does every family member load on one runner (B-371, ST-16)?
 *
 * The nightly runner matrix (fabric-agent-adapter and Fabric) runs this inside each
 * runner's environment and posts the answer. This module decides from what the
 * `audit skills` walker collected (`lib/cli-audit.js` `collect`) and the member list in
 * `skills.json`; it reads no file and no environment, so the fixtures need no `HOME`.
 *
 * A member loads on a runner when every skill it ships (`skillNames`) has at least one
 * copy that runner reads. The verdict is one of:
 * - `loaded`: every member loads;
 * - `missing`: at least one member skill has no copy (red);
 * - `absent-by-design`: members are missing, but the launch path is one that reads no
 *   family skills on purpose (a Codex session Fabric starts with an isolated
 *   `CODEX_HOME`, Fabric `main/sessionBundle.ts:422`, `:448`), named rather than red;
 * - `not-read`: the walker could not read this runner (no profile, no reader yet).
 *
 * A copy older than the pin is reported as `stale` beside the member and does not turn
 * the verdict red: the member loads, at the wrong version, and `audit skills` owns that
 * finding. The trigger half (a member's trigger sentence routes to it) runs through the
 * runner's model in the matrix and is reported as not run here; its probes and grading
 * are `lib/runnerprobes.js` (`audit runner <id> --probes | --grade <answers.json>`).
 */

const FORMAT = 'runner-check/1';
const RUNNERS = ['claude-code', 'codex', 'hermes', 'pi', 'kimi'];

function compare(a, b) {
  const pa = String(a).split(/[.+-]/).map((x) => (/^\d+$/.test(x) ? Number(x) : 0));
  const pb = String(b).split(/[.+-]/).map((x) => (/^\d+$/.test(x) ? Number(x) : 0));
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] || 0) - (pb[i] || 0);
    if (d) return d < 0 ? -1 : 1;
  }
  return 0;
}

/**
 * @param {object} input
 * @param {string} input.id the runner asked about
 * @param {object|undefined} input.runner the walker's runner record ({id, profile, read, reason, copies})
 * @param {Array<{name:string, version?:string, pluginInstall?:string, skillNames?:string[]}>} input.members
 * @param {{path:string, isolated:boolean, why?:string}} [input.launch]
 * @param {object} [input.block] the routing block's state on this runner, when known
 */
function check(input) {
  const id = input.id;
  const launch = input.launch || { path: 'default', isolated: false };
  const out = {
    format: FORMAT, runner: id, readOnly: true, launch, verdict: null,
    members: [], missing: [], stale: [],
    trigger: { state: 'not-run', why: 'the trigger sentences run through the runner\'s model in the nightly matrix: --probes prints them, --grade <answers.json> grades what the runner loaded' },
  };
  if (input.block) out.block = input.block;
  const r = input.runner;
  if (!r || r.read === false) {
    out.verdict = 'not-read';
    out.reason = (r && r.reason) || (input.notReadWhy || `no ${id} profile was found on this machine`);
    return out;
  }
  out.profile = r.profile;
  if (r.note) out.note = r.note;
  const byName = new Map();
  for (const c of r.copies || []) {
    if (!c || typeof c.name !== 'string') continue;
    if (!byName.has(c.name)) byName.set(c.name, []);
    byName.get(c.name).push(c);
  }
  for (const m of input.members || []) {
    const skills = Array.isArray(m.skillNames) && m.skillNames.length ? m.skillNames : [m.name];
    const plugin = typeof m.pluginInstall === 'string' ? m.pluginInstall : null;
    const res = { member: m.name, pin: m.version || null, skills: [], loaded: true };
    for (const s of skills) {
      const copies = (byName.get(s) || []).filter((c) => c.callable !== false);
      const own = copies.filter((c) => c.channel !== 'plugin' || !plugin || c.plugin === plugin);
      const loaded = own.length > 0;
      const versions = [...new Set(own.map((c) => c.version).filter(Boolean))];
      res.skills.push({ name: s, loaded, channels: [...new Set(own.map((c) => c.channel))], versions });
      if (!loaded) { res.loaded = false; out.missing.push(`${m.name}/${s}`); }
      else if (m.version) {
        for (const v of versions) {
          if (compare(v, m.version) < 0) out.stale.push({ skill: `${m.name}/${s}`, installed: v, pin: m.version });
        }
      }
    }
    out.members.push(res);
  }
  if (!out.missing.length) out.verdict = 'loaded';
  else if (launch.isolated) out.verdict = 'absent-by-design';
  else out.verdict = 'missing';
  return out;
}

/** Exit code for the matrix: 0 loaded or absent by design, 1 missing, 3 not read. */
function exitCode(report) {
  if (report.verdict === 'missing') return 1;
  if (report.verdict === 'not-read') return 3;
  return 0;
}

function render(report) {
  const lines = [`runner ${report.runner}: ${report.verdict}${report.launch && report.launch.isolated ? ` (launch: ${report.launch.path})` : ''}`];
  if (report.reason) lines.push(`  ${report.reason}`);
  if (report.launch && report.launch.why) lines.push(`  ${report.launch.why}`);
  if (report.block) lines.push(`  routing block: ${report.block.state}${report.block.why ? ` (${report.block.why})` : ''}`);
  for (const m of report.members) {
    const miss = m.skills.filter((s) => !s.loaded).map((s) => s.name);
    lines.push(`  ${m.loaded ? 'ok  ' : 'MISS'} ${m.member}${m.pin ? ` ${m.pin}` : ''}${miss.length ? `: ${miss.join(', ')}` : ''}`);
  }
  for (const s of report.stale) lines.push(`  stale ${s.skill}: ${s.installed} < pin ${s.pin}`);
  lines.push(`  trigger: ${report.trigger.state} (${report.trigger.why})`);
  return lines.join('\n');
}

module.exports = { FORMAT, RUNNERS, check, exitCode, render, compare };
