#!/usr/bin/env node
'use strict';
require('./tmproot.js').isolate(); // B-350: no inherited host config root reaches this suite or its children
// Fixtures for lib/updatemodel.js — the closing line of every install.
//
// The behaviour worth gating is not the wording. It is that the notice REPORTS and never
// writes: `known_marketplaces.json` belongs to the operator and to Claude Code, and a
// launcher that silently flipped somebody's setting to match its own opinion would be the
// same class of act as the two defects that destroyed `~/.claude/CLAUDE.md`. So the module
// reads one file, names what it found, and changes nothing.
//
// The second property: an absent or unreadable file is not an error. A machine with no
// plugins has nothing to report, and failing an install over a missing JSON file would be
// worse than the drift the notice exists to warn about.

const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

const U = require('../lib/updatemodel.js');
const data = require('../skills.json');

let checks = 0;
const failures = [];
function it(name, fn) {
  checks += 1;
  try { fn(); } catch (e) { failures.push(`${name}: ${e.message}`); }
}

const MARKETS = data.skills.map((s) => s.pluginInstall.split('@')[1]);

function tmpHome(known) {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'um-'));
  if (known !== undefined) {
    const dir = path.join(home, '.claude', 'plugins');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'known_marketplaces.json'),
      typeof known === 'string' ? known : JSON.stringify(known));
  }
  return home;
}

it('the notice names the one command that updates the set', () => {
  const out = U.notice('install', { on: [] }).join('\n');
  assert.ok(out.includes(U.FAMILY_LINE), out);
  assert.ok(/npx sshlg-skills@latest update/.test(out), out);
});

it('IT DESCRIBES THE ACTUAL STATE, and gives the reason in either', () => {
  // This asserted "OFF for these packs on purpose" until v1.48.0 made the set
  // update itself — at which point the launcher was telling the operator the
  // opposite of what `config list` said. The claim that survives is the one that
  // was always the point: whatever the state, say WHY there is one command and
  // no member argument, because without the reason a reader treats the setting
  // as arbitrary.
  const on = U.notice('install', { on: [] }, true).join(' ').replace(/\s+/g, ' ');
  const off = U.notice('install', { on: [] }, false).join(' ').replace(/\s+/g, ' ');
  assert.match(on, /updates itself every night and when you go idle/, on);
  assert.match(on, /config set update\.mode notify/, 'no way to stop it');
  assert.match(off, /does not update itself/, off);
  assert.match(off, /`update\.mode` is notify/, off);
  // B-323: the mode is named, and off does not promise the session-start notice it silences.
  const silent = U.notice('install', { on: [] }, 'off').join(' ').replace(/\s+/g, ' ');
  assert.match(silent, /`update\.mode` is off/, silent);
  assert.ok(!/session-start notice/.test(silent), 'off promises a notice it suppresses');
  assert.ok(/session-start notice/.test(U.notice('install', { on: [] }, 'notify').join(' ').replace(/\s+/g, ' ')));
  assert.strictEqual(U.notice('install', { on: [] }, 'auto').join('\n'), U.notice('install', { on: [] }, true).join('\n'));
  for (const out of [on, off]) {
    assert.match(out, /all of them together/, 'the notice does not say the set moves as a set');
    assert.match(out, /no member argument/,
      'the notice does not tie the reason to the launcher rule it comes from');
  }
  // And it must never claim both.
  assert.ok(!/does not update itself/.test(on) && !/updates itself every night/.test(off),
    'the two states share a sentence, so one of them is a lie');
});

it('install says what watches for the next set; update does not repeat it', () => {
  // This asserted the words "Nothing checks for you" until 2026-09-10, when a
  // SessionStart notice made that sentence false. Both of its claims survive:
  // install tells the operator how the next set announces itself, and update does
  // not repeat a line that only matters the first time.
  // Whitespace-normalised: the phrase wraps across two pushed lines, and a
  // needle that reads the raw join fails on the line break rather than on the
  // content — the class this family has filed against itself repeatedly.
  const i = U.notice('install', { on: [] }, true).join(' ').replace(/\s+/g, ' ');
  const u = U.notice('update', { on: [] }, true).join(' ').replace(/\s+/g, ' ');
  assert.ok(/session-start notice/i.test(i) && /nothing needs remembering/i.test(i), i);
  assert.ok(!/Nothing checks for you/.test(i),
    'the notice still claims nothing watches, which a session-start notice contradicts');
  assert.ok(!/session-start notice/i.test(u),
    'update repeats a line that only matters at install time');
});

