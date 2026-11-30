'use strict';
/**
 * `rules export --home <path> [--json]`: the one reader of a rule registry home
 * (B-383, M2-02, spec C1: "`rules export --home <path> --json` is the one parser every
 * reader uses").
 *
 * A home is a folder with `home.yaml` ({home, side, repo}) and one `<id>.yaml` per rule.
 * `retired.yaml` and `gold/` hold other schemas (retired/1, abstain/1) and are named as
 * not read here. Read only: the export writes nothing.
 *
 * Exit: 0 every record valid, 1 any record refused (its file, line where the parser
 * knows one, and reasons), 2 usage or no readable home.yaml.
 */

const fs = require('fs');
const path = require('path');
const R = require('./rulerecords.js');

const NOT_READ = ['retired.yaml', 'gold'];

/** Reads a home folder. Answers `rules-export/1`; never throws on a bad record. */
function exportHome(dir) {
  const out = { schema: 'rules-export/1', dir, home: null, side: null, repo: null, rules: [], refused: [], notRead: [] };
  const homeFile = path.join(dir, 'home.yaml');
  let home;
  try {
    home = R.parse(fs.readFileSync(homeFile, 'utf8'), 'home.yaml');
  } catch (e) {
    out.fatal = e instanceof R.YamlSubsetError ? e.message : `home.yaml: ${e.code === 'ENOENT' ? 'not found' : e.message}`;
    return out;
  }
  const homeErrs = R.validateHome(home);
  if (homeErrs.length) { out.fatal = `home.yaml: ${homeErrs.join('; ')}`; return out; }
  Object.assign(out, { home: home.home, side: home.side, repo: home.repo });
  const seen = new Map();
  for (const name of fs.readdirSync(dir).sort()) {
    if (name === 'home.yaml') continue;
    if (NOT_READ.includes(name)) { out.notRead.push(name); continue; }
    if (!name.endsWith('.yaml')) continue;
    let rec;
    try {
      rec = R.parse(fs.readFileSync(path.join(dir, name), 'utf8'), name);
    } catch (e) {
      out.refused.push({ file: name, line: e.line || null, reasons: [e.reason || e.message] });
      continue;
    }
    const reasons = R.validateRule(rec, home);
    if (rec && typeof rec.id === 'string' && name !== `${rec.id}.yaml`) reasons.push(`file name must be ${rec.id}.yaml`);
    if (rec && typeof rec.id === 'string' && seen.has(rec.id)) reasons.push(`id ${rec.id} also in ${seen.get(rec.id)}`);
    if (reasons.length) { out.refused.push({ file: name, line: null, reasons }); continue; }
    seen.set(rec.id, name);
    out.rules.push(rec);
  }
  out.rules.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  return out;
}

function exitOf(res) {
  if (res.fatal) return 2;
  return res.refused.length ? 1 : 0;
}

/** CLI: `rules export --home <path> [--json]`. `write` takes one string. */
function cli(args, write) {
  let dir = null;
  let json = false;
  for (let i = 0; i < args.length; i += 1) {
    const a = args[i];
    if (a === '--home') {
      dir = args[i + 1];
      i += 1;
      if (!dir || dir.startsWith('-')) { write('rules export: --home needs a folder\n'); return 2; }
    } else if (a === '--json') {
      if (json) { write('rules export: --json given twice\n'); return 2; }
      json = true;
    } else { write(`rules export: unsupported argument: ${a}\n`); return 2; }
  }
  if (!dir) { write('rules export: --home <path> is required (a folder holding home.yaml)\n'); return 2; }
  const res = exportHome(path.resolve(dir));
  if (json) {
    write(`${JSON.stringify(res, null, 2)}\n`);
    return exitOf(res);
  }
  if (res.fatal) { write(`rules export: ${res.fatal}\n`); return 2; }
  write(`rules export: home ${res.home} (${res.side}): ${res.rules.length} rule(s), ${res.refused.length} refused\n`);
  for (const r of res.rules) write(`  ${r.id} ${r.state} ${r.class}${r.binding ? ' binding' : ''} ${r.topic}\n`);
  for (const r of res.refused) write(`  refused ${r.file}${r.line ? `:${r.line}` : ''}: ${r.reasons.join('; ')}\n`);
  if (res.notRead.length) write(`  not read here: ${res.notRead.join(', ')} (other schemas)\n`);
  return exitOf(res);
}

