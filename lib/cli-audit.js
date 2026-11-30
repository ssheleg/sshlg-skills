'use strict';
/**
 * `audit skills`: the walker half of the read-only skills audit (B-368, ST-18).
 *
 * It reads what Claude Code loads (the plugin and plain skills `conflicts` already
 * reads, the installed plugin versions, the `skillUsage` counter) and, with
 * `--project <root>`, the project's own `.claude/skills` and `.agents/skills`; then it
 * hands the listings to `lib/skillsaudit.js`, which decides. It writes nothing.
 *
 * Codex is read from its plugin cache (`<CODEX_HOME>/plugins/cache/<marketplace>/<plugin>/
 * <version>/skills/<id>`, the newest version folder of each plugin) and its plain
 * `<CODEX_HOME>/skills/<id>`. A plugin `config.toml` marks `enabled = false` is skipped;
 * one with no readable flag counts (an unreadable flag never hides a plugin).
 * Pi is read the way Pi 1.1.0 discovers skills (`lib/pi.js`): its user roots
 * `<PI_CODING_AGENT_DIR or ~/.pi/agent>/skills` and `~/.agents/skills` as global copies, and,
 * with `--project`, `.pi/skills` and `.agents/skills` up to the git root as project copies,
 * only when Pi trusts the project (a project it asks about is read and noted).
 * Hermes is read from its profile folder `<HERMES_HOME or ~/.hermes>/skills`, walked as Hermes
 * walks it (agent/skill_utils.py `iter_skill_index_files`: links followed, `.archive`, VCS and
 * dependency folders pruned, a skill's `references`/`templates`/`assets`/`scripts` not
 * scanned), named by the front matter's `name` or the folder, minus `skills.disabled` in
 * its config.yaml. Its `external_dirs`, `create_dir`, plugin and project skills are not read,
 * and the runner's note says so (PS-1: a part not read is named, never shown as empty).
 */
const fs = require('fs');
const os = require('os');
const path = require('path');

const { ROOT, log, manifest } = require('./cli-core.js');

function readJson(file) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch (_) { return null; }
}

function projectCopies(root) {
  const out = [];
  for (const rel of ['.claude/skills', '.agents/skills']) {
    const dir = path.join(root, rel);
    let names = [];
    try { names = fs.readdirSync(dir, { withFileTypes: true }); } catch (_) { continue; }
    for (const d of names) {
      if (!d.isDirectory() && !d.isSymbolicLink()) continue;
      const at = path.join(dir, d.name);
      let callable = false;
      try { callable = fs.statSync(path.join(fs.realpathSync(at), 'SKILL.md')).isFile(); } catch (_) { callable = false; }
      out.push({ name: d.name, scope: 'project', channel: 'plain', plugin: null, version: null, path: at, callable });
    }
  }
  return out;
}

/** Codex's skills: the newest cached version of each plugin, then its plain skills folder. */
function codexCopies(codexHome) {
  const { compareVersions, codexPluginFlags } = require('./skillsaudit.js');
  let flags = new Map();
  try { flags = codexPluginFlags(fs.readFileSync(path.join(codexHome, 'config.toml'), 'utf8')); } catch (_) { flags = new Map(); }
  const ls = (d) => { try { return fs.readdirSync(d, { withFileTypes: true }); } catch (_) { return []; } };
  const callableAt = (dir) => { try { return fs.statSync(path.join(fs.realpathSync(dir), 'SKILL.md')).isFile(); } catch (_) { return false; } };
  const out = [];
  const cache = path.join(codexHome, 'plugins', 'cache');
  for (const mkt of ls(cache).filter((d) => d.isDirectory())) {
    for (const plug of ls(path.join(cache, mkt.name)).filter((d) => d.isDirectory())) {
      if (flags.get(`${plug.name}@${mkt.name}`) === false) continue; // disabled in config.toml: Codex does not load it
      const versions = ls(path.join(cache, mkt.name, plug.name)).filter((d) => d.isDirectory()).map((d) => d.name)
        .sort((a, b) => (compareVersions(a, b) === null ? a.localeCompare(b) : compareVersions(a, b)));
      const version = versions[versions.length - 1];
      if (!version) continue;
      const base = path.join(cache, mkt.name, plug.name, version, 'skills');
      for (const d of ls(base)) {
        if (!d.isDirectory() && !d.isSymbolicLink()) continue;
        const dir = path.join(base, d.name);
        if (!callableAt(dir)) continue;
        out.push({ name: d.name, scope: 'global', channel: 'plugin', plugin: `${plug.name}@${mkt.name}`, version, path: path.join(dir, 'SKILL.md'), callable: true });
      }
    }
  }
  const plain = path.join(codexHome, 'skills');
  for (const d of ls(plain)) {
    if (d.name.startsWith('.') || (!d.isDirectory() && !d.isSymbolicLink())) continue;
    const dir = path.join(plain, d.name);
    out.push({ name: d.name, scope: 'global', channel: 'plain', plugin: null, version: null, path: dir, callable: callableAt(dir) });
  }
  return out;
}

