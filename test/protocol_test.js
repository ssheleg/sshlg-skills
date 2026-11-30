#!/usr/bin/env node
'use strict';
require('./tmproot.js').isolate(); // B-350: no inherited host config root reaches this suite or its children
// Fixtures for the PROTOCOL region of the routing block — how a task opens and closes.
//
// This region is doctrine written into a file the operator owns and did not write, which
// is this repository's whole risk profile. Three properties matter and each has cost
// something here before:
//
//   1. It ARRIVES on machines whose block predates it. The map shipped once with only a
//      refresh and every existing machine silently stayed on the old block.
//   2. It arrives ONCE. A region inserted rather than refreshed duplicates on every run,
//      and the file it duplicates into has no version control behind it.
//   3. Everything outside the sentinels survives byte for byte.

const assert = require('assert');

const R = require('../lib/routers.js');
const registry = require('../lib/routers-registry.js');
const site = require('../scripts/site.js');
const members = require('../skills.json').skills;

let checks = 0;
const failures = [];
function it(name, fn) {
  checks += 1;
  try { fn(); } catch (e) { failures.push(`${name}: ${e.message}`); }
}

const OUTSIDE_BEFORE = '# My own notes\n\nSomething I wrote by hand.\n\n';
const OUTSIDE_AFTER = '\n\n## Another section of mine\n\nAlso mine.\n';
const EMPTY = `${OUTSIDE_BEFORE}<!-- SSHLG:ROUTERS:BEGIN v=1 -->
## Роутинг работы — семья ssheleg
<!-- SSHLG:ROUTERS:TABLE:BEGIN -->
<!-- SSHLG:ROUTERS:TABLE:END -->
<!-- SSHLG:ROUTERS:END -->${OUTSIDE_AFTER}`;

const P_BEGIN = '<!-- SSHLG:ROUTERS:PROTOCOL:BEGIN -->';
const P_END = '<!-- SSHLG:ROUTERS:PROTOCOL:END -->';
const M_BEGIN = '<!-- SSHLG:ROUTERS:MAP:BEGIN -->';

function write(text) {
  return R.upsert(text, { 'task-pipeline': 'body' }, { members }).text;
}
function strip(text, name) {
  const b = text.indexOf(`<!-- SSHLG:ROUTERS:${name}:BEGIN -->`);
  const e = text.indexOf(`<!-- SSHLG:ROUTERS:${name}:END -->`);
  if (b === -1 || e === -1) return text;
  return text.slice(0, b) + text.slice(e + `<!-- SSHLG:ROUTERS:${name}:END -->`.length);
}
function count(text, needle) {
  return text.split(needle).length - 1;
}

it('a freshly written block carries the protocol, exactly once', () => {
  const out = write(EMPTY);
  assert.strictEqual(count(out, P_BEGIN), 1, `${count(out, P_BEGIN)} protocol regions`);
  assert.strictEqual(count(out, P_END), 1);
});

it('it reads after the map and before the routers', () => {
  // What you have, then how to open a task with it, then which route to take.
  const out = write(EMPTY);
  const at = (m) => out.indexOf(m);
  assert.ok(at(M_BEGIN) < at(P_BEGIN),
    'the protocol is printed before the roster it tells the agent to consult');
  assert.ok(at(P_BEGIN) < at('<!-- SSHLG:ROUTER:task-pipeline:BEGIN -->'),
    'a router section precedes the protocol');
  assert.ok(at(P_BEGIN) < at('<!-- SSHLG:ROUTERS:TABLE:BEGIN -->'));
});

it('it reaches a machine whose block predates it', () => {
  // The failure this exists to prevent: a refresh finds no sentinels, changes nothing,
  // reports success, and every installed machine stays on the old block forever.
  const old = strip(write(EMPTY), 'PROTOCOL');
  assert.ok(!old.includes(P_BEGIN), 'the fixture did not actually remove the region');
  const res = R.upsert(old, { 'task-pipeline': 'body' }, { members });
  assert.ok(res.changed, 'the upgrade reported no change');
  assert.strictEqual(count(res.text, P_BEGIN), 1);
  assert.ok(res.text.indexOf(M_BEGIN) < res.text.indexOf(P_BEGIN), 'inserted in the wrong place');
});