/**
 * CLI: `rules select --home <path> --side <side> --runtime <r> --machine <m> --space <s>
 * [--project <p>] [--role <r>] [--org-space] [--json]`: the C2 effective selection for one
 * session combination (lib/rulesselect.js). Read only. Exit 0 every selected record has a
 * route, 1 any is undeliverable or the home has a refused record, 2 usage or no home.
 */
function selectCli(args, write) {
  const S = require('./rulesselect.js');
  const VALUED = { '--home': 'home', '--side': 'side', '--runtime': 'runtime', '--machine': 'machine',
    '--space': 'space', '--project': 'project', '--role': 'role' };
  const opt = { json: false, spaceKind: 'owner' };
  for (let i = 0; i < args.length; i += 1) {
    const a = args[i];
    if (VALUED[a]) {
      const v = args[i + 1];
      i += 1;
      if (!v || v.startsWith('-')) { write(`rules select: ${a} needs a value\n`); return 2; }
      if (opt[VALUED[a]] !== undefined) { write(`rules select: ${a} given twice\n`); return 2; }
      opt[VALUED[a]] = v;
    } else if (a === '--org-space') opt.spaceKind = 'org';
    else if (a === '--json') opt.json = true;
    else { write(`rules select: unsupported argument: ${a}\n`); return 2; }
  }
  if (!opt.home) { write('rules select: --home <path> is required (a folder holding home.yaml)\n'); return 2; }
  const combination = { side: opt.side, runtime: opt.runtime, machine: opt.machine, space: opt.space,
    project: opt.project || null, role: opt.role || null, spaceKind: opt.spaceKind };
  const exported = exportHome(path.resolve(opt.home));
  const res = S.select(exported, combination);
  let code = S.exitOf(res);
  if (code === 0 && exported.refused.length) code = 1;
  if (opt.json) { write(`${JSON.stringify(res, null, 2)}\n`); return code; }
  if (res.error) { write(`rules select: ${res.error}\n`); return 2; }
  write(`rules select: home ${res.home}, ${combination.spaceKind} space ${combination.space}, runtime ${combination.runtime}: `
    + `${res.selected.length} selected, ${res.narrowed.length} narrowed, ${res.excluded.length} excluded\n`);
  for (const r of res.selected) write(`  ${r.id} ${r.topic} -> ${r.route}${r.file ? ` ${r.file}` : ''}${r.reason ? ` (${r.reason})` : ''}\n`);
  for (const r of res.narrowed) write(`  narrowed ${r.id} by ${r.by}\n`);
  for (const n of res.notes) write(`  note: ${n}\n`);
  return code;
}

/** Installed runtimes, as the block writer detects a host: its global file's folder exists. */
function detectRuntimes(home, env) {
  const B = require('./blocks.js');
  const I = require('./rulesinventory.js');
  const out = [];
  for (const agent of I.RUNTIMES) {
    const [t] = B.targets({ home, env, agents: [agent] });
    try { if (fs.statSync(path.dirname(t.file)).isDirectory()) out.push(agent); } catch (e) { if (e.code !== 'ENOENT' && e.code !== 'ENOTDIR') throw e; }
  }
  return out;
}

/** Reads a JSON source file; answers {value} or {value: null, note} so a missing source is named, never fatal. */
function readJson(file, label) {
  try { return { value: JSON.parse(fs.readFileSync(file, 'utf8')) }; } catch (e) {
    return { value: null, note: `${label} ${file}: ${e.code === 'ENOENT' ? 'not found' : e.message}` };
  }
}

/**
 * CLI: `rules inventory --machine <m> --space <s> [--side <side>] [--org-space]
 * [--home <path>]... [--runtimes <a,b>] [--templates <file>] [--projects <file>]
 * [--views <file>] [--json]`: the C2 targets, their views and the combinations they
 * serve (lib/rulesinventory.js). Read only. Exit 0 all targets viewed and sources read,
 * 1 anything omitted or a view refused, 2 usage.
 */
/**
 * Parses the inventory's arguments and builds `rules-inventory/1` with each viewed file's
 * coherence. Shared by `rules inventory` and `rules render --check`. Answers an exit code
 * on a usage error, else {opt, space, input, res}.
 */