/** Pi's skills: user roots as global copies; project roots when Pi loads them. */
function piCopies(home, env, project) {
  const pi = require('./pi.js');
  const agentDir = env.PI_CODING_AGENT_DIR || path.join(home, '.pi', 'agent');
  const userAgents = path.join(home, '.agents', 'skills');
  const out = [];
  const seenRoot = new Set();
  const add = (root, scope) => {
    let rr = null;
    try { rr = fs.realpathSync(root); } catch (_) { return; }
    if (seenRoot.has(rr)) return; // the same directory twice in Pi's list is read once
    seenRoot.add(rr);
    for (const s of pi.scan(root)) out.push({ name: s.name, scope, channel: 'plain', plugin: null, version: null, path: s.path, real: s.real, callable: true });
  };
  let note = null;
  if (project) {
    const trust = pi.projectTrust({ home, env, cwd: project });
    if (trust.verdict === 'untrusted' || trust.verdict === 'unknown') {
      note = `project skills not loaded (Pi trust: ${trust.verdict}${trust.reason ? `, ${trust.reason}` : ''})`;
    } else {
      if (trust.verdict === 'asks') note = 'project skills load only once the person accepts Pi\'s trust prompt (a headless run does not load them)';
      add(path.join(project, '.pi', 'skills'), 'project');
      for (const d of pi.projectDirs(project)) {
        const p = path.join(d, '.agents', 'skills');
        if (path.resolve(p) !== path.resolve(userAgents)) add(p, 'project');
      }
    }
  }
  add(path.join(agentDir, 'skills'), 'global');
  add(userAgents, 'global');
  return { copies: out, note };
}

/**
 * Kimi Code's skills (B-371), as Kimi Code 2.1.1 discovers them (its `userRoots` and
 * `projectRoots`): `<KIMI_CODE_HOME or ~/.kimi-code>/skills` and `~/.agents/skills` as
 * user roots; with a project, `.kimi-code/skills` and `.agents/skills` at its Git root.
 * Plugins (`plugins/installed.json`) and `--skills-dir` or configured extra dirs are not
 * read, and the note says so.
 */
function kimiCopies(home, env, project) {
  const pi = require('./pi.js');
  const kimiHome = (env.KIMI_CODE_HOME && String(env.KIMI_CODE_HOME).trim()) || path.join(home, '.kimi-code');
  const out = [];
  const seenRoot = new Set();
  const add = (root, scope) => {
    let rr = null;
    try { rr = fs.realpathSync(root); } catch (_) { return; }
    if (seenRoot.has(rr)) return;
    seenRoot.add(rr);
    for (const s of pi.scan(root)) out.push({ name: s.name, scope, channel: 'plain', plugin: null, version: null, path: s.path, real: s.real, callable: true });
  };
  add(path.join(kimiHome, 'skills'), 'global');
  add(path.join(home, '.agents', 'skills'), 'global');
  if (project) {
    const dirs = pi.projectDirs(project);
    const root = dirs[dirs.length - 1];
    add(path.join(root, '.kimi-code', 'skills'), 'project');
    add(path.join(root, '.agents', 'skills'), 'project');
  }
  return { copies: out, note: 'user and project skill folders only; plugins, --skills-dir and configured extra dirs not read' };
}

const HERMES_EXCLUDED = new Set(['.git', '.github', '.hub', '.archive', '.curator_backups', '.locks',
  '.venv', 'venv', 'node_modules', 'site-packages', '__pycache__', '.tox', '.nox', '.pytest_cache', '.mypy_cache', '.ruff_cache']);
