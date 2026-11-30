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

module.exports = { exportHome, cli, selectCli };