function buildInventory(args, write, label, { home = require('os').homedir(), env = process.env, extra = {} } = {}) {
  const I = require('./rulesinventory.js');
  const VALUED = { '--machine': 'machine', '--space': 'space', '--side': 'side', '--runtimes': 'runtimes',
    '--templates': 'templates', '--projects': 'projects', '--views': 'views' };
  const opt = { json: false, spaceKind: 'owner', homes: [] };
  for (let i = 0; i < args.length; i += 1) {
    const a = args[i];
    if (VALUED[a] || a === '--home') {
      const v = args[i + 1];
      i += 1;
      if (!v || v.startsWith('-')) { write(`${label}: ${a} needs a value\n`); return 2; }
      if (a === '--home') { opt.homes.push(v); continue; }
      if (opt[VALUED[a]] !== undefined) { write(`${label}: ${a} given twice\n`); return 2; }
      opt[VALUED[a]] = v;
    } else if (a === '--org-space') opt.spaceKind = 'org';
    else if (a === '--json') opt.json = true;
    else if (extra[a]) opt[extra[a]] = true;
    else { write(`${label}: unsupported argument: ${a}\n`); return 2; }
  }
  const space = { machine: opt.machine, space: opt.space, side: opt.side || (opt.spaceKind === 'owner' ? 'personal' : undefined), spaceKind: opt.spaceKind };
  const notes = [];
  const load = (key, what) => {
    if (!opt[key]) return null;
    const r = readJson(path.resolve(opt[key]), what);
    if (r.note) notes.push(r.note);
    return r.value;
  };
  const input = {
    space,
    homes: opt.homes.map((h) => exportHome(path.resolve(h))),
    runtimes: opt.runtimes ? opt.runtimes.split(',').filter(Boolean) : detectRuntimes(home, env),
    templates: load('templates', '--templates'),
    projects: load('projects', '--projects'),
    views: load('views', '--views'),
  };
  const res = I.inventory(input);
  res.notes.unshift(...notes);
  // Each viewed file's coherence by the C2 reader's rule (lib/ruleswrite.js): `coherent`
  // when the view's generation id equals its sidecar's, else `incoherent`; `absent` before
  // the first render. Read only; an etalon (a repository) has no local file to read.
  const W = require('./ruleswrite.js');
  const live = {};
  for (const t of res.targets) {
    if (t.state !== 'viewed' || !t.path) continue;
    const file = t.path.startsWith('~/') ? path.join(home, t.path.slice(2)) : path.resolve(t.path);
    try {
      // A global file's view is its SSHLG:RULES:VIEW block (intake decision 3), as `render` writes it.
      const r = W.read({ path: file, waitMs: 200, block: t.kind === 'global-file' });
      t.coherence = r.state;
      live[t.id] = { state: r.state, edited: r.edited === true };
    } catch (e) { t.coherence = 'unreadable'; live[t.id] = { state: 'unreadable' }; }
  }
  return { opt, space, input, res, live };
}

function inventoryCli(args, write, ctx = {}) {
  const I = require('./rulesinventory.js');
  const built = buildInventory(args, write, 'rules inventory', ctx);
  if (typeof built === 'number') return built;
  const { opt, space, res } = built;
  const code = I.exitOf(res);
  if (opt.json) { write(`${JSON.stringify(res, null, 2)}\n`); return code; }
  if (res.error) { write(`rules inventory: ${res.error}\n`); return 2; }
  const viewed = res.targets.filter((t) => t.state === 'viewed').length;
  write(`rules inventory: ${space.spaceKind} space ${space.space} on ${space.machine} (${space.side}): `
    + `${res.targets.length} target(s), ${viewed} viewed, ${res.combinations.length} combination(s)\n`);
  for (const t of res.targets) write(`  ${t.id} ${t.path || t.repo}: ${t.state}${t.coherence ? `, ${t.coherence}` : ''}${t.reason ? ` (${t.reason})` : ''}\n`);
  for (const s of res.sources) if (s.state !== 'read') write(`  source ${s.name}: omitted (${s.reason})\n`);
  for (const v of res.orphanViews) write(`  view ${v.id}: ${v.reason}\n`);
  for (const v of res.refusedViews) write(`  view ${v.id || '?'} refused: ${v.reasons.join('; ')}\n`);
  for (const n of res.notes) write(`  note: ${n}\n`);
  return code;
}

/** A home's commit and whether its working tree is clean; {commit: null} outside Git. */
function homeState(dir) {
  const { spawnSync } = require('child_process');
  const git = (a) => spawnSync('git', ['-C', dir, ...a], { encoding: 'utf8', timeout: 10000 });
  const head = git(['rev-parse', 'HEAD']);
  if (head.status !== 0) return { commit: null, dirty: false };
  const st = git(['status', '--porcelain', '--', '.']);
  return { commit: head.stdout.trim(), dirty: st.status !== 0 || st.stdout.trim() !== '' };
}