it('a block predating BOTH the map and the protocol gets both, in order', () => {
  const ancient = strip(strip(write(EMPTY), 'PROTOCOL'), 'MAP');
  const out = R.upsert(ancient, { 'task-pipeline': 'body' }, { members }).text;
  assert.strictEqual(count(out, M_BEGIN), 1, 'the map did not arrive');
  assert.strictEqual(count(out, P_BEGIN), 1, 'the protocol did not arrive');
  assert.ok(out.indexOf(M_BEGIN) < out.indexOf(P_BEGIN), 'the two arrived in the wrong order');
});

it('running it again does not add a second copy', () => {
  // The operator's file has no version control behind it, so a region that inserts
  // instead of refreshing grows a copy per run and nothing catches it.
  const once = write(EMPTY);
  const twice = write(once);
  const thrice = write(twice);
  assert.strictEqual(count(thrice, P_BEGIN), 1, `${count(thrice, P_BEGIN)} copies after three runs`);
  assert.strictEqual(twice, once, 'the second run changed the file');
  assert.strictEqual(thrice, once, 'the third run changed the file');
});

it('everything outside the sentinels survives byte for byte', () => {
  const out = write(EMPTY);
  assert.ok(out.startsWith(OUTSIDE_BEFORE), 'text above the block was altered');
  assert.ok(out.endsWith(OUTSIDE_AFTER), 'text below the block was altered');
});

it('the region names the command that measures, not a recollection', () => {
  // The whole point: WHICH skills are installed is a fact about one machine and cannot
  // ship inside a block written for every operator.
  const out = write(EMPTY);
  const body = out.slice(out.indexOf(P_BEGIN), out.indexOf(P_END));
  assert.ok(/npx sshlg-skills toolkit/.test(body), 'the protocol names no way to measure');
  // Since 1.55.0 the task-scoped form is `--find`: the agent reads the meaning and
  // searches by concepts (operator decision 2026-10-10), not by the raw sentence.
  assert.ok(/--find/.test(body), 'the task-scoped form is not shown');
});

it('it says to print the plan and NOT to wait for approval', () => {
  const body = write(EMPTY).match(/PROTOCOL:BEGIN -->([\s\S]*?)<!-- SSHLG:ROUTERS:PROTOCOL:END/)[1];
  assert.ok(/without waiting/.test(body), 'the no-approval rule is missing');
  assert.ok(/print the plan/i.test(body), 'the plan is not asked for');
});

// Fix round #8. The block said "Later trigger-bearing prompts still print routing notes",
// which stopped being true when R01 made each route's note print once per context. A
// sentence an agent reads as the hook's behaviour has to BE the hook's behaviour: the
// note prints once per context, `clear`/`compact` re-arm it, and a refusal phrase quiets
// only the permission-prompt escalation.
it('what it says about later notes matches the once-per-context hook (R01)', () => {
  const body = write(EMPTY).match(/PROTOCOL:BEGIN -->([\s\S]*?)<!-- SSHLG:ROUTERS:PROTOCOL:END/)[1];
  const flat = body.replace(/\s+/g, ' ');
  assert.ok(!/Later trigger-bearing prompts still print routing notes/.test(flat),
    'the block still promises a note on every later trigger-bearing prompt');
  assert.ok(/once per context/.test(flat), 'the block does not say a note prints once per context');
  assert.ok(/`clear`/.test(flat) && /`compact`/.test(flat), 'the block does not say what re-arms a note');
  assert.ok(/permission-prompt escalation/.test(flat), 'the refusal sentence lost what it quiets');
  // and the hook really does print once per context
  const T = require('../lib/triggers.js');
  const p = 'сделай фичу экспорта в csv';
  assert.ok(T.render(p, { noted: [] }).length > 0);
  assert.strictEqual(T.render(p, { noted: T.match(p) }), '');
});