const HERMES_SUPPORT = new Set(['references', 'templates', 'assets', 'scripts']);
const HERMES_MAX_DEPTH = 8;

/** Hermes' profile skills: every SKILL.md under `<hermesHome>/skills`, minus `skills.disabled`. */
function hermesCopies(hermesHome) {
  const { hermesDisabled, frontmatterName } = require('./skillsaudit.js');
  let disabled = new Set();
  try { disabled = hermesDisabled(fs.readFileSync(path.join(hermesHome, 'config.yaml'), 'utf8')); } catch (_) { disabled = new Set(); }
  const out = [];
  const seen = new Set();
  (function walk(dir, depth) {
    let rd = null;
    try { rd = fs.realpathSync(dir); } catch (_) { return; }
    if (seen.has(rd) || depth > HERMES_MAX_DEPTH) return; // a link loop, or deeper than any skill tree
    seen.add(rd);
    let ents = [];
    try { ents = fs.readdirSync(dir, { withFileTypes: true }); } catch (_) { return; }
    const isSkill = ents.some((e) => e.name === 'SKILL.md' && !e.isDirectory());
    if (isSkill) {
      const md = path.join(dir, 'SKILL.md');
      let head = '';
      try { const fd = fs.openSync(md, 'r'); const b = Buffer.alloc(4000); const n = fs.readSync(fd, b, 0, 4000, 0); fs.closeSync(fd); head = b.slice(0, n).toString('utf8'); } catch (_) { head = ''; }
      const name = frontmatterName(head) || path.basename(dir);
      if (!disabled.has(name)) out.push({ name, scope: 'global', channel: 'plain', plugin: null, version: null, path: dir, real: rd, callable: true });
    }
    for (const e of ents.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))) {
      if (HERMES_EXCLUDED.has(e.name) || (isSkill && HERMES_SUPPORT.has(e.name))) continue;
      const p = path.join(dir, e.name);
      let isDir = e.isDirectory();
      if (!isDir && e.isSymbolicLink()) { try { isDir = fs.statSync(p).isDirectory(); } catch (_) { isDir = false; } }
      if (isDir) walk(p, depth + 1);
    }
  })(path.join(hermesHome, 'skills'), 0);
  return { copies: out, disabled: disabled.size };
}