/** Whether commit `a` equals or descends from `b` in a home's checkout: true, false, or null (not comparable). */
function descendsIn(dir) {
  const { spawnSync } = require('child_process');
  return (a, b) => {
    if (a === b) return true;
    const r = spawnSync('git', ['-C', dir, 'merge-base', '--is-ancestor', b, a], { encoding: 'utf8', timeout: 10000 });
    return r.status === 0 ? true : r.status === 1 ? false : null;
  };
}

/**
 * CLI: `rules render [--check]` with the inventory's arguments: the C2 candidate check on
 * the snapshot of every home's commit (lib/rulescheck.js). `--check` writes only the check
 * receipt `~/.local/state/rules/checked/<snapshot id>` (`rules-checked/1`, mode 600), and
 * only when no view or combination failed; exit 0 ok, 1 a view hand-edited, 3 a view
 * failed, 2 usage. Without `--check`, every `global-file` view the check passed is then
 * written by the C2 write protocol (lib/ruleswrite.js: recovery first, then the write) as
 * the block `SSHLG:RULES:VIEW` of its file (intake decision 3), receipts under
 * `~/.local/state/rules/receipts/`; a failed view keeps its last render and the others
 * proceed. Exit 0 every view written or already current, 1 a hand edit was found (and
 * repaired), 3 a view failed the check or its write, 2 usage.
 */
function renderCli(args, write, ctx = {}) {
  const C = require('./rulescheck.js');
  const built = buildInventory(args, write, 'rules render', { ...ctx, extra: { '--check': 'check' } });
  if (typeof built === 'number') return built;
  const { opt, input, res, live } = built;
  const homeCommits = {};
  const dirty = [];
  opt.homes.forEach((h, i) => {
    const ex = input.homes[i];
    if (!ex || ex.fatal) return;
    const st = homeState(path.resolve(h));
    homeCommits[ex.home] = st.commit;
    if (st.dirty) dirty.push(ex.home);
  });
  const out = C.check({ homeCommits, dirty, homes: input.homes, inventory: res, live });
  const home = ctx.home || require('os').homedir();
  if (!opt.check && !out.error) {
    writeViews(out, { opt, input, res, homeCommits, home });
    out.incidents = recordIncidents(out, res, home);
  }
  if (out.receipt) {
    const home = ctx.home || require('os').homedir();
    const file = path.join(home, '.local', 'state', 'rules', 'checked', out.receipt.snapshot);
    require('./rulesstate.js').writeReceipt(fs, file, { ...out.receipt, at: new Date().toISOString() });
    out.receiptPath = file;
  }
  out.notes.unshift(...res.notes);
  const code = C.exitOf(out);
  const name = opt.check ? 'rules render --check' : 'rules render';
  if (opt.json) { write(`${JSON.stringify(out, null, 2)}\n`); return code; }
  if (out.error) { write(`${name}: ${out.error}\n`); return 2; }
  write(`${name}: ${out.result}; ${out.views.length} view(s); snapshot ${out.snapshot || 'none'}\n`);
  for (const v of out.views) {
    write(`  ${v.id}: ${v.result}${v.reasons.length ? ` (${v.reasons.join(', ')})` : ''}${v.handEdited ? `, hand-edited (${v.handEdited})` : ''}`
      + `${v.lines !== undefined ? `, ${v.lines} lines, ${v.ruleIds.length} rule(s)` : ''}`
      + `${v.written ? `, write ${v.written.result}${v.written.reason ? ` (${v.written.reason}${v.written.detail ? `: ${v.written.detail}` : ''})` : ''}` : ''}\n`);
    for (const d of v.details) write(`    ${d}\n`);
  }
  write(out.receiptPath ? `  check receipt: ${out.receiptPath}\n` : '  no check receipt: the snapshot is not adoptable\n');
  if (out.incidents) {
    const n = out.incidents;
    if (n.error) write(`  incidents: not updated (${n.error})\n`);
    else {
      for (const i of n.opened) write(`  incident opened: ${i.view} ${i.reason} (${i.eventId})\n`);
      for (const i of n.closed) write(`  incident closed: ${i.view} ${i.reason} (${i.closedBy})\n`);
      write(`  incidents: ${n.open} open, ${n.outbox} waiting for the board${n.outbox ? ' (`rules incidents --file` files them)' : ''}\n`);
    }
  }
  for (const n of out.notes) write(`  note: ${n}\n`);
  return code;
}