// Fix round 2, C. The refusal sentence said a phrase "quiets that route's permission-prompt
// escalation" and "does not silence notes". The hooks do otherwise: `match()` returns nothing
// for a prompt carrying ANY refusal phrase (so that prompt prints no note, for any route), and
// `optedOut` is sticky in the session's turn record, where `routegate.decide` returns silence
// for every route. The same block is written into Codex, Gemini and Cursor files, where no
// prompt hook runs, so the sentence says whose behaviour it describes.
it('what it says a refusal phrase does is what the hooks do (C)', () => {
  const body = write(EMPTY).match(/PROTOCOL:BEGIN -->([\s\S]*?)<!-- SSHLG:ROUTERS:PROTOCOL:END/)[1];
  const flat = body.replace(/\s+/g, ' ');
  const at = flat.indexOf('refusal phrase');
  assert.ok(at !== -1, 'the refusal sentence is gone');
  const sentence = flat.slice(Math.max(0, at - 40), at + 260);
  assert.ok(!/that route's permission-prompt escalation/.test(sentence) && !/does not silence notes/.test(sentence),
    `the sentence still says a refusal quiets only its own route and leaves notes alone: ${sentence}`);
  assert.ok(/In Claude Code/.test(sentence), `the sentence does not say whose behaviour it describes: ${sentence}`);
  assert.ok(/any refusal phrase/.test(sentence), sentence);
  assert.ok(/that prompt's notes/.test(sentence), sentence);
  assert.ok(/every route/.test(sentence) && /rest of the session/.test(sentence), sentence);

  const T = require('../lib/triggers.js');
  const G = require('../lib/routegate.js');
  const TS = require('../lib/turnstate.js');
  // any refusal phrase drops the whole prompt's notes — a route it does not name included
  const p = 'сделай редизайн лендинга';
  assert.ok(T.match(p).includes('sheleg-design'), 'the control prompt routes nowhere — the fixture proves nothing');
  const refused = `${p}, без пайплайна`;
  assert.strictEqual(T.optedOut(refused), true);
  assert.deepStrictEqual(T.match(refused), []);
  assert.strictEqual(T.render(refused, { noted: [] }), '', 'a refusal of one route left another route\'s note');
  // … and quiets escalation for every route, for the rest of the session (sticky)
  const home = require('fs').mkdtempSync(require('path').join(require('os').tmpdir(), 'protocol-c-'));
  TS.write(home, 's', { optedOut: true, routes: [] });
  const later = TS.write(home, 's', { promptId: 'p9', routes: ['sheleg-design', 'task-pipeline'], optedOut: false, asked: false });
  assert.strictEqual(later.optedOut, true, 'a later turn un-declined the session');
  const edit = { tool_name: 'Edit', prompt_id: 'p9', tool_input: { file_path: 'a.js' } };
  assert.strictEqual(G.decide(edit, later, { receipts: [] }), null, 'a later route was still escalated');
  assert.ok(G.decide(edit, Object.assign({}, later, { optedOut: false }), { receipts: [] }),
    'the control (no refusal) did not escalate');
  require('fs').rmSync(home, { recursive: true, force: true });
});

it('the star ask is bounded, addressed, and conditional on the family doing work', () => {
  // All three clauses were paid for by one session. The ask fired while the operator was
  // killing stray Chrome processes — no family skill had run at all — it named no
  // repository, so the reply was "which project?", and the operator it asked was the
  // author of the repository it was asking them to star.
  // B-180 (operator, 2026-10-22): opt-in, so the clauses are read from a block written with it on.
  const on = R.upsert(EMPTY, { 'task-pipeline': 'body' }, { members, star: true }).text;
  const body = on.match(/PROTOCOL:BEGIN -->([\s\S]*?)<!-- SSHLG:ROUTERS:PROTOCOL:END/)[1];
  const star = body.slice(body.indexOf('A star,'));
  assert.ok(/once per session/.test(star), 'the star ask is unbounded');
  assert.ok(/github\.com\/ssheleg\/sshlg-skills/.test(star),
    'the ask names no address, so the reader has to ask which project');
  assert.ok(/only if a family skill actually did work/.test(star),
    'nothing stops the ask firing in a session where the family did nothing');
  assert.ok(/used-skills list above is empty/.test(star),
    'the ask does not tie its condition to the list the same region already requires');
  assert.ok(/own repositories/.test(star),
    'nothing stops the ask reaching the author of the repository it names');
});

it('it states no count of its own — the block ships to machines it cannot see', () => {
  // The first draft said "490 skills against the family's 28, where the text was written".
  // True of one machine, written into a file on every other. A number a document restates
  // is a number that describes the day it was typed; this one belongs to the command.
  const body = write(EMPTY).match(/PROTOCOL:BEGIN -->([\s\S]*?)<!-- SSHLG:ROUTERS:PROTOCOL:END/)[1];
  // A dated operator decision and a codepoint are identifiers, not counts of a machine.
  const prose = body.replace(/```bash[\s\S]*?```/g, '')
    .replace(/`[^`\n]*`/g, '')
    .replace(/\b\d{4}-\d{2}-\d{2}\b/g, '').replace(/U\+[0-9A-F]{4,6}\b/g, '');
  const numbers = prose.match(/\b\d{2,}\b/g) || [];
  assert.deepStrictEqual(numbers, [],
    `the protocol states a machine-specific figure: ${numbers.join(', ')}`);
  assert.ok(/fact about YOUR machine/.test(body),
    'the region does not say why it refuses to state the number');
});

it('it carries a boundary and a refusal phrase, like every other rule in the block', () => {
  // A rule with no way to decline it is a rule an operator routes around silently.
  const body = write(EMPTY).match(/PROTOCOL:BEGIN -->([\s\S]*?)<!-- SSHLG:ROUTERS:PROTOCOL:END/)[1];
  assert.ok(/boundary/i.test(body), 'no boundary is stated');
  assert.ok(/NOT through this/.test(body), 'the boundary does not say what is excluded');
  assert.ok(/без инструментов/.test(body), 'no refusal phrase');
});

it('every refusal phrase is declared in English as well as Russian', () => {
  // The phrase is a LITERAL the operator types, so the site cannot simply translate it —
  // that would document a phrase the block does not honour. Declaring both is what makes an
  // English-only rendering truthful, and it closes a real gap: before this, an English
  // speaker reading the block had no way to decline a route at all.
  const texts = Object.values(registry.REGISTRY).map((r) => r.text).filter(Boolean);
  assert.ok(texts.length >= 8, `only ${texts.length} router texts were read`);
  let seen = 0;
  for (const t of texts) {
    const m = /Refusal phrase:\s*(.+?)\*\*/.exec(t);
    if (!m) continue;
    seen += 1;
    assert.ok(/"[^"]*[A-Za-z][^"]*"/.test(m[1]),
      `a refusal declares no English alias: ${m[1].slice(0, 90)}`);
  }
  assert.ok(seen >= 8, `only ${seen} refusal declarations were found`);
});

it('the refusal a pack page shows is the English one', () => {
  // The card is read by someone deciding whether to install; the Cyrillic literal stays in
  // the block and on /routing/, which is verbatim by design.
  let checked = 0;
  for (const [name, entry] of Object.entries(registry.REGISTRY)) {
    const t = entry.text;
    if (!t || !/Refusal phrase:/.test(t)) continue;
    const shown = site.refusalOf(t);
    assert.ok(shown, `${name}: no refusal extracted`);
    assert.ok(!/[\u0400-\u04FF]/.test(shown),
      `${name}: the card shows Cyrillic — ${shown}`);
    assert.ok(/[A-Za-z]/.test(shown), `${name}: the card shows no words — ${shown}`);
    checked += 1;
  }
  assert.ok(checked >= 8, `only ${checked} cards were checked`);
});

// The operator's writing rule, 2026-10-18: no em dash in any text a person reads. It rides
// in the protocol because the protocol reaches every host whatever is installed, and it has
// to say that the protocol's boundary and refusal phrase do not lift it.
const EM = '\u2014';
function protocolBody(text) {
  return text.match(/PROTOCOL:BEGIN -->([\s\S]*?)<!-- SSHLG:ROUTERS:PROTOCOL:END/)[1];
}
it('the no-em-dash rule arrives in the protocol, once, and says what it binds', () => {
  const out = write(EMPTY);
  const body = protocolBody(out);
  const flat = body.replace(/\s+/g, ' ');
  assert.strictEqual(count(out, 'No em dash in text for people'), 1, 'the rule is missing or doubled');
  assert.ok(/U\+2014/.test(flat), 'the rule does not name the character');
  assert.ok(/in any language/.test(flat), 'the rule is not language-wide');
  assert.ok(/chat answers/.test(flat) && /PR descriptions/.test(flat), 'the rule does not name what it binds');
  assert.ok(/`--`/.test(flat) && /spaced hyphen/.test(flat), 'the substitutes are not banned');
  assert.ok(/Russian grammar where a dash is required and no rewrite reads naturally/.test(flat), 'the one exception is missing');
  assert.ok(flat.includes("`grep -n \"$(printf '\\342\\200\\224')\" <file>` must print nothing"), 'the draft check is missing');
  assert.ok(/exact quotations, code, commands, paths and historical records/.test(flat), 'the kept places are missing');
  assert.ok(/no boundary and no refusal phrase/.test(flat), 'nothing takes the rule out of the protocol boundary');
  assert.ok(flat.indexOf('No em dash') > flat.indexOf('Refusal phrase: "no tooling"'),
    'the rule sits above the boundary it is exempt from');
});

