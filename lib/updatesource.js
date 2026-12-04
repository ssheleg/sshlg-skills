'use strict';
/**
 * Where the updater reads the newest set, what it runs to install it, and the refusal of an
 * update command that would roll the machine back (1.97.7).
 *
 * Why there is a second source. npm's `latest` stayed at 1.92.7 from 2026-11-28: the hosted
 * release job cannot start (the account's billing lock) and a publish from a machine needs the
 * owner's two-factor code (B-381). The tags kept moving (1.93.0 to 1.96.0), so a machine set up
 * from a tag ran a newer launcher than npm offered, and `npx --yes sshlg-skills@latest update`,
 * the command the operator rules name, installed 1.92.7 over it: measured on the MacBook,
 * `~/.sshlg-skills/runtime/package.json` rewritten to 1.92.7 on 2026-12-01 at 12:57 local.
 *
 * `update.source` (config.json, `npx sshlg-skills config set update.source git|npm`):
 * - `npm` (the default, every launcher before 1.97.7): `npm view sshlg-skills version`, then
 *   `npx --yes sshlg-skills@latest update`.
 * - `git`: `git ls-remote --tags --refs <url> 'v*'`, the highest `vX.Y.Z`, then
 *   `npx --yes github:ssheleg/sshlg-skills#vX.Y.Z update` (`git+<url>#vX.Y.Z` for another
 *   repository, `SSHLG_SKILLS_GIT_URL`). The tag is the release: the package has no build step
 *   and `skills.json` and `claude-plugin-pins.json` are committed, so the tag's tree is the set.
 *   No `--registry` is passed: npx exports it to the launcher's environment
 *   (`npm_config_registry`), and the launcher's own `npx skills@1.7.2` would then ask that
 *   registry for a package it does not hold.
 *
 * Pure: no process, file or network here. The callers (`updateprobe.js`, `updaterun.js`, the
 * `PreToolUse` hook) run the commands and read the files.
 */

const SOURCES = ['npm', 'git'];
const DEFAULT_GIT_URL = 'https://github.com/ssheleg/sshlg-skills.git';
const GITHUB = /^https:\/\/github\.com\/([^/]+)\/([^/]+?)(?:\.git)?$/;

function sourceOf(config) {
  const u = (config && config.update) || {};
  return SOURCES.includes(u.source) ? u.source : 'npm';
}

function gitUrl(env) {
  const v = env && env.SSHLG_SKILLS_GIT_URL;
  return typeof v === 'string' && v.trim() ? v.trim() : DEFAULT_GIT_URL;
}

const VERSION = /^(\d+)\.(\d+)\.(\d+)$/;
function parts(v) {
  const m = VERSION.exec(String(v == null ? '' : v).trim());
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
}
function cmp(a, b) {
  for (let i = 0; i < 3; i += 1) if (a[i] !== b[i]) return a[i] - b[i];
  return 0;
}
/** Negative when `a` is older than `b`; null when either does not parse. */
function older(a, b) {
  const x = parts(a); const y = parts(b);
  return x && y ? cmp(x, y) < 0 : null;
}

/** The highest `vX.Y.Z` in `git ls-remote --tags` output, as `X.Y.Z`; null when there is none. */
function latestFromTags(text) {
  let best = null;
  for (const line of String(text || '').split('\n')) {
    const m = /\trefs\/tags\/v(\d+\.\d+\.\d+)$/.exec(line.trim().replace(/\s+/, '\t'));
    if (!m) continue;
    if (!best || cmp(parts(m[1]), parts(best)) > 0) best = m[1];
  }
  return best;
}

/** The command that answers the newest version, and how to read its output. */
function probe(config, env) {
  if (sourceOf(config) === 'git') {
    return { cmd: 'git', args: ['ls-remote', '--tags', '--refs', gitUrl(env), 'v*'], parse: latestFromTags };
  }
  return { cmd: 'npm', args: ['view', 'sshlg-skills', 'version'], parse: (s) => String(s || '').trim() || null };
}

/** The package spec `npx --yes <spec> update` runs; null when git has no version to pin. */
function installSpec(config, version, env) {
  if (sourceOf(config) !== 'git') return 'sshlg-skills@latest';
  if (!parts(version)) return null;
  const url = gitUrl(env);
  const gh = GITHUB.exec(url);
  return gh ? `github:${gh[1]}/${gh[2]}#v${version}` : `git+${url}#v${version}`;
}

/**
 * The command the install's closing notice names for the next set (B-410). npm machines keep
 * `npx sshlg-skills@latest update`; a git machine gets the tag form with `vX.Y.Z` to fill in,
 * and a note that names where the tags are listed, because npm's `latest` can be an older set.
 */
function updateLine(config, env) {
  if (sourceOf(config) !== 'git') return { line: 'npx sshlg-skills@latest update', note: null };
  const url = gitUrl(env);
  const gh = GITHUB.exec(url);
  return {
    line: `npx --yes ${gh ? `github:${gh[1]}/${gh[2]}` : `git+${url}`}#vX.Y.Z update`,
    note: `vX.Y.Z: the newest release tag (\`git ls-remote --tags ${url}\`); npm's \`latest\` can be an older set.`,
  };
}

/**
 * The npm-registry update a command runs, or null. Recognised: `npx [flags] sshlg-skills[@v]
 * update` and `npm exec [flags] sshlg-skills[@v] [--] update`, anywhere in the executable part.
 * Returns the requested version: `latest` for a bare name or `@latest`, else the pinned one.
 */
