'use strict';
// B-381: publish one tagged hub release to npm without GitHub Actions.
//
// Order 722 (2026-12-02) made Forgejo the primary and switched GitHub Actions off, so
// `release.yml`'s `publish` job (OIDC trusted publishing) no longer runs, and npm's trusted
// publishing accepts no Forgejo runner. The route that remains is a local publish with a
// granular npm token held in Project Observatory's vault (slot `sshlg-skills/prod/NPM_TOKEN`)
// and handed to `npm publish` by `use_secret.py run --vault-only`, which removes the value from
// everything the child prints. This module decides; `scripts/publish-npm.js` moves bytes.
//
// The token reaches npm through a throwaway userconfig whose only line names the variable
// (`${NPM_TOKEN}`), which npm expands at read time: the value is in no file, no argv and no log.

const SEMVER_TAG = /^v(\d+\.\d+\.\d+)$/;
const REGISTRY = 'https://registry.npmjs.org/';
const VAULT = { project: 'sshlg-skills', env: 'prod', name: 'NPM_TOKEN' };

/**
 * Refusals for publishing `facts.tag`, each with its remedy. An empty list means go.
 * facts: { tag, tagType ('tag' | 'commit' | null), tagCommit, head, dirty, pkgName,
 *          pkgVersion, changelogSection (bool) }
 */
function preflight(facts) {
  const out = [];
  const m = SEMVER_TAG.exec(facts.tag || '');
  if (!m) return [`"${facts.tag}" is not a vX.Y.Z tag. Remedy: name the release tag, e.g. v1.97.0`];
  if (!facts.tagType) out.push(`tag ${facts.tag} does not exist here. Remedy: git fetch origin --tags, or cut it with scripts/tag.sh ${facts.tag} --push`);
  else if (facts.tagType !== 'tag') out.push(`tag ${facts.tag} is a ${facts.tagType}, not an annotated tag (B-93). Remedy: scripts/tag.sh ${facts.tag}`);
  if (facts.tagCommit && facts.head && facts.tagCommit !== facts.head) {
    out.push(`HEAD ${facts.head.slice(0, 12)} is not the commit ${facts.tag} names (${facts.tagCommit.slice(0, 12)}). Remedy: git checkout --detach ${facts.tag} in a clean worktree`);
  }
  if (facts.dirty) out.push('the working tree has changes; npm pack would ship them. Remedy: publish from a clean checkout of the tag');
  if (facts.pkgName !== VAULT.project) out.push(`package.json names "${facts.pkgName}", not ${VAULT.project}. Remedy: run from the hub checkout`);
  if (facts.pkgVersion !== m[1]) out.push(`package.json version ${facts.pkgVersion} does not match ${facts.tag}. Remedy: publish the tag whose commit carries ${facts.pkgVersion}`);
  if (!facts.changelogSection) out.push(`CHANGELOG.md has no "## v${m[1]}" section. Remedy: the release PR adds it before the tag`);
  return out;
}

/** The throwaway userconfig: the registry and a variable reference, never a value. */
function userconfig() {
  return `registry=${REGISTRY}\n//registry.npmjs.org/:_authToken=\${${VAULT.name}}\n`;
}

/** argv for the vault-only publish of one tarball. */
function publishCommand(useSecret, tarball, distTag = 'latest') {
  return ['python3', useSecret, 'run', '--vault-only', '--env', VAULT.env, VAULT.project, VAULT.name, '--',
    'npm', 'publish', tarball, '--access', 'public', '--tag', distTag];
}

/** Name a failed publish by its cause, so the remedy is the right one. */
function classifyFailure(output) {
  const s = String(output || '');
  if (/\bEOTP\b|one-time password|two-factor/i.test(s)) {
    return { code: 'needs-2fa-bypass', remedy: 'the token does not bypass two-factor authentication: the owner issues a granular token with "Bypass two-factor authentication" ticked and stores it in the vault slot' };
  }
  if (/not in the vault|no vault slot|is not in the vault/i.test(s)) {
    return { code: 'no-token', remedy: `the vault holds no ${VAULT.project}/${VAULT.env}/${VAULT.name}: the owner issues the token and stores it there (human gate)` };
  }
  if (/\bE401\b|\bENEEDAUTH\b|Unable to authenticate|need auth/i.test(s)) {
    return { code: 'auth-refused', remedy: 'npm refused the token (expired, revoked or wrong account): rotate the vault slot with a fresh granular token' };
  }
  if (/\bE403\b/.test(s) && /previously published|cannot publish over/i.test(s)) {
    return { code: 'already-published', remedy: 'this version is on the registry already; nothing to publish' };
  }
  if (/\bE403\b/.test(s)) {
    return { code: 'forbidden', remedy: 'the token has no write access to sshlg-skills: re-issue it with read and write on this package' };
  }
  return { code: 'unknown', remedy: 'read the npm output above; nothing was retried' };
}

/** Compare two x.y.z versions: negative, zero or positive. */
function compareVersions(a, b) {
  const pa = String(a).split('.').map(Number), pb = String(b).split('.').map(Number);
  for (let i = 0; i < 3; i++) if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) - (pb[i] || 0);
  return 0;
}

module.exports = { preflight, userconfig, publishCommand, classifyFailure, compareVersions, VAULT, REGISTRY, SEMVER_TAG };