// Reliability program row M13-06a (2026-11-28, Fabric CEO request 8fdc9594): the rules every
// session loads name fabric-workspace's feedback rule by its page, once, and carry no copy
// of it, so the page keeps its one home.
it('M13-06a: the protocol names the feedback page once and copies none of it', () => {
  const out = write(EMPTY);
  const flat = protocolBody(out).replace(/\s+/g, ' ');
  assert.strictEqual(count(out, '`knowledge/feedback-protocol.md`'), 1, 'the feedback page is missing or doubled');
  assert.ok(/fabric-workspace `knowledge\/feedback-protocol\.md`/.test(flat), 'the page is not named with its repository');
  assert.ok(/Where Fabric is installed/.test(flat), 'a host without Fabric is told to read a page it cannot reach');
  for (const copied of ['The rule in five lines', 'Outcome window', 'silence after he has seen it'])
    assert.ok(!flat.includes(copied), `the block copies the page's text: ${copied}`);
  assert.ok(flat.indexOf('Feedback on delivered work') > flat.indexOf('No em dash'),
    'the line sits above the em dash rule and moves its "work above"');
});

it('the protocol region itself carries no em dash', () => {
  const body = protocolBody(write(EMPTY));
  const at = body.indexOf(EM);
  assert.strictEqual(at, -1, `an em dash in the protocol: ${body.slice(Math.max(0, at - 40), at + 40)}`);
});