/** Everything the decision module needs, read from this machine. Never writes. */
function collect(opts) {
  const o = opts || {};
  const home = o.home || process.env.HOME || os.homedir();
  const apply = require('./apply.js');
  const claudeRoot = apply.hostRoot(apply.TARGETS.find((t) => t.agent === 'claude'), home);
  const runners = [];

  const claude = { id: 'claude-code', profile: claudeRoot, copies: [] };
  try {
    const conflicts = require('./conflicts.js');
    const skills = conflicts.readSkills(home, { claudeRoot, cwd: o.project || process.cwd() });
    const registry = (readJson(path.join(claudeRoot, 'plugins', 'installed_plugins.json')) || {}).plugins || {};
    for (const s of skills) {
      const isPlugin = s.namespace === 'claude:plugin';
      const rec = isPlugin && Array.isArray(registry[s.plugin]) ? registry[s.plugin][0] : null;
      claude.copies.push({
        name: s.id, scope: 'global', channel: isPlugin ? 'plugin' : 'plain',
        plugin: isPlugin ? s.plugin : null, version: rec && rec.version ? String(rec.version) : null,
        path: isPlugin ? s.path : path.join(claudeRoot, 'skills', s.id), callable: s.callable !== false,
      });
    }
    if (o.project) claude.copies.push(...projectCopies(o.project));
  } catch (e) {
    claude.read = false;
    claude.reason = `cannot read the installed skills (${e.code || e.message})`;
  }
  runners.push(claude);

  const codexHome = process.env.CODEX_HOME || path.join(home, '.codex');
  if (fs.existsSync(codexHome)) {
    const codex = { id: 'codex', profile: codexHome, copies: [] };
    try {
      codex.copies = codexCopies(codexHome);
      if (o.project) codex.copies.push(...projectCopies(o.project).filter((c) => c.path.includes(`${path.sep}.agents${path.sep}`)));
    } catch (e) { codex.read = false; codex.reason = `cannot read the Codex skills (${e.code || e.message})`; }
    runners.push(codex);
  }

  const env = o.env || process.env;
  const piDir = env.PI_CODING_AGENT_DIR || path.join(home, '.pi', 'agent');
  if (fs.existsSync(piDir)) {
    const pi = { id: 'pi', profile: piDir, copies: [] };
    try {
      const got = piCopies(home, env, o.project);
      pi.copies = got.copies;
      if (got.note) pi.note = got.note;
    } catch (e) { pi.read = false; pi.reason = `cannot read the Pi skills (${e.code || e.message})`; }
    runners.push(pi);
  }

  const kimiHome = (env.KIMI_CODE_HOME && String(env.KIMI_CODE_HOME).trim()) || path.join(home, '.kimi-code');
  if (fs.existsSync(kimiHome)) {
    const kimi = { id: 'kimi', profile: kimiHome, copies: [] };
    try {
      const got = kimiCopies(home, env, o.project);
      kimi.copies = got.copies;
      kimi.note = got.note;
    } catch (e) { kimi.read = false; kimi.reason = `cannot read the Kimi Code skills (${e.code || e.message})`; }
    runners.push(kimi);
  }

  const hermesHome = (env.HERMES_HOME && String(env.HERMES_HOME).trim()) || path.join(home, '.hermes');
  if (fs.existsSync(path.join(hermesHome, 'skills'))) {
    const hermes = { id: 'hermes', profile: hermesHome, copies: [] };
    try {
      const got = hermesCopies(hermesHome);
      hermes.copies = got.copies;
      hermes.note = `profile skills only (${got.disabled} disabled in config.yaml left out); skills.external_dirs, skills.create_dir, plugin and project skills not read`;
    } catch (e) { hermes.read = false; hermes.reason = `cannot read the Hermes skills (${e.code || e.message})`; }
    runners.push(hermes);
  }

  const usagePath = path.join(process.env.CLAUDE_CONFIG_DIR ? claudeRoot : home, '.claude.json');
  const raw = (readJson(usagePath) || {}).skillUsage;
  const usage = { 'claude-code': {} };
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    for (const [name, v] of Object.entries(raw)) {
      if (v && typeof v === 'object' && Number.isFinite(v.lastUsedAt)) usage['claude-code'][name] = v.lastUsedAt;
    }
  }

  const pins = {};
  const ownedPlugins = [];
  const routed = [];
  for (const m of manifest.skills) {
    if (m.pluginInstall) {
      ownedPlugins.push(m.pluginInstall);
      if (m.version) pins[m.pluginInstall.split('@')[0]] = m.version;
    }
    routed.push(m.name, ...(m.skillNames || []));
  }
  try {
    const triggers = require(path.join(ROOT, 'lib', 'triggers.js'));
    const configLib = require(path.join(ROOT, 'lib', 'config.js'));
    for (const e of triggers.externalRoutes(configLib.externalGet(configLib.readConfig(home)))) routed.push(e.skill);
  } catch (_) { /* no declared routes: the family's own still count */ }

  // The pins' skill-digest/1 values (B-378), cited by a stale finding. Unreadable pins give
  // none, and the finding then names the version alone rather than a guessed digest.
  const pinDigests = {};
  try {
    const D = require(path.join(ROOT, 'lib', 'skilldigest.js'));
    const inv = readJson(path.join(ROOT, 'claude-plugin-pins.json'));
    for (const m of (inv && Array.isArray(inv.members) ? inv.members : [])) {
      if (!m || typeof m.pluginInstall !== 'string') continue;
      const d = D.memberDigests(m);
      const skills = {};
      for (const sk of d.skills || []) if (sk.digest) skills[sk.id] = sk.digest;
      pinDigests[m.pluginInstall.split('@')[0]] = { plugin: d.plugin && d.plugin.digest, skills };
    }
  } catch (_) { /* no digests: a stale finding still names the pinned version */ }

  return { runners, pins, pinDigests, ownedPlugins, routed, usage, now: Date.now(), days: o.days };
}

