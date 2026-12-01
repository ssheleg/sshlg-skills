'use strict';
/**
 * The pack's own state for the rule views' write protocol (B-383, M2-02, spec C2): the
 * per-view lock `<view>.lock` and the `render-receipt/1` receipts under
 * `~/.local/state/rules/receipts/`. Neither is an operator file: the lock is created
 * exclusively by the render and removed by it, as `lib/updatelock.js` does for `update`;
 * a receipt is the render's own record. The view and its sidecar are written by
 * `lib/ruleswrite.js` through `protect()` and `lib/atomicwrite.js`, never here.
 */

const path = require('path');
const crypto = require('crypto');
const atomic = require('./atomicwrite.js');

function readText(fs, file) {
  try { return fs.readFileSync(file, 'utf8'); } catch (e) { if (e.code === 'ENOENT') return null; throw e; }
}
function readJson(fs, file) {
  const t = readText(fs, file);
  if (t === null) return null;
  try { return JSON.parse(t); } catch (e) { return { unreadable: true }; }
}
function writeSynced(fs, file, text, mode) {
  const fd = fs.openSync(file, 'w', mode);
  try { fs.writeFileSync(fd, text, 'utf8'); fs.fsyncSync(fd); } finally { fs.closeSync(fd); }
  fs.chmodSync(file, mode);
}

/** The receipt, written whole by the one atomic writer, mode 600. */
function writeReceipt(fs, file, body) {
  fs.mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 });
  atomic.write(file, `${JSON.stringify(body, null, 2)}\n`, { mode: 0o600 });
  // The atomic writer keeps an existing file's mode; a receipt is the render's own record and stays 600.
  fs.chmodSync(file, 0o600);
}

/**
 * Take `<view>.lock`. The lock's content (`{pid, at, token}`) is written to a temporary
 * file first and linked into place, so no reader ever sees an empty lock. A lock whose
 * process is gone is taken over by renaming it aside and checking that the renamed file
 * is the one judged stale; another taker's fresh lock is linked back. Known limit: a
 * reused pid keeps a dead lock alive until that process ends.
 */
function lock(d, file) {
  const token = crypto.randomBytes(8).toString('hex');
  const body = JSON.stringify({ pid: d.pid, at: d.now(), token });
  for (let i = 0; i < 3; i += 1) {
    const tmp = `${file}.${d.pid}-${token}.tmp`;
    writeSynced(d.fs, tmp, body, 0o600);
    try {
      d.fs.linkSync(tmp, file);
      return { held: true, token };
    } catch (e) {
      if (e.code !== 'EEXIST') throw e;
    } finally {
      try { d.fs.unlinkSync(tmp); } catch (e) { /* gone */ }
    }
    const seen = readText(d.fs, file);
    if (seen === null) continue;
    const holder = (() => { try { return JSON.parse(seen); } catch (e) { return null; } })();
    if (holder && Number.isInteger(holder.pid) && d.alive(holder.pid)) return { held: false, holder };
    const aside = `${file}.${d.pid}-${token}.stale`;
    try { d.fs.renameSync(file, aside); } catch (e) { if (e.code === 'ENOENT') continue; throw e; }
    if (readText(d.fs, aside) !== seen) {
      // Someone took the lock between the read and the rename: give theirs back.
      try { d.fs.linkSync(aside, file); } catch (e) { /* a third taker holds it */ }
      try { d.fs.unlinkSync(aside); } catch (e) { /* gone */ }
      return { held: false, holder: null };
    }
    try { d.fs.unlinkSync(aside); } catch (e) { /* gone */ }
  }
  return { held: false, holder: null };
}
/** Release only the lock this run holds. */
function unlock(d, file, token) {
  const holder = readJson(d.fs, file);
  if (!holder || holder.token !== token) return;
  try { d.fs.unlinkSync(file); } catch (e) { if (e.code !== 'ENOENT') throw e; }
}
function lockFree(d, file) {
  const holder = readJson(d.fs, file);
  if (holder === null) return true;
  return !(holder && Number.isInteger(holder.pid) && d.alive(holder.pid));
}

module.exports = { readText, readJson, writeReceipt, lock, unlock, lockFree };