it('B-180: the star line is off by default and appears only with rules.star on', () => {
  assert.ok(!write(EMPTY).includes('A star,'), 'a default block still asks for a star');
  const on = R.upsert(EMPTY, { 'task-pipeline': 'body' }, { members, star: true }).text;
  assert.strictEqual(count(on, 'A star, once per session'), 1);
  assert.strictEqual(R.STAR_LINES.length, 3);
});

it('B-180: a 1.75.0 block with the star and no rendered record loses it, not refused as a hand edit', () => {
  const fresh = write(EMPTY);
  const withStar = R.upsert(EMPTY, { 'task-pipeline': 'body' }, { members, star: true }).text;
  assert.ok(R.PROTOCOL_1_75.includes('A star, once per session'));
  // The layout 1.70.1 to 1.75.0 actually wrote: the star sentence and the routes sentence share lines.
  const v175 = fresh.replace('Routes declared in `.claude/routers.json` are checked with `npx sshlg-skills materialised`\n(FALSE: the named file lost the doctrine).', R.PROTOCOL_1_75);
  assert.notStrictEqual(v175, fresh, 'the fixture did not rebuild the 1.75.0 region');
  for (const old of [withStar, v175]) {
    const res = R.upsert(old, { 'task-pipeline': 'body' }, { members, rendered: {} });
    assert.deepStrictEqual(res.kept, [], `the packaged star line was kept as a hand edit: ${JSON.stringify(res.kept)}`);
    assert.strictEqual(res.text, fresh, 'turning the star off did not land the default protocol');
  }
});