function parse(args) {
  const f = { json: false, full: false, project: null, days: 60 };
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--json') f.json = true;
    else if (a === '--full') f.full = true;
    else if (a === '--project' || a === '--days') {
      const v = args[++i];
      if (v === undefined || v.startsWith('--')) throw new Error(`${a} needs a value`);
      if (a === '--project') f.project = path.resolve(v);
      else {
        const n = Number(v);
        if (!Number.isInteger(n) || n < 1) throw new Error('--days needs a whole number of days, 1 or more');
        f.days = n;
      }
    }
  }
  return f;
}

/**
 * How this process was launched, for a runner whose launch path decides what it reads
 * (B-371). A Codex session with `CODEX_HOME` outside `~/.codex` is the isolated home
 * Fabric gives a created agent or a session with gateway keys: brief and preamble only.
 */
function launchOf(id, env, home) {
  if (id === 'codex' && env.CODEX_HOME) {
    const dflt = path.join(home, '.codex');
    if (path.resolve(env.CODEX_HOME) !== path.resolve(dflt)) {
      return { path: 'isolated-codex-home', isolated: true,
        why: `CODEX_HOME is ${env.CODEX_HOME}, not ${dflt}: a Fabric isolated home reads neither the routing block nor the family plugins` };
    }
  }
  return { path: 'default', isolated: false };
}

/**
 * The routing block as Kimi Code sees it (B-376). Kimi Code 2.1.1 reads its own
 * `<KIMI_CODE_HOME or ~/.kimi-code>/AGENTS.md` and the shared `~/.agents/AGENTS.md`
 * (`dist/main.mjs` `agentsMdWatchRoots`); the hub writes only the shared one
 * (`lib/instruction-targets.js`). Each file is read through a symlink, as Kimi reads it.
 * The answer: `present` when either carries the block (its `SSHLG:ROUTERS:BEGIN` marker);
 * `opted-out` when either carries the operator's `SSHLG:ROUTERS:OPTOUT` line instead
 * (skills without the block, by decision; that line wins in its own file, as routers reads it);
 * `foreign-symlink` when the shared file is a link to a file without either; `absent`.
 */
function kimiBlock(home, env) {
  const e = env || {};
  const kimiHome = (e.KIMI_CODE_HOME && String(e.KIMI_CODE_HOME).trim()) || path.join(home, '.kimi-code');
  const shared = path.join(home, '.agents', 'AGENTS.md');
  const { BEGIN, OPTOUT_RE: optout } = require('./routers.js');
  const read = (f) => {
    let st;
    try { st = fs.lstatSync(f); } catch (_) { return { file: f, state: 'absent' }; }
    const out = { file: f };
    if (st.isSymbolicLink()) {
      out.symlink = true;
      try { out.target = fs.readlinkSync(f); } catch (_) { out.target = null; }
    }
    let text = '';
    try { text = fs.readFileSync(f, 'utf8'); } catch (_) { /* unreadable or dangling reads as no block */ }
    // The block's own BEGIN marker, never the word sshlg-skills: an opted-out entry names this
    // repository's paths and would read as carrying the block.
    out.state = optout.test(text) ? 'opted-out' : (text.includes(BEGIN) ? 'present' : 'no-block');
    return out;
  };
  const files = [read(path.join(kimiHome, 'AGENTS.md')), read(shared)];
  const s = files[1];
  const base = { file: shared, files };
  if (s.symlink) base.target = s.target;
  if (files.some((f) => f.state === 'present')) return Object.assign(base, { state: 'present' });
  if (files.some((f) => f.state === 'opted-out')) {
    return Object.assign(base, { state: 'opted-out', why: 'the operator\'s SSHLG:ROUTERS:OPTOUT line: skills without the block, by decision; not red' });
  }
  if (s.symlink) return Object.assign(base, { state: 'foreign-symlink', why: 'skills without the block, by a local decision; not red' });
  return Object.assign(base, { state: 'absent' });
}

/**
 * Each member skill's description at the pin, read from the hub's submodule checkout
 * (`skills/<skill>/SKILL.md` under the member's `dir`, at any depth: the plugin layout every member ships). A skill
 * whose file is not there reads as null and gets no probe, named.
 */