/**
 * The render's incidents (spec C2): read `~/.local/state/rules/incidents.json`, step it
 * with this run's views, store it (mode 600) under its own lock. An unreadable state, or
 * a lock another render holds, leaves the file as it is and says so: nothing is opened
 * twice, and the next run records what this one could not.
 */
function recordIncidents(out, res, home) {
  const N = require('./rulesincidents.js');
  const St = require('./rulesstate.js');
  const dir = path.join(home, '.local', 'state', 'rules');
  const file = path.join(dir, 'incidents.json');
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  const d = { fs, pid: process.pid, now: () => new Date().toISOString(),
    alive: (pid) => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } } };
  const held = St.lock(d, `${file}.lock`);
  if (!held.held) return { error: 'another render holds the incidents file' };
  try {
    const parsed = N.parse(St.readJson(fs, file));
    if (parsed.error) return { error: `incidents.json ${parsed.error}` };
    const r = N.step(parsed.state, { views: out.views, orphanViews: res.orphanViews || [] }, d.now(), out.snapshot || null);
    if (r.opened.length || r.closed.length || !fs.existsSync(file)) St.writeReceipt(fs, file, r.state);
    return { opened: r.opened, closed: r.closed, open: r.state.open.length, outbox: r.state.outbox.length, path: file };
  } finally { St.unlock(d, `${file}.lock`, held.token); }
}

/**
 * The write half of `rules render`: per `global-file` view the check passed, recovery by
 * hash, then the write protocol as the view's block. Records each view's outcome in
 * `view.written`; a write that does not end `ok` (or `stopped` with nothing new) fails
 * the view with the receipt's reason, so the exit code reads 3.
 */
function writeViews(out, { opt, input, res, homeCommits, home }) {
  const C = require('./rulescheck.js');
  const W = require('./ruleswrite.js');
  const side = res.space && res.space.side;
  const dirs = {};
  const snapshot = {};
  const rules = new Map();
  opt.homes.forEach((h, i) => {
    const ex = input.homes[i];
    if (!ex || ex.fatal || ex.side !== side || !homeCommits[ex.home]) return;
    dirs[ex.home] = path.resolve(h);
    snapshot[ex.home] = homeCommits[ex.home];
    for (const r of ex.rules || []) rules.set(r.id, r);
  });
  if (!Object.keys(snapshot).length) return;
  const opts = { receiptsDir: path.join(home, '.local', 'state', 'rules', 'receipts'), home,
    descends: (name, a, b) => (dirs[name] ? descendsIn(dirs[name])(a, b) : null) };
  for (const v of out.views) {
    if (v.result !== 'ok' || v.kind !== 'global-file' || !v.path) continue;
    const file = v.path.startsWith('~/') ? path.join(home, v.path.slice(2)) : path.resolve(v.path);
    // views.json ids carry colons (`machine:space:kind:runtime`); the receipt's file name is
    // the id with every character outside [A-Za-z0-9._-] replaced, so it is a bare name on every OS.
    const view = { id: v.id.replace(/[^A-Za-z0-9._-]/g, '_'), path: file, block: true };
    let r;
    try {
      const recovered = W.recover(view, opts);
      r = W.write({ view, text: C.viewBody(v.ruleIds.map((id) => rules.get(id)).filter(Boolean)), homeCommits: snapshot,
        ruleIds: v.ruleIds, markers: [], machine: res.space.machine, space: res.space.space }, opts);
      if (recovered) r.recoveredFirst = recovered;
    } catch (e) { r = { result: 'failed', reason: 'write-error', detail: e.message }; }
    v.written = r;
    const current = r.result === 'ok' || (r.result === 'stopped' && r.detail === 'same-generation');
    if (!current) {
      v.result = 'failed';
      const reason = r.result === 'locked' ? 'write-error' : (r.reason || 'write-error');
      if (!v.reasons.includes(reason)) v.reasons.push(reason);
      v.details.push(r.result === 'locked' ? 'another render holds the view' : (r.detail || r.result));
      out.result = 'partial';
    }
  }
}

