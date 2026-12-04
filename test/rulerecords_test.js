#!/usr/bin/env node
'use strict';
require('./tmproot.js').isolate(); // B-350: no inherited host config root reaches this suite or its children
// Fixtures for lib/rulerecords.js: the rule registry's strict YAML subset and the rule/1
// guard (B-383, M2-02, spec C1 of fabric-workspace's reliability program at cb62b1e2).
//
// The module is pure. Covered: block maps and lists, a list of maps, a list at its key's
// column, quoted and plain scalars, comments, the two empty collections; each construct
// outside the subset refused with its file and line; the writer's output read back equal
// (round trip over a full record and over awkward strings); a valid record of each class
// passes; each field rule refuses its own fixture; the id's hex is bound to the order.

const assert = require('assert');
const R = require('../lib/rulerecords.js');

let checks = 0;
const failures = [];
function it(name, fn) {
  checks += 1;
  try { fn(); } catch (e) { failures.push(`${name}: ${e.message}`); }
}

function refuses(text, line, re) {
  try {
    R.parse(text, 'x.yaml');
  } catch (e) {
    assert.ok(e instanceof R.YamlSubsetError, `not a YamlSubsetError: ${e.message}`);
    assert.strictEqual(e.code, 'yaml-subset');
    assert.strictEqual(e.line, line, `line ${e.line}, wanted ${line}: ${e.message}`);
    assert.ok(e.message.startsWith(`x.yaml:${line}: `), e.message);
    if (re) assert.match(e.reason, re);
    return;
  }
  assert.fail(`accepted: ${JSON.stringify(text)}`);
}

// ---- the subset read ----------------------------------------------------------------

it('reads block maps, nested maps and scalars of each kind', () => {
  const got = R.parse('a: 1\nb: -2\nc: true\nd: false\ne: null\nf: ~\ng: plain text\nh:\n  i: x\n  j:\n    k: y\n');
  assert.deepStrictEqual(got, {
    a: 1, b: -2, c: true, d: false, e: null, f: null, g: 'plain text', h: { i: 'x', j: { k: 'y' } },
  });
});

it('reads a list of scalars, a list of maps, and a list at its key column', () => {
  assert.deepStrictEqual(R.parse('l:\n  - a\n  - b\n'), { l: ['a', 'b'] });
  assert.deepStrictEqual(R.parse('l:\n- a\n- b\nm: 1\n'), { l: ['a', 'b'], m: 1 });
  assert.deepStrictEqual(R.parse('t:\n  - kind: path\n    pattern: "src/**"\n  - kind: word\n    pattern: deploy\n'),
    { t: [{ kind: 'path', pattern: 'src/**' }, { kind: 'word', pattern: 'deploy' }] });
});

it('reads a list item whose value is a nested block', () => {
  assert.deepStrictEqual(R.parse('l:\n  -\n    a: 1\n  - x\n'), { l: [{ a: 1 }, 'x'] });
});

it('reads double- and single-quoted scalars with their escapes', () => {
  assert.deepStrictEqual(R.parse('a: "x \\"y\\" \\u00e9 # not a comment"\nb: \'it\'\'s: fine\'\n'),
    { a: 'x "y" \u00e9 # not a comment', b: "it's: fine" });
  assert.deepStrictEqual(R.parse('"quoted key": 1\n'), { 'quoted key': 1 });
});

it('reads comments and blank lines, and the empty collections', () => {
  assert.deepStrictEqual(R.parse('# head\n\na: [] # none\nb: {}\nc: it\'s # tail\n'), { a: [], b: {}, c: "it's" });
  assert.strictEqual(R.parse('# only a comment\n\n'), null);
});

it('keeps numbers that are not integers as strings', () => {
  assert.deepStrictEqual(R.parse('a: 1.5\nb: 007\nc: 2026-12-02\n'), { a: '1.5', b: '007', c: '2026-12-02' });
});