function pinnedDescriptions(members, root) {
  const P = require('./runnerprobes.js');
  const out = new Map();
  const find = (dir, skill, depth) => {
    if (depth > 5) return null;
    let ents;
    try { ents = fs.readdirSync(dir, { withFileTypes: true }); } catch (_) { return null; }
    const direct = path.join(dir, 'skills', skill, 'SKILL.md');
    try { if (fs.statSync(direct).isFile()) return direct; } catch (_) { /* look deeper */ }
    for (const e of ents) {
      if (!e.isDirectory() || e.name === 'node_modules' || e.name.startsWith('.')) continue;
      const hit = find(path.join(dir, e.name), skill, depth + 1);
      if (hit) return hit;
    }
    return null;
  };
  for (const m of members || []) {
    const skills = Array.isArray(m.skillNames) && m.skillNames.length ? m.skillNames : [m.name];
    for (const s of skills) {
      const f = m.dir ? find(path.join(root, m.dir), s, 0) : null;
      let d = null;
      if (f) { try { d = P.descriptionOf(fs.readFileSync(f, 'utf8')); } catch (_) { d = null; } }
      out.set(`${m.name}/${s}`, d);
    }
  }
  return out;
}

function cmdTrigger(id, args, json) {
  const P = require('./runnerprobes.js');
  const set = P.probes(id, manifest.skills, pinnedDescriptions(manifest.skills, path.join(__dirname, '..')));
  const gi = args.indexOf('--grade');
  if (gi < 0) {
    if (json) fs.writeSync(1, `${JSON.stringify(set, null, 2)}\n`);
    else log(P.renderProbes(set));
    return 0;
  }
  const file = args[gi + 1];
  if (!file || file.startsWith('--')) { log('audit runner: --grade needs the answers file (runner-answers/1)'); return 2; }
  let answers;
  try { answers = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { log(`audit runner: cannot read ${file}: ${e.message}`); return 2; }
  const report = P.grade(set, answers);
  if (json) fs.writeSync(1, `${JSON.stringify(report, null, 2)}\n`);
  else log(P.renderGrade(report));
  return report.error ? 2 : P.exitCode(report);
}

function cmdRunner(args) {
  const gi = args.indexOf('--grade');
  const id = args.find((a, i) => !a.startsWith('--') && !(gi >= 0 && i === gi + 1));
  const json = args.includes('--json');
  const R = require('./runnercheck.js');
  if (!id || !R.RUNNERS.includes(id)) {
    log(`audit runner: name one runner: ${R.RUNNERS.join(', ')} (npx sshlg-skills audit runner <id> [--json] [--probes | --grade <answers.json>])`);
    return 2;
  }
  if (args.includes('--probes') || gi >= 0) return cmdTrigger(id, args, json);
  const home = process.env.HOME || os.homedir();
  const got = collect({});
  const input = {
    id, runner: got.runners.find((r) => r.id === id), members: manifest.skills,
    launch: launchOf(id, process.env, home),
  };
  if (id === 'kimi') {
    input.block = kimiBlock(home, process.env);
    input.notReadWhy = 'no Kimi Code home (KIMI_CODE_HOME or ~/.kimi-code) on this machine';
  }
  const report = R.check(input);
  if (json) fs.writeSync(1, `${JSON.stringify(report, null, 2)}\n`);
  else log(R.render(report));
  return R.exitCode(report);
}

function cmdAudit(rest) {
  const [what, ...args] = rest || [];
  if (what === 'runner') return cmdRunner(args);
  if (what !== 'skills') {
    log(what ? `audit: unknown subject ${what} (only: skills, runner)` : 'audit: name what to audit: npx sshlg-skills audit skills [--json] | audit runner <id> [--json] [--probes | --grade <answers.json>]');
    return 2;
  }
  let f;
  try { f = parse(args); } catch (e) { log(`audit skills: ${e.message}`); return 2; }
  if (f.project && !fs.existsSync(f.project)) { log(`audit skills: --project ${f.project} does not exist`); return 2; }
  const A = require('./skillsaudit.js');
  const report = A.audit(collect({ project: f.project, days: f.days }));
  if (f.project) report.project = f.project;
  // writeSync: main() calls process.exit, which cuts an async write to a pipe short.
  if (f.json) fs.writeSync(1, `${JSON.stringify(report, null, 2)}\n`);
  else log(A.render(report, { full: f.full, days: f.days }));
  return 0;
}

module.exports = { cmdAudit, collect, parse, piCopies, hermesCopies, kimiCopies, launchOf, kimiBlock, pinnedDescriptions };