function npmUpdate(executable) {
  const re = /(?:^|[\s;&|(])(?:npx|npm\s+exec)((?:\s+-{1,2}[\w-]+(?:=\S+)?)*)\s+sshlg-skills(?:@(\S+))?(?:\s+--)?\s+update(?=$|[\s;&|)])/m;
  const m = re.exec(executable);
  if (!m) return null;
  return m[2] && m[2] !== 'latest' ? m[2] : 'latest';
}

/**
 * The refusal of an update that would install an older set than the one installed, or null.
 * `installed` is the version of the runtime the hook runs from; `latest` is the cached answer of
 * this machine's source (`state.json` `updateCheck.latest`). Refused:
 * - on a `git` machine, any update from the npm registry at `latest` (npm is not where this
 *   machine's releases are), and a pinned version older than the installed one;
 * - on an `npm` machine, `latest` when the cached npm answer is older than the installed
 *   version, and a pinned version older than the installed one.
 * Unknown versions refuse nothing on an `npm` machine: a refusal from a guess is how a hook gets
 * switched off.
 */
function rollback(command, { config, installed, latest, executablePart }) {
  const executable = executablePart ? executablePart(String(command || '')) : String(command || '');
  const wanted = npmUpdate(executable);
  if (!wanted) return null;
  const git = sourceOf(config) === 'git';
  // The remedy installs the newer of what is installed and what this machine's source answered.
  const known = [installed, latest].filter(parts);
  const target = known.length ? known.reduce((a, b) => (older(a, b) ? b : a)) : null;
  const remedy = parts(target)
    ? `npx --yes ${installSpec({ update: { source: 'git' } }, target, {})} update`
    : `the newest tag of \`git ls-remote --tags ${DEFAULT_GIT_URL} 'v*'\`, run as \`npx --yes github:ssheleg/sshlg-skills#v<version> update\``;
  if (wanted !== 'latest') {
    return older(wanted, installed) === true
      ? { reason: `sshlg-skills@${wanted} is older than the installed ${installed}; the update would roll this machine back`, remedy }
      : null;
  }
  if (git) {
    return { reason: 'this machine has update.source git: its releases are git tags, and npm\'s `latest` can be an older set', remedy };
  }
  return older(latest, installed) === true
    ? { reason: `npm's latest is ${latest} and ${installed} is installed; \`sshlg-skills@latest update\` would roll this machine back to ${latest}`, remedy }
    : null;
}

/**
 * A tag the primary forge holds before the install source does (B-408, 1.97.9). Releases are
 * tagged on Forgejo first (order 722) and reach GitHub, where `npx github:` installs from, when
 * the mirror runs; the members' commits travel the same way, so a set is installable only once
 * the mirror carries it. The unattended runner therefore asks the install source for the exact
 * tag, waits for the mirror up to `mirrorWaitMs`, and fails by name rather than run an `npx`
 * that cannot resolve. Reading the tag from Forgejo instead was not chosen: the launcher then
 * installs member commits from GitHub, which lag by the same mirror.
 */
function tagOn(text, version) {
  if (!parts(version)) return false;
  const want = `refs/tags/v${String(version).trim()}`;
  return String(text || '').split('\n').some((l) => l.trim().split(/\s+/)[1] === want);
}

const MIRROR_WAIT_MS = 10 * 60 * 1000;
/** How long the runner waits for the install source to list the tag: `SSHLG_SKILLS_MIRROR_WAIT_S`, 0 for none. */
function mirrorWaitMs(env) {
  const v = env && env.SSHLG_SKILLS_MIRROR_WAIT_S;
  if (v === undefined || v === null || String(v).trim() === '') return MIRROR_WAIT_MS;
  const s = Number(String(v).trim());
  return Number.isFinite(s) && s >= 0 ? Math.round(s * 1000) : MIRROR_WAIT_MS;
}

/** The error for a tag the install source does not list: the tag, the source, its newest tag, the wait. */
function missingTag({ version, url: raw, newest, waitedMs }) {
  const url = String(raw || '').replace(/(\b[a-z][a-z0-9+.-]*:\/\/)[^/\s@]+@/gi, '$1***@');
  const there = newest ? `its newest release tag is v${newest}` : 'it lists no release tag';
  const waited = waitedMs > 0 ? `, after a wait of ${Math.round(waitedMs / 60000) || 1} min for the mirror` : '';
  return `sshlg-skills v${version} is not on ${url} (${there})${waited}; nothing was installed. `
    + 'The release is tagged on the primary forge first and reaches this source when the mirror runs; '
    + `the next run tries again, or now: \`npx --yes ${installSpec({ update: { source: 'git' } }, version, { SSHLG_SKILLS_GIT_URL: url })} update\` once the tag is there.`;
}

/** The last error line of a failed install, credentials in URLs masked, at most 300 characters; null for none. */
function failureReason(text) {
  const lines = String(text || '').split('\n').map((l) => l.trim()).filter(Boolean);
  if (!lines.length) return null;
  const pick = [...lines].reverse().find((l) => /error|fatal|refus|denied|not found|failed/i.test(l)) || lines[lines.length - 1];
  const clean = pick.replace(/(\b[a-z][a-z0-9+.-]*:\/\/)[^/\s@]+@/gi, '$1***@');
  return clean.length > 300 ? `${clean.slice(0, 297)}...` : clean;
}

module.exports = { SOURCES, DEFAULT_GIT_URL, sourceOf, gitUrl, latestFromTags, probe, installSpec, updateLine, npmUpdate, rollback,
  tagOn, MIRROR_WAIT_MS, mirrorWaitMs, missingTag, failureReason };
