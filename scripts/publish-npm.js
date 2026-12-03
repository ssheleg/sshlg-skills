#!/usr/bin/env node
'use strict';
// node scripts/publish-npm.js vX.Y.Z [--dry-run]   (B-381)
//
// Publishes the hub's tagged release to npm from this machine, the route that works without
// GitHub Actions (order 722). Run it in a clean checkout of the annotated tag. It refuses a
// lightweight or missing tag, a HEAD that is not the tag's commit, a dirty tree, a version or
// CHANGELOG that does not match; runs `test/validate.py`; packs; publishes through
// `use_secret.py run --vault-only` with the token from the vault slot sshlg-skills/prod/NPM_TOKEN
// (never read, printed or written here); then waits until the registry SERVES the version and
// reports the `latest` dist-tag. `--dry-run` stops after the pack and prints the tarball's
// shasum. Exit 0 published (or already on the registry), 1 refused or failed, 2 usage.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const P = require('../lib/npmpublish');

const ROOT = path.resolve(__dirname, '..');
const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const rest = args.filter(a => a !== '--dry-run');
if (rest.length !== 1) {
  console.error('usage: node scripts/publish-npm.js vX.Y.Z [--dry-run]');
  process.exit(2);
}
const tag = rest[0];

function sh(cmd, argv, opts = {}) {
  const r = spawnSync(cmd, argv, { cwd: ROOT, encoding: 'utf8', ...opts });
  return { status: r.status, out: `${r.stdout || ''}`.trim(), err: `${r.stderr || ''}`.trim(), error: r.error };
}
function git(...a) { const r = sh('git', a); return r.status === 0 ? r.out : null; }
function fail(msg) { console.error(`publish-npm: ${msg}`); process.exit(1); }

const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
const version = (P.SEMVER_TAG.exec(tag) || [])[1];
const facts = {
  tag,
  tagType: git('cat-file', '-t', `refs/tags/${tag}`),
  tagCommit: git('rev-parse', `${tag}^{commit}`),
  head: git('rev-parse', 'HEAD'),
  dirty: (git('status', '--porcelain') || '') !== '',
  pkgName: pkg.name,
  pkgVersion: pkg.version,
  changelogSection: version
    ? new RegExp(`^## v${version.replace(/\./g, '\\.')}([^0-9]|$)`, 'm').test(fs.readFileSync(path.join(ROOT, 'CHANGELOG.md'), 'utf8'))
    : false,
};
const refusals = P.preflight(facts);
if (refusals.length) fail(`refused:\n- ${refusals.join('\n- ')}`);

const served = sh('npm', ['view', `${pkg.name}@${version}`, 'version']);
if (served.status === 0 && served.out === version) {
  const latest = sh('npm', ['view', pkg.name, 'dist-tags.latest']).out;
  console.log(JSON.stringify({ ok: true, tag, version, published: false, reason: 'already on the registry', latest }));
  process.exit(0);
}
const latestBefore = sh('npm', ['view', pkg.name, 'dist-tags.latest']).out || null;
if (latestBefore && P.compareVersions(version, latestBefore) < 0) {
  fail(`npm latest is ${latestBefore}, newer than ${version}; publishing would move latest back. Publish the newest tag instead`);
}

const v = sh('python3', ['test/validate.py']);
if (v.status !== 0) fail(`test/validate.py exit ${v.status}:\n${(v.out + '\n' + v.err).split('\n').slice(-20).join('\n')}`);

const work = fs.mkdtempSync(path.join(os.tmpdir(), 'publish-npm-'));
fs.chmodSync(work, 0o700);
let code = 1;
try {
  code = publishFrom(work);
} catch (e) {
  console.error(`publish-npm: ${e.message}`);
} finally {
  // process.exit skips a finally, so the run returns its code here and exits after cleanup.
  fs.rmSync(work, { recursive: true, force: true });
}
process.exit(code);

function publishFrom(work) {
  const packed = sh('npm', ['pack', '--json', '--pack-destination', work]);
  if (packed.status !== 0) throw new Error(`npm pack exit ${packed.status}: ${packed.err.split('\n').slice(-5).join('\n')}`);
  const meta = JSON.parse(packed.out)[0];
  const tarball = path.join(work, meta.filename);
  const pack = { file: meta.filename, shasum: meta.shasum, integrity: meta.integrity, files: meta.entryCount };
  if (meta.version !== version) throw new Error(`npm pack produced ${meta.version}, not ${version}`);
  if (dryRun) {
    console.log(JSON.stringify({ ok: true, tag, version, dryRun: true, pack, latestBefore }));
    return 0;
  }

  const userconfig = path.join(work, 'npmrc');
  fs.writeFileSync(userconfig, P.userconfig(), { mode: 0o600 });
  const tools = process.env.OBSERVATORY_TOOLS
    || path.join(sh('project-observatory', ['full-path']).out, 'tools');
  const useSecret = path.join(tools, 'use_secret.py');
  if (!fs.existsSync(useSecret)) throw new Error(`Observatory's use_secret.py not found at ${useSecret}. Remedy: install Project Observatory, or set OBSERVATORY_TOOLS`);
  const [cmd, ...argv] = P.publishCommand(useSecret, tarball);
  const pub = spawnSync(cmd, argv, {
    cwd: work, encoding: 'utf8',
    env: { ...process.env, OBSERVATORY_VAULT_ONLY: '1', NPM_CONFIG_USERCONFIG: userconfig },
  });
  const output = `${pub.stdout || ''}${pub.stderr || ''}`;
  process.stdout.write(output);
  if (pub.status !== 0) {
    const why = P.classifyFailure(output);
    console.log(JSON.stringify({ ok: false, tag, version, pack, failure: why.code, remedy: why.remedy }));
    return 1;
  }

  // Published is a claim until the registry serves it (release.yml's lesson: ten minutes,
  // and ask for the VERSION, not the dist-tag).
  let seen = false;
  for (let i = 0; i < 60 && !seen; i++) {
    const r = sh('npm', ['view', `${pkg.name}@${version}`, 'version']);
    seen = r.status === 0 && r.out === version;
    if (!seen) spawnSync('sleep', ['10']);
  }
  const latest = sh('npm', ['view', pkg.name, 'dist-tags.latest']).out || null;
  console.log(JSON.stringify({ ok: seen, tag, version, published: true, served: seen, latest, latestBefore, pack }));
  return seen ? 0 : 1;
}