/**
 * CLI: `rules incidents [--file] [--json]`. Bare: the open incidents and the outbox of
 * `~/.local/state/rules/incidents.json`, writes nothing. `--file`: files each outbox entry
 * on the Fabric board as a `ceo.task` (lib/rulesboard.js, started as its own process with
 * a time limit, from the current folder or `SSHLG_RULES_BOARD_CWD`; the fabric-mcp binary
 * from `SSHLG_RULES_FABRIC_MCP` or Fabric's app), and removes from the outbox only what the
 * board took, under the incidents lock. Exit 0 nothing waiting, 1 entries still waiting
 * (the board refused or could not be reached; the next `--file` retries under the same
 * keys), 2 usage or an unreadable state.
 */
function incidentsCli(args, write, ctx = {}) {
  const N = require('./rulesincidents.js');
  const St = require('./rulesstate.js');
  const opt = { file: false, json: false };
  for (const a of args) {
    if (a === '--file') opt.file = true;
    else if (a === '--json') opt.json = true;
    else { write(`rules incidents: unknown flag ${a}\n`); return 2; }
  }
  const env = ctx.env || process.env;
  const home = ctx.home || require('os').homedir();
  const file = path.join(home, '.local', 'state', 'rules', 'incidents.json');
  const d = { fs, pid: process.pid, now: () => new Date().toISOString(),
    alive: (pid) => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } } };
  const out = { schema: 'rules-incidents-cli/1', path: file, open: [], outbox: [], filed: [], refused: [], error: null };
  let held = null;
  try {
    if (opt.file) {
      if (!fs.existsSync(path.dirname(file))) fs.mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 });
      held = St.lock(d, `${file}.lock`);
      if (!held.held) { out.error = 'another render holds the incidents file'; held = null; }
    }
    const parsed = out.error ? null : N.parse(St.readJson(fs, file));
    if (parsed && parsed.error) out.error = `incidents.json ${parsed.error}`;
    let state = parsed && parsed.state;
    if (state && opt.file && state.outbox.length) {
      const { spawnSync } = require('child_process');
      const req = { entries: state.outbox.map((e) => ({ eventId: e.eventId, title: e.title, text: e.text })),
        mcp: env.SSHLG_RULES_FABRIC_MCP || require('./rulesboard.js').DEFAULT_MCP,
        cwd: env.SSHLG_RULES_BOARD_CWD || process.cwd(), timeoutMs: 60000 };
      const child = spawnSync(process.execPath, [path.join(__dirname, 'rulesboard.js')],
        { input: JSON.stringify(req), encoding: 'utf8', timeout: 90000 });
      let ans;
      try { ans = JSON.parse(String(child.stdout || '').trim().split('\n').pop()); } catch (e) { ans = { results: [], error: child.error ? child.error.code || child.error.message : 'the board filer gave no answer' }; }
      if (ans.error) out.error = `board: ${ans.error}`;
      for (const r of ans.results || []) {
        if (r.ok) { state = N.delivered(state, r.eventId, r.receipt); out.filed.push({ eventId: r.eventId, receipt: r.receipt }); }
        else out.refused.push({ eventId: r.eventId, error: r.error });
      }
      if (out.filed.length) St.writeReceipt(fs, file, state);
    }
    if (state) {
      out.open = state.open;
      out.outbox = state.outbox.map((e) => ({ eventId: e.eventId, view: e.view, reason: e.reason, openedAt: e.openedAt }));
    }
  } finally { if (held) St.unlock(d, `${file}.lock`, held.token); }
  const stateError = out.error && !out.error.startsWith('board: ');
  const code = stateError ? 2 : (out.outbox.length ? 1 : 0);
  if (opt.json) { write(`${JSON.stringify(out, null, 2)}\n`); return code; }
  write(`rules incidents: ${out.open.length} open, ${out.outbox.length} waiting for the board\n`);
  for (const i of out.open) write(`  ${i.view} ${i.reason} since ${i.openedAt}${i.filed ? `, filed ${i.filed.id || ''}` : ''}\n`);
  for (const f of out.filed) write(`  filed: ${f.eventId}${f.receipt && f.receipt.id ? ` (${f.receipt.id})` : ''}\n`);
  for (const r of out.refused) write(`  not filed: ${r.eventId}: ${r.error}\n`);
  if (out.error) write(`  ${out.error}\n`);
  return code;
}

module.exports = { exportHome, cli, selectCli, inventoryCli, renderCli, incidentsCli, buildInventory, detectRuntimes };
