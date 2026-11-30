#!/usr/bin/env node
'use strict';
require('./tmproot.js').isolate(); // B-350: no inherited host config root reaches this suite or its children
// Fixtures for lib/runnerprobes.js: the trigger half of `audit runner <id>` (B-371, ST-16).
//
// The module is pure: descriptions and answers come in as text. Covered: YAML quoting and
// folding of a description; the trigger phrase after a "Triggers" label even when a
// "Not for" clause comes first; a refusal phrase is never a probe; the "Use when" clause
// as a fallback, kept whole across "Node.js"; a skill not read at the pin gets no probe,
// named; grading routes bare and plugin-qualified names, and names a misrouted, a silent
// and an unanswered probe; an answers file for another runner or of another shape is
// refused, never graded as routed. The CLI reader runs once over the hub's own pins.

const assert = require('assert');
const path = require('path');
const P = require('../lib/runnerprobes.js');
const { pinnedDescriptions } = require('../lib/cli-audit.js');

let checks = 0;
const failures = [];
function it(name, fn) {
  checks += 1;
  try { fn(); } catch (e) { failures.push(`${name}: ${e.message}`); }
}

const md = (desc) => `---\nname: x\ndescription: ${desc}\n---\n\n# body "not a trigger"\n`;

it('descriptionOf undoes YAML double and single quoting', () => {
  assert.strictEqual(P.descriptionOf(md('"Use when a \\"thing\\" happens."')), 'Use when a "thing" happens.');
  assert.strictEqual(P.descriptionOf(md("'Use when it''s late.'")), "Use when it's late.");
});

it('descriptionOf joins folded and continued lines', () => {
  assert.strictEqual(P.descriptionOf('---\ndescription: >-\n  one\n  two\nname: x\n---\n'), 'one two');
  assert.strictEqual(P.descriptionOf('---\ndescription: Use when "a\n  b" fires.\n---\n'), 'Use when "a b" fires.');
});

it('descriptionOf answers null with no front matter or no description', () => {
  assert.strictEqual(P.descriptionOf('# no front matter'), null);
  assert.strictEqual(P.descriptionOf('---\nname: x\n---\n'), null);
});

it('a "Triggers" label wins over a "Not for" clause that comes before it', () => {
  const d = 'Use when adding Stripe. Not for crypto. Opt out: "no wiring". Triggers - "add Stripe", "подключить Stripe".';
  assert.deepStrictEqual(P.triggerPhrases(d), ['add Stripe', 'подключить Stripe']);
});

it('without a label, phrases stop at the first negative clause: a refusal phrase is never a probe', () => {
  const d = 'Apply the design. "make it pretty" / "сделай красиво". Not for text. Refusal phrase "no design".';
  assert.deepStrictEqual(P.triggerPhrases(d), ['make it pretty', 'сделай красиво']);
  assert.deepStrictEqual(P.triggerPhrases('Use when looking. Opt out: "no design".'), []);
});

it('single-quoted phrases count, an apostrophe does not open one', () => {
  assert.deepStrictEqual(P.triggerPhrases("Runs tasks; 'waves'/'волнами' closes the board. Stripe's toolchain."), ['waves', 'волнами']);
});

it('the "Use when" clause is the fallback, whole across "Node.js"', () => {
  assert.strictEqual(P.useWhen('Use when a Node.js server signs in to Google. Not for web.'), 'a Node.js server signs in to Google');
  assert.strictEqual(P.useWhen('No clause here.'), null);
});

const members = [
  { name: 'super-ux', version: '0.69.1', skillNames: ['ux', 'copy'] },
  { name: 'agent-sync', version: '1.23.7', skillNames: ['agent-sync'] },
  { name: 'solo' },
];
const descs = new Map([
  ['super-ux/ux', 'Use when designing flows. Triggers: "user flow" / "юзер флоу", "add a screen".'],
  ['super-ux/copy', 'Use when several agents write copy: one voice. Not for "no brand".'],
  ['agent-sync/agent-sync', 'Coordination only. Not for solo work: "no coordination".'],
  ['solo/solo', null],
]);

it('probes: one per skill, the first phrase as prompt, two alternates, the source named', () => {
  const s = P.probes('codex', members, descs);
  assert.strictEqual(s.format, 'runner-probes/1');
  assert.strictEqual(s.runner, 'codex');
  const ux = s.probes.find((p) => p.id === 'super-ux/ux');
  assert.deepStrictEqual([ux.prompt, ux.alternates, ux.expect, ux.source, ux.pin], ['user flow', ['юзер флоу', 'add a screen'], 'ux', 'quoted', '0.69.1']);
  const copy = s.probes.find((p) => p.id === 'super-ux/copy');
  assert.deepStrictEqual([copy.source, copy.prompt], ['use-when', 'several agents write copy: one voice']);
});