// ---- refused with file:line ---------------------------------------------------------

it('refuses anchors, aliases and tags', () => {
  refuses('a: &x 1\n', 1, /anchors/);
  refuses('a: 1\nb: *x\n', 2, /aliases/);
  refuses('a: !!str 1\n', 1, /tags/);
});

it('refuses flow collections other than the two empty ones', () => {
  refuses('a: [1, 2]\n', 1, /flow/);
  refuses('a:\n  b: {c: 1}\n', 2, /flow/);
});

it('refuses block scalars, document markers and directives', () => {
  refuses('a: |\n  text\n', 1, /block scalars/);
  refuses('a: >-\n  text\n', 1, /block scalars/);
  refuses('---\na: 1\n', 1, /document markers/);
  refuses('a: 1\n---\nb: 2\n', 2, /document markers/);
  refuses('a: 1\n...\n', 2, /document markers/);
  refuses('%YAML 1.2\na: 1\n', 1, /directives/);
});

it('refuses tabs, duplicate keys and unexplained indentation', () => {
  refuses('a:\n\tb: 1\n', 2, /tab/);
  refuses('a: 1\nb: 2\na: 3\n', 3, /duplicate key "a"/);
  refuses('a: 1\n   b: 2\n', 1, /": "/); // a deeper line continues the scalar (folding)
  refuses('a:\n    b: 1\n  c: 2\n', 3, /indentation/);
  refuses('  a: 1\n', 1, /column 0/);
});

it('refuses ambiguous plain scalars and unterminated quotes', () => {
  refuses('a: b: c\n', 1, /": "/);
  refuses('a: "open\n', 1, /unterminated/);
  refuses("a: 'open\n", 1, /unterminated/);
  refuses('a: - x\n', 1, /quote it/);
  refuses('a: @x\n', 1, /quote it/);
});

// A scalar may run over several lines, each more indented than its key or dash (YAML line
// folding): a line break reads as a space, each blank line between as a newline. This is how
// the personal home's seeder wraps `text` at 120 columns (its seed of 2026-11-28).
it('reads a multi-line plain scalar under a key and under a dash', () => {
  assert.deepStrictEqual(R.parse('text: Before a change, know what it reaches and keep\n  the current behaviour.\nrev: 1\n'),
    { text: 'Before a change, know what it reaches and keep the current behaviour.', rev: 1 });
  assert.deepStrictEqual(R.parse('a:\n- one\n    two\n- three\n'), { a: ['one two', 'three'] });
  assert.deepStrictEqual(R.parse('a:\n- k: one\n    two\n  m: x\n'), { a: [{ k: 'one two', m: 'x' }] });
  assert.deepStrictEqual(R.parse('t: one\n\n  two\n\n\n  three\n'), { t: 'one\ntwo\n\nthree' });
});

it('reads a multi-line single- and double-quoted scalar', () => {
  assert.deepStrictEqual(R.parse("text: 'After a change, prove nothing regressed: tests,\n  the readback. A ''#'' stays.'\nrev: 1\n"),
    { text: "After a change, prove nothing regressed: tests, the readback. A '#' stays.", rev: 1 });
  assert.deepStrictEqual(R.parse("t: 'a:\n  b' # a comment after the closing quote\n"), { t: 'a: b' });
  assert.deepStrictEqual(R.parse('t: "x \\u00e9\n    y"\n'), { t: 'x \u00e9 y' });
  assert.deepStrictEqual(R.parse('t: "x\n\n  y"\n'), { t: 'x\ny' });
  assert.deepStrictEqual(R.parse("t: 'it #1\n  holds'\n"), { t: 'it #1 holds' });
});

