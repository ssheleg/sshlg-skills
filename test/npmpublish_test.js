'use strict';
require('./tmproot.js').isolate(); // B-350: no inherited host config root reaches this suite or its children
// B-381: the local npm publish route (scripts/publish-npm.js, lib/npmpublish.js). The pure
// decisions run here in full; the script runs against a fixture repository for every refusal
// that comes before the network, so no case reads the registry or the vault.
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const P = require('../lib/npmpublish');

let cases = 0;
function test(name, fn) { fn(); cases++; console.log(`ok ${name}`); }

const GOOD = {
  tag: 'v1.97.0', tagType: 'tag', tagCommit: 'a'.repeat(40), head: 'a'.repeat(40), dirty: false,
  pkgName: 'sshlg-skills', pkgVersion: '1.97.0', changelogSection: true,
};

test('preflight: a clean annotated tag at HEAD with matching version and CHANGELOG passes', () => {
  assert.deepStrictEqual(P.preflight(GOOD), []);
});
test('preflight: a lightweight tag is refused (B-93)', () => {
  const r = P.preflight({ ...GOOD, tagType: 'commit' });
  assert.strictEqual(r.length, 1); assert.match(r[0], /not an annotated tag/);
});
test('preflight: a missing tag is refused with the fetch remedy', () => {
  assert.match(P.preflight({ ...GOOD, tagType: null, tagCommit: null }).join('\n'), /does not exist here/);
});
test('preflight: HEAD off the tag commit is refused', () => {
  assert.match(P.preflight({ ...GOOD, head: 'b'.repeat(40) }).join('\n'), /is not the commit v1\.97\.0 names/);
});
test('preflight: a dirty tree is refused', () => {
  assert.match(P.preflight({ ...GOOD, dirty: true }).join('\n'), /working tree has changes/);
});
test('preflight: a version that differs from the tag is refused', () => {
  assert.match(P.preflight({ ...GOOD, pkgVersion: '1.96.0' }).join('\n'), /does not match v1\.97\.0/);
});
test('preflight: another package is refused', () => {
  assert.match(P.preflight({ ...GOOD, pkgName: 'other' }).join('\n'), /not sshlg-skills/);
});
test('preflight: no CHANGELOG section is refused', () => {
  assert.match(P.preflight({ ...GOOD, changelogSection: false }).join('\n'), /no "## v1\.97\.0" section/);
});
test('preflight: a non-semver tag stops at once', () => {
  const r = P.preflight({ ...GOOD, tag: 'latest' });
  assert.strictEqual(r.length, 1); assert.match(r[0], /not a vX\.Y\.Z tag/);
});

test('userconfig names the variable and carries no value', () => {
  const c = P.userconfig();
  assert.match(c, /^\/\/registry\.npmjs\.org\/:_authToken=\$\{NPM_TOKEN\}$/m);
  assert.match(c, /^registry=https:\/\/registry\.npmjs\.org\/$/m);
  assert.strictEqual(c.split('\n').filter(Boolean).length, 2);
});
test('publishCommand is vault-only, names the slot, and publishes the tarball publicly as latest', () => {
  const a = P.publishCommand('/t/use_secret.py', '/w/sshlg-skills-1.97.0.tgz');
  assert.deepStrictEqual(a.slice(0, 9), ['python3', '/t/use_secret.py', 'run', '--vault-only', '--env', 'prod', 'sshlg-skills', 'NPM_TOKEN', '--']);
  assert.deepStrictEqual(a.slice(9), ['npm', 'publish', '/w/sshlg-skills-1.97.0.tgz', '--access', 'public', '--tag', 'latest']);
});

