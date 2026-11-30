#!/usr/bin/env node
'use strict';
require('./tmproot.js').isolate(); // B-350: no inherited host config root reaches this suite or its children
// Fixtures for lib/runnercheck.js: `audit runner <id>`, the per-runner load check (B-371, ST-16).
//
// The module is pure, so each verdict is decided here from listings with no HOME: every
// member loads; a missing member skill is red; an isolated Codex home is named, not red;
// a runner the walker could not read is `not-read`, never `loaded`; a copy behind the pin
// is reported stale without turning the verdict red; another plugin's copy of the same
// skill name does not count for the member. The CLI half (launch path, Kimi's block) is
// fixtured through its exported readers with temporary homes.

const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const R = require('../lib/runnercheck.js');
const { launchOf, kimiBlock, kimiCopies, collect } = require('../lib/cli-audit.js');

let checks = 0;
const failures = [];
function it(name, fn) {
  checks += 1;
  try { fn(); } catch (e) { failures.push(`${name}: ${e.message}`); }
}

const members = [
  { name: 'super-ux', version: '0.69.1', pluginInstall: 'super-ux@super-ux', skillNames: ['ux', 'copywriting'] },
  { name: 'agent-sync', version: '1.23.7', pluginInstall: 'agent-sync@agent-sync', skillNames: ['agent-sync'] },
];
const plugin = (name, spec, version) => ({ name, channel: 'plugin', plugin: spec, version, callable: true });
const plain = (name) => ({ name, channel: 'plain', plugin: null, version: null, callable: true });
const runner = (copies, extra) => Object.assign({ id: 'codex', profile: '/h/.codex', copies }, extra || {});
const all = [plugin('ux', 'super-ux@super-ux', '0.69.1'), plugin('copywriting', 'super-ux@super-ux', '0.69.1'), plugin('agent-sync', 'agent-sync@agent-sync', '1.23.7')];

it('every member skill present: loaded, exit 0', () => {
  const r = R.check({ id: 'codex', runner: runner(all), members });
  assert.strictEqual(r.format, 'runner-check/1');
  assert.strictEqual(r.verdict, 'loaded');
  assert.deepStrictEqual(r.missing, []);
  assert.strictEqual(R.exitCode(r), 0);
  assert.strictEqual(r.trigger.state, 'not-run');
});

it('a missing member skill is red and named member/skill, exit 1', () => {
  const r = R.check({ id: 'codex', runner: runner(all.slice(1)), members });
  assert.strictEqual(r.verdict, 'missing');
  assert.deepStrictEqual(r.missing, ['super-ux/ux']);
  assert.strictEqual(r.members.find((m) => m.member === 'super-ux').loaded, false);
  assert.strictEqual(r.members.find((m) => m.member === 'agent-sync').loaded, true);
  assert.strictEqual(R.exitCode(r), 1);
});

it('an isolated launch with members missing is absent-by-design, exit 0', () => {
  const r = R.check({ id: 'codex', runner: runner([]), members, launch: { path: 'isolated-codex-home', isolated: true } });
  assert.strictEqual(r.verdict, 'absent-by-design');
  assert.strictEqual(r.missing.length, 3);
  assert.strictEqual(R.exitCode(r), 0);
});

it('an isolated launch that still has every member reads loaded', () => {
  const r = R.check({ id: 'codex', runner: runner(all), members, launch: { path: 'isolated-codex-home', isolated: true } });
  assert.strictEqual(r.verdict, 'loaded');
});

it('no runner record: not-read with a reason, exit 3, never loaded', () => {
  const r = R.check({ id: 'pi', runner: undefined, members });
  assert.strictEqual(r.verdict, 'not-read');
  assert.match(r.reason, /no pi profile/);
  assert.strictEqual(R.exitCode(r), 3);
  assert.deepStrictEqual(r.members, []);
});

it('an unreadable runner passes its own reason through', () => {
  const r = R.check({ id: 'hermes', runner: { id: 'hermes', read: false, reason: 'cannot read the Hermes skills (EACCES)' }, members });
  assert.strictEqual(r.verdict, 'not-read');
  assert.strictEqual(r.reason, 'cannot read the Hermes skills (EACCES)');
});

it('the caller names why a runner is not read (Kimi has no reader)', () => {
  const r = R.check({ id: 'kimi', runner: undefined, members, notReadWhy: 'no Kimi reader', block: { state: 'foreign-symlink' } });
  assert.strictEqual(r.reason, 'no Kimi reader');
  assert.deepStrictEqual(r.block, { state: 'foreign-symlink' });
});