it('refuses what a multi-line scalar cannot hold, at the line it starts', () => {
  refuses("t: 'open\n  still open\nrev: 1\n", 1, /unterminated/);
  refuses('t: one\n  two: three\n', 1, /": "/);
  refuses('t: one\n  # a comment line\n  two\n', 1, /comment inside a multi-line scalar/);
  refuses('t: one # a comment\n  two\n', 1, /comment inside a multi-line scalar/);
  refuses('t: one\n  two # a comment\n', 1, /comment inside a multi-line scalar/);
  refuses("t: 'x'\n  y\n", 1, /after the closing quote/);
  refuses("t: 'x' # c\n  y\n", 1, /after the closing quote/);
  refuses("t: 'x\n  y' z\n", 1, /after the closing quote/);
  refuses("t: 'x\n  y'\n  z\n", 1, /after the closing quote/);
  refuses('t: "x\\\n  y"\n', 1, /escape/);
  refuses('t: []\n  x\n', 1, /flow collections/);
});

it('the writer still writes one line per scalar', () => {
  const long = 'word '.repeat(60).trim();
  assert.strictEqual(R.dump({ t: long }).split('\n').filter(Boolean).length, 1);
});

it('refuses a list item where a key was expected and a line that is no entry', () => {
  refuses('a: 1\n- b\n', 2, /list item/);
  refuses('just words\n', 1, /key: value/);
});

// ---- the writer ---------------------------------------------------------------------

function canary(over = {}) {
  const orderId = 'ord-72185b98';
  const rec = {
    id: R.ruleId('PR', '2026-11-28', orderId, 3),
    rev: 1,
    state: 'active',
    text: 'Open web pages in Safari; never drive the operator\'s Chrome profile.',
    topic: 'browser.safari',
    values: { browser: 'safari' },
    class: 'enforced',
    binding: true,
    gate: {
      kind: 'hook',
      ownerRepo: 'ssheleg/sshlg-skills',
      locate: 'PreToolUse:mcp__claude-in-chrome__navigate',
      failMode: 'closed',
      bad: { invoke: { event: 'PreToolUse', toolName: 'mcp__claude-in-chrome__navigate', toolInput: { url: 'https://x.test' } }, expect: 'refuse', expectCode: null },
      good: { invoke: { event: 'PreToolUse', toolName: 'Read', toolInput: { file_path: '/tmp/a' } }, expect: 'allow', expectCode: null },
      degraded: null,
    },
    scope: { sides: ['personal'], runtimes: [], machines: [], spaces: [], roles: [], projects: [] },
    load: 'always',
    triggers: [],
    origin: null,
    source: { date: '2026-11-28', channel: 'claude-code', orderId, orderSeq: 3, wordsRef: 'W-0123456789ab' },
    supersedes: [],
    narrows: null,
    recallQuery: null,
    recordedAt: '2026-11-30T12:00:00Z',
    recordedBy: { tool: 'sshlg-skills rules add', project: 'sshlg-personal-os' },
  };
  return Object.assign(rec, over);
}
const HOME = { home: 'personal', side: 'personal', repo: 'ssheleg/sshlg-personal-os' };