it('B-180: on, off, on, off three times over lands the same bytes each way', () => {
  const crypto = require('crypto');
  const h = (t) => crypto.createHash('sha256').update(t).digest('hex');
  let text = write(EMPTY);
  const seen = { on: new Set(), off: new Set() };
  for (let i = 0; i < 3; i += 1) {
    text = R.upsert(text, { 'task-pipeline': 'body' }, { members, star: true, rendered: {} }).text; seen.on.add(h(text));
    text = R.upsert(text, { 'task-pipeline': 'body' }, { members, star: false, rendered: {} }).text; seen.off.add(h(text));
  }
  assert.strictEqual(seen.on.size, 1, 'turning it on drifts between runs');
  assert.strictEqual(seen.off.size, 1, 'turning it off drifts between runs');
  assert.ok(text.startsWith(OUTSIDE_BEFORE) && text.endsWith(OUTSIDE_AFTER), 'text outside the block moved');
});

it('a 1.69.0 or 1.65.0 protocol with no rendered record is refreshed, not refused as a hand edit', () => {
  // 1.70.1 compacted the protocol; 1.66.0 took three em dashes out of it. Those are the
  // pack's own words. Without the KNOWN lines the B-202 guard reads them as the operator's
  // and refuses the region, so `update` exits 1 on every machine with no rendered record.
  const fresh = write(EMPTY);
  const body = protocolBody(fresh);
  const v169 = '\n' + R.PROTOCOL_1_69 + '\n';
  const v165 = v169
    .replace('search the WHOLE catalogue, which is', `search the WHOLE catalogue ${EM}`)
    .replace('**Print the plan before starting** (skills,', `**Print the plan before starting** ${EM} skills,`)
    .replace('purpose, order), then proceed', `purpose, order ${EM} then proceed`)
    .replace('**The boundary: "the work', `**The boundary ${EM} "the work`);
  assert.strictEqual(count(v165, EM), 4, 'the fixture is not the 1.65.0 wording');
  for (const old of [v169, v165]) {
    assert.notStrictEqual(old, body, 'the fixture did not rebuild the old region');
    const res = R.upsert(fresh.replace(body, old), { 'task-pipeline': 'body' }, { members, rendered: {} });
    assert.deepStrictEqual(res.kept, [], `the old packaged lines were kept as a hand edit: ${JSON.stringify(res.kept)}`);
    assert.strictEqual(res.text, fresh, 'the refresh did not land the current protocol');
  }
});