it('a marketplace with the flag on is NAMED, not summarised', () => {
  // "some marketplaces auto-update" is not actionable; the operator needs the name.
  const out = U.notice('update', { on: ['make-skill', 'super-ux'] }).join('\n');
  assert.ok(/make-skill/.test(out) && /super-ux/.test(out), out);
  assert.ok(/2 of this family's marketplaces/.test(out), out);
});

it('and the notice says it changed nothing', () => {
  // The whole reason this module reads rather than writes.
  const out = U.notice('update', { on: ['make-skill'] }).join('\n');
  assert.ok(/Nothing here changed\s+it/.test(out),
    'the notice does not say it left the setting alone');
  assert.ok(/\/plugin/.test(out), 'the notice does not say where to change it');
});

it('with none on, the notice carries no warning at all', () => {
  const out = U.notice('update', { on: [] }).join('\n');
  assert.ok(!/NOTE:/.test(out), `a clean machine was warned anyway:\n${out}`);
});

it('only this family\'s marketplaces are read — a foreign one is not our business', () => {
  const home = tmpHome({
    'make-skill': { autoUpdate: true },
    'somebody-else': { autoUpdate: true },
    'super-ux': {},
  });
  const r = U.autoUpdateState(home, MARKETS);
  assert.deepStrictEqual(r.on, ['make-skill']);
  assert.strictEqual(r.read, true);
});

it('absent means absent — only `true` counts as on', () => {
  // `claude plugin marketplace add` writes no such key at all, which is the normal state
  // for every pack installed the official way. A missing key is not `false` and not an
  // error; it is simply not on.
  const home = tmpHome({
    'make-skill': {},
    'super-ux': { autoUpdate: false },
    'agent-sync': { autoUpdate: 'true' },
  });
  assert.deepStrictEqual(U.autoUpdateState(home, MARKETS).on, []);
});

it('a missing or corrupt file reports nothing and throws nothing', () => {
  // An install must not fail over its own closing note.
  const empty = U.autoUpdateState(tmpHome(), MARKETS);
  assert.deepStrictEqual(empty.on, []);
  assert.strictEqual(empty.read, false, 'a missing file was reported as read');

  const corrupt = U.autoUpdateState(tmpHome('{ not json'), MARKETS);
  assert.deepStrictEqual(corrupt.on, []);
  assert.strictEqual(corrupt.read, false);
});

it('reading does not write', () => {
  // Asserted rather than assumed: the file is the operator's and Claude Code's.
  const home = tmpHome({ 'make-skill': { autoUpdate: true } });
  const file = path.join(home, '.claude', 'plugins', 'known_marketplaces.json');
  const before = fs.readFileSync(file, 'utf8');
  U.autoUpdateState(home, MARKETS);
  U.notice('update', U.autoUpdateState(home, MARKETS));
  assert.strictEqual(fs.readFileSync(file, 'utf8'), before,
    'the notice rewrote the operator\'s marketplace file');
});

// B-410: on `update.source git` the closing notice named `npx sshlg-skills@latest update`, npm's
// `latest` (1.92.7 while the set was at 1.97.9: B-381), the rollback the PreToolUse hook refuses
// inside Claude Code and nothing refuses in a terminal. The line now follows this machine's source.
it('a git machine is told the tag command, never npm\'s latest (B-410)', () => {
  const S = require('../lib/updatesource.js');
  const git = U.notice('install', { on: [] }, 'auto', S.updateLine({ update: { source: 'git' } }, {})).join('\n');
  assert.ok(git.includes('npx --yes github:ssheleg/sshlg-skills#vX.Y.Z update'), git);
  assert.ok(!/sshlg-skills@latest/.test(git), git);
  assert.match(git, /git ls-remote --tags https:\/\/github\.com\/ssheleg\/sshlg-skills\.git/, git);
  const other = S.updateLine({ update: { source: 'git' } }, { SSHLG_SKILLS_GIT_URL: 'https://forge.example/o/r.git' });
  assert.strictEqual(other.line, 'npx --yes git+https://forge.example/o/r.git#vX.Y.Z update');
  const npm = U.notice('install', { on: [] }, 'auto', S.updateLine({}, {})).join('\n');
  assert.strictEqual(npm, U.notice('install', { on: [] }, 'auto').join('\n'), 'npm machines keep the old notice');
  assert.ok(npm.includes(U.FAMILY_LINE), npm);
});

if (failures.length) {
  failures.forEach((f) => console.log(`FAIL: ${f}`));
  console.log(`${failures.length} failure(s) out of ${checks} checks`);
  process.exit(1);
}
console.log(`OK (${checks} checks)`);