it('dump writes the subset parse reads back equal (a full record)', () => {
  const rec = canary();
  const text = R.dump(rec);
  assert.deepStrictEqual(R.parse(text, 'r.yaml'), rec);
  assert.ok(!/[[{]/.test(text.replace(/: \[\]$|: \{\}$/gm, '')), 'no flow collection beyond the empty ones');
});

it('dump quotes every string a plain scalar would misread', () => {
  const awkward = {
    a: 'true', b: '12', c: 'null', d: '', e: 'x: y', f: '- dash', g: '#hash', h: 'trail ', i: 'a # b',
    j: "it's", k: '"q"', l: '[]', m: '2026-12-02', n: 'line\nbreak', o: 'é', p: '*star', q: '~',
  };
  assert.deepStrictEqual(R.parse(R.dump(awkward)), awkward);
});

it('dump writes lists of lists and empty members, and refuses what the subset lacks', () => {
  const v = { a: [[1, 2], [], {}, { b: [] }], c: { d: {} } };
  assert.deepStrictEqual(R.parse(R.dump(v)), v);
  assert.throws(() => R.dump([1]), /one map/);
  assert.throws(() => R.dump({ a: 1.5 }), /safe integers/);
});

it('dump is stable: three writes of the same record give one text', () => {
  const t1 = R.dump(canary());
  const t2 = R.dump(R.parse(t1));
  const t3 = R.dump(R.parse(t2));
  assert.strictEqual(t1, t2);
  assert.strictEqual(t2, t3);
});

// ---- rule/1 -------------------------------------------------------------------------

it('a valid enforced, watched and advice record passes', () => {
  assert.deepStrictEqual(R.validateRule(canary(), HOME), []);
  assert.deepStrictEqual(R.validateRule(canary({ class: 'watched', gate: { probe: '2.1' } }), HOME), []);
  assert.deepStrictEqual(R.validateRule(canary({ class: 'advice', binding: false, gate: null }), HOME), []);
});

it('the fixed and base id forms pass', () => {
  for (const id of ['PR-CANARY', 'PR-DRILL-20261202', 'OC-07', 'AR-R33', 'AR-R33.O17']) {
    const errs = R.validateRule(canary({ id }), HOME);
    assert.deepStrictEqual(errs, [], `${id}: ${errs.join('; ')}`);
  }
});

it('ruleId derives the hex from orderId:orderSeq and refuses bad input', () => {
  const id = R.ruleId('OR', '2026-12-02', 'o1', 0);
  assert.match(id, /^OR-20261202-[0-9a-f]{10}$/);
  assert.strictEqual(id.slice(-10), require('crypto').createHash('sha256').update('o1:0').digest('hex').slice(0, 10));
  assert.throws(() => R.ruleId('ZZ', '2026-12-02', 'o1', 0), /prefix/);
  assert.throws(() => R.ruleId('PR', '20261202', 'o1', 0), /date/);
});

function rejects(over, re, home = HOME) {
  const errs = R.validateRule(canary(over), home);
  assert.ok(errs.some((e) => re.test(e)), `no reason matching ${re}: ${JSON.stringify(errs)}`);
}

it('refuses an id of no form, and a dated id whose hex is another order\'s', () => {
  rejects({ id: 'PR-2026-x' }, /no rule\/1 id form/);
  rejects({ id: R.ruleId('PR', '2026-11-28', 'other', 3) }, /sha256/);
});

it('refuses unknown and missing fields', () => {
  rejects({ extra: 1 }, /unknown field "extra"/);
  const rec = canary();
  delete rec.narrows;
  assert.ok(R.validateRule(rec, HOME).some((e) => /missing field "narrows"/.test(e)));
});

it('refuses text that is long, carries an em dash, or is not English', () => {
  rejects({ text: 'x'.repeat(401) }, /at most 400/);
  rejects({ text: 'one \u2014 two' }, /em dash/);
  rejects({ text: '\u041f\u0440\u0430\u0432\u0438\u043b\u043e' }, /not English/);
  rejects({ text: '  ' }, /non-empty/);
});

it('refuses bad rev, state, class, load and binding', () => {
  rejects({ rev: 0 }, /rev/);
  rejects({ state: 'draft' }, /state/);
  rejects({ class: 'soft' }, /class/);
  rejects({ load: 'never' }, /load/);
  rejects({ binding: 'yes' }, /binding/);
  rejects({ values: {} }, /at least one values key/);
});

it('refuses a scope whose sides are empty, foreign or malformed', () => {
  const scope = (sides) => ({ scope: { sides, runtimes: [], machines: [], spaces: [], roles: [], projects: [] } });
  rejects(scope([]), /may not be empty/);
  rejects(scope(['org:passioncode']), /home's side/);
  rejects(scope(['personal', 'org:x']), /home's side/);
  rejects(scope(['Org X']), /malformed side/);
  rejects({ scope: { sides: ['personal'] } }, /scope\.runtimes must be a list/);
});

it('refuses a gate that does not fit the class', () => {
  rejects({ class: 'advice', binding: false }, /null for an advice rule/);
  rejects({ class: 'watched', gate: { probe: '2.1', output: 'x' } }, /\{probe\} or \{output\}/);
  rejects({ gate: null }, /required for a enforced rule/);
  const g = canary().gate;
  rejects({ gate: Object.assign({}, g, { kind: 'cron' }) }, /gate\.kind/);
  rejects({ gate: Object.assign({}, g, { failMode: 'open' }) }, /failMode/);
  rejects({ gate: Object.assign({}, g, { bad: { invoke: {}, expect: 'refuse' } }) }, /gate\.bad\.invoke/);
  rejects({ gate: Object.assign({}, g, { failMode: 'open-declared' }) }, /gate\.degraded/);
});

it('refuses malformed triggers and a topic rule with none', () => {
  rejects({ triggers: [{ kind: 'regex', pattern: 'x' }] }, /triggers\[0\]/);
  rejects({ load: 'topic', triggers: [] }, /at least one trigger/);
});

it('refuses an origin without both authority fields', () => {
  rejects({ origin: { home: 'agent', id: 'AR-R33', authority: { decision: 'D-30' } } }, /decision and check/);
  rejects({ origin: 'agent' }, /origin must be/);
  assert.deepStrictEqual(R.validateRule(canary({
    origin: { home: 'agent', id: 'AR-R33', authority: { decision: 'D-30', check: { sourceId: 'AR-R33' } } },
  }), HOME), []);
});

it('refuses a malformed source, wordsRef, supersedes, narrows and recording', () => {
  const src = canary().source;
  rejects({ source: Object.assign({}, src, { date: '28.11.2026' }) }, /source\.date/);
  rejects({ source: Object.assign({}, src, { wordsRef: 'his words' }) }, /wordsRef/);
  rejects({ source: Object.assign({}, src, { orderSeq: -1 }) }, /orderSeq/);
  rejects({ supersedes: ['nope'] }, /supersedes/);
  const self = canary();
  assert.ok(R.validateRule(Object.assign(self, { supersedes: [self.id] }), HOME).some((e) => /itself/.test(e)));
  rejects({ narrows: 'nope' }, /narrows/);
  rejects({ recordedAt: '2026-11-30 12:00' }, /recordedAt/);
  rejects({ recordedBy: { tool: 'x' } }, /recordedBy/);
});

it('never throws on input that is not a record', () => {
  for (const v of [null, 1, 'x', [], undefined]) assert.ok(R.validateRule(v, HOME).length >= 1);
});

it('validateHome reads {home, side, repo} and refuses the rest', () => {
  assert.deepStrictEqual(R.validateHome(HOME), []);
  assert.ok(R.validateHome({ home: 'x', side: 'Personal', repo: 'r' }).some((e) => /malformed/.test(e)));
  assert.ok(R.validateHome({ home: 'x', side: 'personal' }).some((e) => /needs repo/.test(e)));
  assert.ok(R.validateHome({ home: 'x', side: 'personal', repo: 'r', extra: 1 }).some((e) => /unknown key/.test(e)));
  assert.ok(R.validateHome(null).length === 1);
});

it('a record read from its file validates the same as the object', () => {
  const rec = R.parse(R.dump(canary()), 'PR.yaml');
  assert.deepStrictEqual(R.validateRule(rec, R.parse('home: personal\nside: personal\nrepo: ssheleg/sshlg-personal-os\n')), []);
});

if (failures.length) {
  console.error(`FAIL: rulerecords, ${failures.length} of ${checks}`);
  for (const f of failures) console.error(`  ${f}`);
  process.exit(1);
}
console.log(`OK (${checks} checks)`);