it('B-394: a 1.55.x protocol region with no rendered record is refreshed, not refused as a hand edit', () => {
  // The region exactly as 1.54.6 to 1.55.x wrote it (8b02bafd^ lib/routers.js), which a Claude
  // home on this machine still carried at the 1.95.0 install: `update` named its refusal
  // paragraph as somebody's edit and left the whole region stale.
  const fresh = write(EMPTY);
  const body = protocolBody(fresh);
  const v155 = '\n' + [
    '**First step of every task: read the meaning, then search for skills.** Say in',
    'one line what the operator wants; if a skill could help, turn it into concepts',
    `(both languages, synonyms) and search the WHOLE catalogue ${EM}`,
    'a fact about YOUR machine; most skills are hidden from your listing:',
    '',
    '```bash',
    'npx sshlg-skills toolkit --find "<concept>, <concept>, \u2026"',
    '```',
    '',
    `Read the SKILL.md that fits. **Print the plan before starting** ${EM} skills,`,
    `purpose, order ${EM} then proceed without waiting; the operator may correct it.`,
    '',
    '**Repository-materialised routes name their source files.** For declarations',
    'in `.claude/routers.json`, run `npx sshlg-skills materialised`: FALSE means the',
    'named file no longer carries the doctrine, not that the route was honoured.',
    '',
    '**At completion, print every skill actually used** (family or foreign) and what',
    "it did; disclose a foreign skill on a router's ground or a wrongly chosen route.",
    '',
    '**Forwardable reports need a one-line header and short footer** from',
    '`npx sshlg-skills signature --used "<skill>=<what it did>,\u2026"`, never from memory.',
    '',
    '**A star, once per session, only if a family skill actually did work:** one line naming',
    '`github.com/ssheleg/sshlg-skills`. Skip when the used-skills list above is empty',
    "or inside the family's own repositories.",
    '',
    R.PROTOCOL_1_55,
    '',
    `**The boundary ${EM} "the work is substantial."** NOT through this: questions and`,
    'answers, explanations, one-line edits, reconnaissance that commits nothing.',
    '',
    '**Refusal phrase: "no tooling" or \u00abбез инструментов\u00bb.**',
  ].join('\n') + '\n';
  assert.notStrictEqual(v155, body, 'the fixture did not rebuild the old region');
  const res = R.upsert(fresh.replace(body, v155), { 'task-pipeline': 'body' }, { members, rendered: {} });
  assert.deepStrictEqual(res.kept, [], `the 1.55.x lines were kept as a hand edit: ${JSON.stringify(res.kept)}`);
  assert.strictEqual(res.text, fresh, 'the refresh did not land the current protocol');
  assert.strictEqual(count(res.text, 'feedback-protocol'), 1, 'the feedback line did not arrive');
});

it('a 1.69.0 map (roster table and composition) with no rendered record is refreshed', () => {
  const I = require('../lib/inventory.js');
  const fresh = write(EMPTY);
  const M_END = '<!-- SSHLG:ROUTERS:MAP:END -->';
  const current = fresh.slice(fresh.indexOf(M_BEGIN), fresh.indexOf(M_END) + M_END.length);
  const inner = current.slice(M_BEGIN.length, -M_END.length);
  const old = `${M_BEGIN}\n${R.MAP_1_69.split('\n')[0]}\n\n${I.renderMap(members)}\n\n${R.MAP_1_69.split('\n').slice(1).join('\n')}${inner}${M_END}`;
  const res = R.upsert(fresh.replace(current, old), { 'task-pipeline': 'body' }, { members, rendered: {} });
  assert.deepStrictEqual(res.kept, [], `the old map was kept as a hand edit: ${JSON.stringify(res.kept)}`);
  assert.strictEqual(res.text, fresh, 'the refresh did not land the compact map');
  assert.ok(!/\| Member \|/.test(res.text) && !/Composition:/.test(res.text), 'the roster table survived the refresh');
});

it('a line the operator wrote inside the protocol is still kept (control)', () => {
  const fresh = write(EMPTY);
  const body = protocolBody(fresh);
  const edited = fresh.replace(body, body.replace('**Refusal phrase', 'My own line in here.\n\n**Refusal phrase'));
  const res = R.upsert(edited, { 'task-pipeline': 'body' }, { members, rendered: {} });
  assert.ok(res.kept.some((k) => k.kind === 'region' && k.name === 'PROTOCOL'),
    'a real hand edit inside the protocol was refreshed away');
});

if (failures.length) {
  failures.forEach((f) => console.log(`FAIL: ${f}`));
  console.log(`${failures.length} failure(s) out of ${checks} checks`);
  process.exit(1);
}
console.log(`OK (${checks} checks)`);
