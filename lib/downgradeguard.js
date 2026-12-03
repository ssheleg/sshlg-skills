'use strict';
/**
 * B-397: `install` and `update` never move a machine back to an older set by accident.
 *
 * On 2026-12-03 at 12:59 UTC `npx --yes sshlg-skills@latest update` ran in a Studio space while
 * npm's `latest` was the stale 1.92.7 and the space already held launcher 1.97.1 in
 * `~/.sshlg-skills/launcher/`. The run installed what 1.92.7 pins, so task-pipeline, super-ux
 * and agent-sync went back to older versions. `@latest` means "what npm holds", which is not
 * "the newest this machine has seen".
 *
 * Before an install or update does anything (before the launcher copies itself, which also
 * prunes older copies), this compares the running package with two local facts:
 *
 *   1. the newest COMPLETE launcher copy in `~/.sshlg-skills/launcher/<version>-<digest>`
 *      (a copy without `.complete`, or a `.tmp` copy in progress, is not evidence);
 *   2. the user-scope Claude Code plugin versions in `installed_plugins.json` for each member
 *      this package pins (a project or local record belongs to that project and is not read).
 *
 * Anything newer refuses the run with DOWNGRADE_EXIT and names what is newer, where it is, and
 * the newer launcher's own route. `--allow-downgrade` keeps the old behaviour for a deliberate
 * rollback and still names what it moves back. No network is read: the answer is the same with
 * the registry unreachable. A version that does not parse is reported as unread, never counted
 * as newer or older.
 *
 * `decide` and `report` are pure; `read` is the only filesystem access and swallows what it
 * cannot read (absence is no evidence, and the guard must not break a first install).
 */
const fs = require('fs');
const path = require('path');
const { parseVersion, compare } = require('./updatecheck.js');

/** Exit status of a refused run: distinct from 1 (failed), 2 (usage) and 75 (lock busy). */
const DOWNGRADE_EXIT = 3;

/** `<X.Y.Z>-<hex digest>` as `selfcopy.stableCopy` names a copy; anything else is null. */
function parseLauncherName(name) {
  const m = /^(\d+\.\d+\.\d+)-([0-9a-f]+)$/.exec(String(name || ''));
  return m ? { version: m[1], digest: m[2] } : null;
}

function launcherBase(home) { return path.join(home, '.sshlg-skills', 'launcher'); }
function registryFile(claudeRoot) { return path.join(claudeRoot, 'plugins', 'installed_plugins.json'); }

/** The complete launcher copies and the installed plugin records of this machine. */
function read({ home, claudeRoot }) {
  const base = launcherBase(home);
  const launchers = [];
  let names = [];
  try { names = fs.readdirSync(base); } catch (_) { /* no launcher folder: no evidence */ }
  for (const name of names) {
    const parsed = parseLauncherName(name);
    if (!parsed) continue;
    const dir = path.join(base, name);
    if (!fs.existsSync(path.join(dir, '.complete'))) continue;
    launchers.push({ name, dir, version: parsed.version });
  }
  let installed = {};
  try {
    const reg = JSON.parse(fs.readFileSync(registryFile(claudeRoot), 'utf8'));
    if (reg && typeof reg.plugins === 'object' && reg.plugins) installed = reg.plugins;
  } catch (_) { /* unreadable registry: no evidence */ }
  return { launchers, installed, registry: registryFile(claudeRoot) };
}

/**
 * The decision. `newer` lists every local fact newer than this package; `refuse` is true when
 * any exists and `allow` is false; `route` is the newest newer launcher's entry, or null.
 */
function decide({ self, launchers, installed, registry, pins, allow }) {
  const newer = [];
  const unread = [];
  if (!parseVersion(self)) unread.push(`this package's version (${self})`);
  let best = null;
  for (const l of launchers || []) {
    const c = compare(self, l.version);
    if (c === 'unknown') { unread.push(`launcher ${l.name}`); continue; }
    if (c === 'behind' && (!best || compare(best.version, l.version) === 'behind')) best = l;
  }
  if (best) newer.push({ kind: 'launcher', name: best.name, version: best.version, offered: self, where: best.dir });
  for (const pin of pins || []) {
    if (!pin || !pin.pluginInstall) continue;
    const records = (installed || {})[pin.pluginInstall] || [];
    for (const r of Array.isArray(records) ? records : []) {
      if (!r || (r.scope && r.scope !== 'user')) continue;
      const c = compare(pin.version, r.version);
      if (c === 'unknown') { unread.push(`plugin ${pin.name} (${r.version})`); continue; }
      if (c === 'behind') {
        newer.push({ kind: 'plugin', name: pin.name, version: r.version, offered: pin.version,
          where: `${registry || 'installed_plugins.json'} (${pin.pluginInstall}, user scope)` });
      }
    }
  }
  const route = best ? `node "${path.join(best.dir, 'bin', 'sshlg-skills.js')}"` : null;
  return { self, newer, unread, route, allowed: Boolean(allow) && newer.length > 0, refuse: !allow && newer.length > 0 };
}

/** The lines a person or an agent reads; empty when there is nothing to say. */
function report(d, { cmd = 'update', self } = {}) {
  const v = self || d.self;
  if (!d.newer.length) return [];
  const lines = [];
  lines.push(d.refuse
    ? `  refused: ${cmd} would move this machine back to an older set. This package is ${v}; newer here:`
    : `  --allow-downgrade: a deliberate rollback to ${v}. Moving back from:`);
  for (const x of d.newer) {
    lines.push(x.kind === 'launcher'
      ? `    - launcher ${x.version} at ${x.where}`
      : `    - ${x.name} ${x.version} installed (this package pins ${x.offered}), ${x.where}`);
  }
  if (!d.refuse) return lines;
  if (d.route) lines.push(`  Run the newer launcher instead: ${d.route} ${cmd}`);
  else lines.push('  Run update from a release at least as new as the versions above (a checkout of its tag: node bin/sshlg-skills.js update).');
  lines.push('  npm\'s `latest` can lag the released tags; `@latest` is what npm holds, not the newest set.');
  lines.push(`  A deliberate rollback: add --allow-downgrade. Nothing was changed (exit ${DOWNGRADE_EXIT}).`);
  return lines;
}

/** Read this package and this machine, then decide. */
function check({ root, home, claudeRoot, allow }) {
  const self = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).version;
  let pins = [];
  try { pins = JSON.parse(fs.readFileSync(path.join(root, 'claude-plugin-pins.json'), 'utf8')).members || []; }
  catch (_) { /* a package without plugin pins compares launchers only */ }
  const d = decide({ self, ...read({ home, claudeRoot }), pins, allow });
  d.pins = pins;
  return d;
}

module.exports = { DOWNGRADE_EXIT, parseLauncherName, read, decide, report, check, launcherBase };