it('probes: no phrase and no clause, or a file not read, is named, never dropped', () => {
  const s = P.probes('codex', members, descs);
  assert.deepStrictEqual(s.noProbe.map((n) => n.id), ['agent-sync/agent-sync', 'solo/solo']);
  assert.match(s.noProbe[1].why, /not read/);
  assert.match(P.renderProbes(s), /none solo\/solo/);
});

it('probes take a plain object as well as a Map', () => {
  const s = P.probes('pi', [members[0]], Object.fromEntries(descs));
  assert.strictEqual(s.probes.length, 2);
});

const set = P.probes('codex', members, descs);

it('grade: every probe loads its skill, bare or plugin-qualified: routed, exit 0', () => {
  const r = P.grade(set, { format: 'runner-answers/1', runner: 'codex', answers: [
    { id: 'super-ux/ux', loaded: ['super-ux:ux'] }, { id: 'super-ux/copy', loaded: ['copy', 'other'] }] });
  assert.strictEqual(r.format, 'runner-trigger/1');
  assert.strictEqual(r.verdict, 'routed');
  assert.deepStrictEqual(r.routed, ['super-ux/ux', 'super-ux/copy']);
  assert.strictEqual(P.exitCode(r), 0);
});

it('grade: another skill loaded is misrouted, none loaded is silent, exit 1', () => {
  const r = P.grade(set, { runner: 'codex', answers: [{ id: 'super-ux/ux', loaded: ['brand-voice'] }, { id: 'super-ux/copy', loaded: [] }] });
  assert.strictEqual(r.verdict, 'misrouted');
  assert.deepStrictEqual(r.misrouted, [{ id: 'super-ux/ux', prompt: 'user flow', loaded: ['brand-voice'] }]);
  assert.deepStrictEqual(r.silent.map((x) => x.id), ['super-ux/copy']);
  assert.strictEqual(P.exitCode(r), 1);
  assert.match(P.renderGrade(r), /MISROUTED super-ux\/ux/);
});

it('grade: a suffix that is not a whole name does not route', () => {
  assert.strictEqual(P.matches('super-ux', 'ux'), false);
  assert.strictEqual(P.matches('plugin:super-ux:ux', 'ux'), true);
});

it('grade: an unanswered probe makes it partial (exit 3), none answered is not-run', () => {
  const part = P.grade(set, { runner: 'codex', answers: [{ id: 'super-ux/ux', loaded: ['ux'] }] });
  assert.strictEqual(part.verdict, 'partial');
  assert.deepStrictEqual(part.unanswered, ['super-ux/copy']);
  assert.strictEqual(P.exitCode(part), 3);
  assert.strictEqual(P.grade(set, { runner: 'codex', answers: [] }).verdict, 'not-run');
});

it('grade: answers of another runner or another shape are refused, never routed', () => {
  const other = P.grade(set, { runner: 'pi', answers: [{ id: 'super-ux/ux', loaded: ['ux'] }] });
  assert.strictEqual(other.verdict, 'not-run');
  assert.match(other.error, /for pi, not codex/);
  const bad = P.grade(set, [{ id: 'super-ux/ux', loaded: ['ux'] }]);
  assert.match(bad.error, /runner-answers\/1/);
  assert.notStrictEqual(P.exitCode(bad), 0);
});

it('the hub reads a description for every pinned member skill', () => {
  const manifest = require('../skills.json');
  const got = pinnedDescriptions(manifest.skills, path.join(__dirname, '..'));
  const want = manifest.skills.reduce((n, m) => n + ((m.skillNames && m.skillNames.length) || 1), 0);
  assert.strictEqual(got.size, want);
  const unread = [...got].filter(([, d]) => d === null).map(([k]) => k);
  // A checkout without submodules reads none; with them, every one.
  if (unread.length !== got.size) assert.deepStrictEqual(unread, []);
});

if (failures.length) {
  console.error(`FAIL: runnerprobes, ${failures.length} of ${checks}`);
  for (const f of failures) console.error(`  ${f}`);
  process.exit(1);
}
console.log(`OK (${checks} checks)`);