it('a copy behind the pin is stale, the verdict stays loaded', () => {
  const copies = [plugin('ux', 'super-ux@super-ux', '0.67.1'), plugin('copywriting', 'super-ux@super-ux', '0.67.1'), plugin('agent-sync', 'agent-sync@agent-sync', '1.23.7')];
  const r = R.check({ id: 'codex', runner: runner(copies), members });
  assert.strictEqual(r.verdict, 'loaded');
  assert.deepStrictEqual(r.stale.map((s) => s.skill), ['super-ux/ux', 'super-ux/copywriting']);
  assert.strictEqual(r.stale[0].pin, '0.69.1');
});

it('a copy ahead of the pin is not stale', () => {
  const copies = all.map((c) => Object.assign({}, c, { version: '9.0.0' }));
  assert.deepStrictEqual(R.check({ id: 'codex', runner: runner(copies), members }).stale, []);
});

it('another plugin shipping the same skill name does not load the member', () => {
  const copies = [plugin('ux', 'other@market', '1.0.0'), plugin('copywriting', 'super-ux@super-ux', '0.69.1'), plugin('agent-sync', 'agent-sync@agent-sync', '1.23.7')];
  const r = R.check({ id: 'claude-code', runner: runner(copies), members });
  assert.deepStrictEqual(r.missing, ['super-ux/ux']);
});

it('a plain copy counts (Pi and Hermes install plain folders)', () => {
  const r = R.check({ id: 'pi', runner: runner([plain('ux'), plain('copywriting'), plain('agent-sync')]), members });
  assert.strictEqual(r.verdict, 'loaded');
});

it('a copy the runner cannot call does not count', () => {
  const copies = all.map((c) => (c.name === 'agent-sync' ? Object.assign({}, c, { callable: false }) : c));
  assert.deepStrictEqual(R.check({ id: 'claude-code', runner: runner(copies), members }).missing, ['agent-sync/agent-sync']);
});

it('a member without skillNames is checked under its own name', () => {
  const r = R.check({ id: 'pi', runner: runner([plain('solo')]), members: [{ name: 'solo' }] });
  assert.strictEqual(r.verdict, 'loaded');
});

it('render names the verdict, a missing member and the trigger state', () => {
  const text = R.render(R.check({ id: 'codex', runner: runner(all.slice(1)), members }));
  assert.match(text, /^runner codex: missing/);
  assert.match(text, /MISS super-ux 0\.69\.1: ux/);
  assert.match(text, /trigger: not-run/);
});

it('the runner list is the five runners of the 1.0 set', () => {
  assert.deepStrictEqual(R.RUNNERS.slice().sort(), ['claude-code', 'codex', 'hermes', 'kimi', 'pi']);
});

it('launch: CODEX_HOME outside ~/.codex is the isolated home; the default is not', () => {
  assert.strictEqual(launchOf('codex', { CODEX_HOME: '/x/agent-home' }, '/h').isolated, true);
  assert.strictEqual(launchOf('codex', { CODEX_HOME: '/h/.codex' }, '/h').isolated, false);
  assert.strictEqual(launchOf('codex', {}, '/h').isolated, false);
  assert.strictEqual(launchOf('claude-code', { CODEX_HOME: '/x' }, '/h').isolated, false);
});

it('kimiBlock: a symlink is foreign, our block is present, no file is absent', () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'runnercheck-'));
  try {
    assert.strictEqual(kimiBlock(home).state, 'absent');
    fs.mkdirSync(path.join(home, '.agents'));
    const f = path.join(home, '.agents', 'AGENTS.md');
    fs.writeFileSync(f, '<!-- SSHLG:ROUTERS:BEGIN managed by sshlg-skills -->\nrouting\n<!-- SSHLG:ROUTERS:END -->\n');
    assert.strictEqual(kimiBlock(home).state, 'present');
    fs.rmSync(f);
    fs.writeFileSync(path.join(home, 'elsewhere.md'), 'local');
    fs.symlinkSync(path.join(home, 'elsewhere.md'), f);
    const b = kimiBlock(home);
    assert.strictEqual(b.state, 'foreign-symlink');
    assert.strictEqual(b.target, path.join(home, 'elsewhere.md'));
  } finally {
    fs.rmSync(home, { recursive: true, force: true });
  }
});

function skill(root, name) {
  fs.mkdirSync(path.join(root, name), { recursive: true });
  fs.writeFileSync(path.join(root, name, 'SKILL.md'), `---\nname: ${name}\ndescription: x\n---\n`);
}

it('kimiCopies: ~/.kimi-code/skills and ~/.agents/skills are the user roots', () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'runnercheck-kimi-'));
  try {
    skill(path.join(home, '.kimi-code', 'skills'), 'ux');
    skill(path.join(home, '.agents', 'skills'), 'agent-sync');
    const got = kimiCopies(home, {}, null);
    assert.deepStrictEqual(got.copies.map((c) => [c.name, c.scope, c.channel]).sort(), [['agent-sync', 'global', 'plain'], ['ux', 'global', 'plain']]);
    assert.match(got.note, /plugins, --skills-dir and configured extra dirs not read/);
  } finally { fs.rmSync(home, { recursive: true, force: true }); }
});

