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

module.exports = { exportHome, cli };