test('classifyFailure names each cause apart', () => {
  const codes = [
    'npm error code EOTP\nnpm error This operation requires a one-time password',
    'NPM_TOKEN is not in the vault under projects/sshlg-skills/{prod}',
    'npm error code E401\nnpm error Unable to authenticate',
    'npm error code E403\nnpm error You cannot publish over the previously published versions: 1.97.0.',
    'npm error code E403\nnpm error 403 Forbidden - PUT https://registry.npmjs.org/sshlg-skills',
    'something else entirely',
  ].map(s => P.classifyFailure(s).code);
  assert.deepStrictEqual(codes, ['needs-2fa-bypass', 'no-token', 'auth-refused', 'already-published', 'forbidden', 'unknown']);
  assert.strictEqual(new Set(codes).size, codes.length);
});
test('compareVersions orders numerically, not lexically', () => {
  assert.ok(P.compareVersions('1.97.0', '1.92.7') > 0);
  assert.ok(P.compareVersions('1.100.0', '1.99.9') > 0);
  assert.ok(P.compareVersions('1.92.7', '1.97.0') < 0);
  assert.strictEqual(P.compareVersions('1.97.0', '1.97.0'), 0);
});

// The script, against a fixture repository: each refusal before the network.
const base = fs.mkdtempSync(path.join(os.tmpdir(), 'npmpublish-test-'));
const env = { ...process.env, GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: path.join(base, 'no-global') };
function git(cwd, a) { const r = spawnSync('git', a, { cwd, encoding: 'utf8', env }); assert.strictEqual(r.status, 0, r.stderr); return r.stdout.trim(); }
function fixture(name, { version = '1.97.0', changelog = true } = {}) {
  const repo = path.join(base, name);
  fs.mkdirSync(path.join(repo, 'scripts'), { recursive: true });
  fs.mkdirSync(path.join(repo, 'lib'), { recursive: true });
  fs.copyFileSync(path.join(__dirname, '..', 'scripts', 'publish-npm.js'), path.join(repo, 'scripts', 'publish-npm.js'));
  fs.copyFileSync(path.join(__dirname, '..', 'lib', 'npmpublish.js'), path.join(repo, 'lib', 'npmpublish.js'));
  fs.writeFileSync(path.join(repo, 'package.json'), JSON.stringify({ name: 'sshlg-skills', version }) + '\n');
  fs.writeFileSync(path.join(repo, 'CHANGELOG.md'), changelog ? `## v${version} (2026-12-03): fixture\n\n- x\n` : '# none\n');
  git(repo, ['init', '-q', '-b', 'main']);
  git(repo, ['config', 'user.name', 'Fixture']); git(repo, ['config', 'user.email', 'fixture@example.invalid']);
  git(repo, ['add', '-A']); git(repo, ['commit', '-q', '-m', 'release']);
  return repo;
}
function run(repo, ...a) {
  // PATH without npm would not matter: every case below refuses before npm is called.
  return spawnSync(process.execPath, [path.join(repo, 'scripts', 'publish-npm.js'), ...a], { cwd: repo, encoding: 'utf8', env });
}

try {
  test('script: no tag argument is a usage error (exit 2)', () => {
    const r = run(fixture('usage'));
    assert.strictEqual(r.status, 2); assert.match(r.stderr, /usage:/);
  });
  test('script: a lightweight tag is refused before the network (exit 1)', () => {
    const repo = fixture('light');
    git(repo, ['tag', 'v1.97.0']);
    const r = run(repo, 'v1.97.0');
    assert.strictEqual(r.status, 1); assert.match(r.stderr, /not an annotated tag/);
  });
  test('script: a dirty tree at an annotated tag is refused', () => {
    const repo = fixture('dirty');
    git(repo, ['tag', '-a', '-m', 'v1.97.0', 'v1.97.0']);
    fs.writeFileSync(path.join(repo, 'stray.txt'), 'x');
    const r = run(repo, 'v1.97.0');
    assert.strictEqual(r.status, 1); assert.match(r.stderr, /working tree has changes/);
  });
  test('script: a tag whose package.json carries another version is refused', () => {
    const repo = fixture('mismatch', { version: '1.96.0', changelog: true });
    git(repo, ['tag', '-a', '-m', 'v1.97.0', 'v1.97.0']);
    const r = run(repo, 'v1.97.0');
    assert.strictEqual(r.status, 1); assert.match(r.stderr, /version 1\.96\.0 does not match v1\.97\.0/);
  });
} finally {
  fs.rmSync(base, { recursive: true, force: true });
}
console.log(`PASS: npm publish route — ${cases} cases`);