it('kimiCopies: KIMI_CODE_HOME replaces ~/.kimi-code; the project roots are at its Git root', () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'runnercheck-kimi-'));
  try {
    skill(path.join(home, '.kimi-code', 'skills'), 'ignored');
    skill(path.join(home, 'alt', 'skills'), 'ux');
    const proj = path.join(home, 'proj');
    fs.mkdirSync(path.join(proj, '.git'), { recursive: true });
    fs.mkdirSync(path.join(proj, 'sub'), { recursive: true });
    skill(path.join(proj, '.kimi-code', 'skills'), 'copy');
    skill(path.join(proj, '.agents', 'skills'), 'local');
    const got = kimiCopies(home, { KIMI_CODE_HOME: path.join(home, 'alt') }, path.join(proj, 'sub'));
    assert.deepStrictEqual(got.copies.map((c) => `${c.scope}:${c.name}`).sort(), ['global:ux', 'project:copy', 'project:local']);
  } finally { fs.rmSync(home, { recursive: true, force: true }); }
});

it('kimiCopies: one folder reached twice is read once', () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'runnercheck-kimi-'));
  try {
    skill(path.join(home, '.agents', 'skills'), 'ux');
    fs.mkdirSync(path.join(home, '.kimi-code'));
    fs.symlinkSync(path.join(home, '.agents', 'skills'), path.join(home, '.kimi-code', 'skills'));
    assert.strictEqual(kimiCopies(home, {}, null).copies.length, 1);
  } finally { fs.rmSync(home, { recursive: true, force: true }); }
});

it('collect: a Kimi Code home makes a kimi runner the load check reads; none makes no runner', () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'runnercheck-kimi-'));
  const prev = process.env.KIMI_CODE_HOME;
  delete process.env.KIMI_CODE_HOME;
  try {
    assert.strictEqual(collect({ home }).runners.find((r) => r.id === 'kimi'), undefined);
    skill(path.join(home, '.agents', 'skills'), 'agent-sync');
    fs.mkdirSync(path.join(home, '.kimi-code'));
    const k = collect({ home }).runners.find((r) => r.id === 'kimi');
    assert.strictEqual(k.profile, path.join(home, '.kimi-code'));
    const r = R.check({ id: 'kimi', runner: k, members: [{ name: 'agent-sync', skillNames: ['agent-sync'] }] });
    assert.strictEqual(r.verdict, 'loaded');
  } finally {
    if (prev !== undefined) process.env.KIMI_CODE_HOME = prev;
    fs.rmSync(home, { recursive: true, force: true });
  }
});

it('kimiBlock: the opt-out line reads as opted-out, even behind a symlink that names sshlg-skills paths', () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'runnercheck-kimi-'));
  try {
    fs.mkdirSync(path.join(home, '.agents'));
    fs.writeFileSync(path.join(home, 'entry.md'), '# Shared\n<!-- SSHLG:ROUTERS:OPTOUT -->\nSee ~/.sshlg-skills/notes and the sshlg-skills hub.\n');
    fs.symlinkSync(path.join(home, 'entry.md'), path.join(home, '.agents', 'AGENTS.md'));
    const b = kimiBlock(home, {});
    assert.strictEqual(b.state, 'opted-out');
    assert.match(b.why, /OPTOUT/);
    assert.strictEqual(b.target, path.join(home, 'entry.md'));
    assert.deepStrictEqual(b.files.map((f) => f.state), ['absent', 'opted-out']);
  } finally { fs.rmSync(home, { recursive: true, force: true }); }
});

it('kimiBlock: a block in Kimi Code\'s own AGENTS.md (or KIMI_CODE_HOME) counts as present', () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'runnercheck-kimi-'));
  try {
    fs.mkdirSync(path.join(home, 'alt'));
    fs.writeFileSync(path.join(home, 'alt', 'AGENTS.md'), '<!-- SSHLG:ROUTERS:BEGIN x -->\nr\n<!-- SSHLG:ROUTERS:END -->\n');
    assert.strictEqual(kimiBlock(home, {}).state, 'absent');
    const b = kimiBlock(home, { KIMI_CODE_HOME: path.join(home, 'alt') });
    assert.strictEqual(b.state, 'present');
    assert.strictEqual(b.files[0].file, path.join(home, 'alt', 'AGENTS.md'));
  } finally { fs.rmSync(home, { recursive: true, force: true }); }
});

if (failures.length) {
  console.error(`FAIL: runnercheck, ${failures.length} of ${checks}`);
  for (const f of failures) console.error(`  ${f}`);
  process.exit(1);
}
console.log(`OK (${checks} checks)`);
