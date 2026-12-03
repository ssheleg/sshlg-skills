'use strict';
/**
 * B-359: `install` and `update` run from a copy the npx cache cannot take away.
 *
 * `npx sshlg-skills@latest update` runs from `~/.npm/_npx/<hash>/node_modules/sshlg-skills`, and
 * an update takes a quarter of an hour of child processes. On 2026-11-18 that folder was
 * removed mid-run (a disk-pressure cleanup emptied the npx cache), and the next lazy
 * `require` failed with MODULE_NOT_FOUND after the skills CLI had already run. Modules
 * required later and scripts started as processes (`lib/domainscan.js`) all need the files
 * on disk, so the launcher copies its own package files to
 * `~/.sshlg-skills/launcher/<version>-<digest>` once, and runs from there.
 *
 * Only the package's own files are copied (package.json `files` plus package.json), never a
 * checkout's tree; a run from a checkout or a global install is left where it is.
 */
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const ENV = 'SSHLG_SKILLS_STABLE_COPY';
const KEEP = 2;

/** Is this package root inside an npx cache, which npm may prune while it runs? */
function inNpxCache(root) {
  return root.split(path.sep).includes('_npx');
}

/** Every file the package ships, relative to its root, sorted. */
function packageFiles(root) {
  const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
  const out = ['package.json'];
  const walk = (rel) => {
    const abs = path.join(root, rel);
    let st;
    try { st = fs.statSync(abs); } catch (_) { return; }
    if (st.isDirectory()) for (const n of fs.readdirSync(abs).sort()) walk(path.join(rel, n));
    else if (st.isFile()) out.push(rel);
  };
  for (const f of pkg.files || []) walk(f.replace(/\/+$/, ''));
  return [...new Set(out)].sort();
}

/**
 * Which other copies to remove (task 310c26a9). By VERSION, never by write time: a stale run
 * (an older package from npx, or a rollback under `--allow-downgrade`) writes its copy last,
 * and pruning by mtime then deleted the newer launcher the machine had moved to. A copy newer
 * than this run's is never removed; of the copies at or below it, the newest KEEP - 1 by
 * version stay (equal versions: the later written). A folder whose name is not
 * `<X.Y.Z>-<digest>` is not a launcher copy and is left alone. Pure: `others` is
 * `[{n, t}]`, `self` this run's version; returns the names to remove.
 */
function pruneList(others, self) {
  const { parseVersion } = require('./updatecheck.js');
  const cmp = (a, b) => { for (let i = 0; i < 3; i += 1) if (a[i] !== b[i]) return a[i] - b[i]; return 0; };
  const mine = parseVersion(self);
  const older = [];
  for (const o of others) {
    const m = /^(\d+\.\d+\.\d+)-[0-9a-f]+$/.exec(o.n);
    const v = m && parseVersion(m[1]);
    if (!v) continue; // not a launcher copy
    if (!mine || cmp(v, mine) > 0) continue; // newer than this run (or this run unreadable): never ours to remove
    older.push(Object.assign({ v }, o));
  }
  older.sort((a, b) => cmp(b.v, a.v) || b.t - a.t);
  return older.slice(KEEP - 1).map((o) => o.n);
}

/**
 * Copy the package to `<home>/.sshlg-skills/launcher/<version>-<digest>` and return that root.
 * A finished copy with the same digest is reused as is; a partial one is replaced. Older
 * copies beyond KEEP are removed (`pruneList`: by version), never the one returned and never
 * a newer one.
 */
function stableCopy({ root, home }) {
  const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
  const files = packageFiles(root);
  const h = crypto.createHash('sha256');
  for (const f of files) { h.update(f + '\0'); h.update(fs.readFileSync(path.join(root, f))); h.update('\0'); }
  const digest = h.digest('hex').slice(0, 12);
  const base = path.join(home, '.sshlg-skills', 'launcher');
  const dest = path.join(base, `${pkg.version}-${digest}`);
  const done = path.join(dest, '.complete');
  if (!fs.existsSync(done)) {
    const tmp = `${dest}.${process.pid}.tmp`;
    fs.rmSync(tmp, { recursive: true, force: true });
    for (const f of files) {
      fs.mkdirSync(path.dirname(path.join(tmp, f)), { recursive: true });
      fs.copyFileSync(path.join(root, f), path.join(tmp, f));
      fs.chmodSync(path.join(tmp, f), fs.statSync(path.join(root, f)).mode & 0o777);
    }
    fs.writeFileSync(path.join(tmp, '.complete'), digest + '\n');
    fs.rmSync(dest, { recursive: true, force: true });
    fs.renameSync(tmp, dest);
  }
  let others = [];
  try { others = fs.readdirSync(base).filter((n) => !n.endsWith('.tmp') && path.join(base, n) !== dest); } catch (_) { /* none */ }
  others = others.map((n) => { try { return { n, t: fs.statSync(path.join(base, n)).mtimeMs }; } catch (_) { return null; } }).filter(Boolean);
  for (const n of pruneList(others, pkg.version)) fs.rmSync(path.join(base, n), { recursive: true, force: true });
  return dest;
}

/**
 * The root to run from: this one, or a stable copy when this one sits in the npx cache and
 * this process is not already the copy. `null` means run here.
 */
function relaunchRoot({ root, home, env }) {
  if (env[ENV] || !inNpxCache(root)) return null;
  return stableCopy({ root, home });
}

module.exports = { ENV, KEEP, inNpxCache, packageFiles, pruneList, stableCopy, relaunchRoot };
