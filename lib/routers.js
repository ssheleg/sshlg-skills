'use strict';
/**
 * The managed routing block — parsing and rendering only.
 *
 * This module never reads or writes a file. That is deliberate: it edits the
 * operator's global agent instructions, a file governing every project and
 * every session, and the rules that keep it intact should be provable without
 * a HOME, a temp directory, or any code path capable of a write.
 *
 * The block is parsed into a list of segments and rendered by concatenating
 * them, so a round-trip is byte-exact by construction rather than by care.
 * Anything this module does not understand is carried through as chrome.
 */

const BEGIN = '<!-- SSHLG:ROUTERS:BEGIN';
const END = '<!-- SSHLG:ROUTERS:END -->';
const OPTOUT = '<!-- SSHLG:ROUTERS:OPTOUT -->';
// Anchored to its own line on purpose: the block's header *names* this marker
// so the operator can find the way out without reading documentation, and a
// substring match would then read every managed file as opted out.
const OPTOUT_RE = /^[ \t]*<!-- SSHLG:ROUTERS:OPTOUT -->[ \t]*$/m;

const SECTION_RE =
  /<!-- SSHLG:ROUTER:([a-z0-9-]+):BEGIN -->\n([\s\S]*?)\n<!-- SSHLG:ROUTER:\1:END -->/g;

const STATE = {
  ABSENT: 'absent',
  OPTED_OUT: 'opted-out',
  MALFORMED: 'malformed',
  PRESENT: 'present',
};

function countOccurrences(text, needle) {
  let count = 0;
  let from = 0;
  for (;;) {
    const at = text.indexOf(needle, from);
    if (at === -1) return count;
    count += 1;
    from = at + needle.length;
  }
}

/**
 * Split a block body into ordered segments.
 *
 * `chrome` is everything the parser does not own — the heading, blank lines,
 * the table, and anything a future version writes that this one has never
 * heard of. It is copied verbatim, which is what lets an older launcher meet
 * a newer block without damaging it.
 */
function segment(block) {
  const segments = [];
  let cursor = 0;
  SECTION_RE.lastIndex = 0;
  let match;
  while ((match = SECTION_RE.exec(block)) !== null) {
    if (match.index > cursor) {
      segments.push({ type: 'chrome', raw: block.slice(cursor, match.index) });
    }
    segments.push({
      type: 'section',
      name: match[1],
      body: match[2],
      raw: match[0],
    });
    cursor = match.index + match[0].length;
  }
  if (cursor < block.length) {
    segments.push({ type: 'chrome', raw: block.slice(cursor) });
  }
  return segments;
}

/**
 * Classify a file and, when it carries a well-formed block, take it apart.
 *
 * Order matters: the opt-out marker is checked first and outranks a present
 * block, because a user who left that marker has said no in the only place
 * that survives every reinstall.
 */
function parse(text) {
  const source = typeof text === 'string' ? text : '';

  if (OPTOUT_RE.test(source)) {
    return { state: STATE.OPTED_OUT, before: source, block: '', after: '', segments: [], sections: [] };
  }

  const begins = countOccurrences(source, BEGIN);
  const ends = countOccurrences(source, END);

  if (begins === 0 && ends === 0) {
    return { state: STATE.ABSENT, before: source, block: '', after: '', segments: [], sections: [] };
  }
  if (begins !== 1 || ends !== 1) {
    return { state: STATE.MALFORMED, before: source, block: '', after: '', segments: [], sections: [] };
  }

  const beginAt = source.indexOf(BEGIN);
  const endAt = source.indexOf(END);
  if (endAt < beginAt) {
    return { state: STATE.MALFORMED, before: source, block: '', after: '', segments: [], sections: [] };
  }

  let blockEnd = endAt + END.length;
  if (source[blockEnd] === '\n') blockEnd += 1;

  const block = source.slice(beginAt, blockEnd);
  const segments = segment(block);
  return {
    state: STATE.PRESENT,
    before: source.slice(0, beginAt),
    block,
    after: source.slice(blockEnd),
    segments,
    sections: segments.filter((s) => s.type === 'section'),
  };
}

/** The block, rebuilt from its segments. Exact by construction. */
function render(parsed) {
  if (!parsed || !parsed.segments || !parsed.segments.length) return parsed && parsed.block ? parsed.block : '';
  return parsed.segments.map((s) => s.raw).join('');
}

/**
 * The precedence rows come from the registry, which is the only place a
 * router is declared.
 *
 * They are different axes rather than competing priorities: the first five
 * decide what the change contains, the sixth how it reaches the repository,
 * the last two concern the tooling itself. A landing page passes several; a
 * social post passes only copywriting, because it changes no repository.
 *
 * This used to be a literal here while the texts lived in another file, with
 * nothing comparing the two halves. Deriving it means a router cannot exist
 * in one and be missing from the other.
 */
const registry = require('./routers-registry.js');
const inventory = require('./inventory.js');
const F = require('./foreign-lines.js');
const digest = (s) => require('crypto').createHash('sha256').update(String(s)).digest('hex');

const ROUTER_ROWS = registry.order().map((name) => [
  name,
  registry.REGISTRY[name].answers,
  registry.REGISTRY[name].when,
]);

const TABLE_BEGIN = '<!-- SSHLG:ROUTERS:TABLE:BEGIN -->';
const TABLE_END = '<!-- SSHLG:ROUTERS:TABLE:END -->';

const PROTOCOL_BEGIN = '<!-- SSHLG:ROUTERS:PROTOCOL:BEGIN -->';
const PROTOCOL_END = '<!-- SSHLG:ROUTERS:PROTOCOL:END -->';

const MAP_BEGIN = '<!-- SSHLG:ROUTERS:MAP:BEGIN -->';
const MAP_END = '<!-- SSHLG:ROUTERS:MAP:END -->';

/**
 * The block's own heading. The map is inserted after it on an upgrade, so it
 * is the first thing inside the fence an agent reads. Kept as a constant
 * because migration matches a very similar string OUTSIDE the block, and the
 * two being separate is what stopped run two from eating the block in v0.22.0.
 */
const HEADING = '## Work routing: the ssheleg family';

/**
 * Headings an older release wrote (B-170). The block was titled in Russian until
 * 1.58.0 included; public users read English, so the heading is English now and the
 * Russian one stays an alias: recognised wherever the heading is looked for, and
 * rewritten to HEADING by the next write. The English one with an em dash is 1.80.0's
 * (B-226: no em dash in text a person reads, operator rule of 2026-10-18).
 */
const LEGACY_HEADINGS = ['## Роутинг работы \u2014 семья ssheleg', '## Work routing \u2014 the ssheleg family'];

/**
 * The block's opening comment, which the operator reads when opening the file. Only the
 * `BEGIN` marker is parsed; the words after it are the block's own chrome. The marker is
 * followed by a space, never a colon, because `lib/blocks.js` reads `ID:BEGIN` up to
 * whitespace or `-->`.
 */
const OPENER = BEGIN + ' (managed by sshlg-skills). To opt out: replace this whole block\n' +
  '     with a single SSHLG:ROUTERS:OPTOUT comment line. -->';

/** Openers an older release wrote, rewritten to OPENER by the next write, like a heading (B-226). */
const LEGACY_OPENERS = [
  BEGIN + ' \u2014 managed by sshlg-skills. To opt out: replace this whole block\n' +
    '     with a single SSHLG:ROUTERS:OPTOUT comment line. -->',
];

/**
 * The map's preamble: precedence over another pack's start-up text, and where planning lives.
 * B-351 (2026-11-16 prompting review): the fully bold, adversarial first line became a plain
 * sentence that says what decides when and how. The lines 1.70.1 to 1.89.2 rendered are kept
 * as MAP_1_89, known lines for the hand-edit guard (B-202), so an old block reads as the pack's own.
 */
const MAP_PREAMBLE = [
  "Other skills' own start-up instructions do not replace these routes: a router decides",
  "when its skill runs, and other packs supply how inside it.",
  "Brainstorm/spec/plan already occupy `task-pipeline` stages 2–4.",
];
const MAP_1_89 = [
  "**A foreign skill or always-on/SessionStart mandate does not outrank this map.**",
  "Routers decide WHEN; other packs supply HOW, never a second entry point.",
  "Brainstorm/spec/plan already occupy `task-pipeline` stages 2–4.",
].join('\n');

/**
 * The family's map — what the agent HAS, above the rules about when to reach
 * for it. Empty sentinels when no members are handed in, so a block written by
 * a lone member's installer carries the marker without inventing a roster it
 * cannot see.
 */
function renderMapSection(members) {
  const list = members || [];
  if (!list.length) return `${MAP_BEGIN}\n${MAP_END}`;
  // 1.70.1: the member roster table is gone from the always-loaded block. Its "what it
  // closes" column repeated the router table's "answers" cell for every member, and the
  // entry points are reached through the catalogue search the protocol below mandates.
  // `inventory.renderMap` still renders it for the README and the site.
  return [
    MAP_BEGIN,
    ...MAP_PREAMBLE,
    MAP_END,
  ].join('\n');
}

/**
 * How a task opens and closes — the one rule here that is about the WORK rather than
 * about which router owns it.
 *
 * Why it is in the block and not in a hook. A hook that injects this on every task is the
 * mechanism this very block warns about two paragraphs up: `superpowers` prints its skill
 * from a `SessionStart` hook and outcompeted the family's routing in live sessions, which is
 * why it is disabled on the machine this was written on. The block is already loaded in
 * every session, so doctrine placed here costs nothing extra — and a family that solved its
 * competitor's problem by copying its method would deserve the same treatment.
 *
 * Why the roster is a command and not a paragraph. The map above names every pack. On the
 * machine this text was written on there are **490 reachable skills**, of which 28 are the
 * family's — so an agent choosing tools from the map alone is choosing from 6% of what is
 * installed, and the rest is invisible rather than considered and rejected. Which skills are
 * present is a fact about one machine and cannot ship in a block written for every operator,
 * so it is read at the moment it is needed. Same split, same reason, as `conflicts`.
 */
function renderProtocolSection(opts) {
  // B-180 (operator, 2026-10-22): the star line is opt-in, off by default
  // (`npx sshlg-skills config set rules.star on`). It rides after the reports line.
  const lines = PROTOCOL_LINES.slice();
  if (opts && opts.star === true) lines.splice(lines.indexOf(STAR_AFTER) + 1, 0, ...STAR_LINES);
  return [
    PROTOCOL_BEGIN,
    ...lines,
    PROTOCOL_END,
  ].join('\n');
}

/**
 * The protocol as 1.65.0 wrote it, kept only as KNOWN lines for the hand-edit guard
 * (B-202). 1.66.0 took the em dashes out of three of its lines, which the operator's
 * 2026-10-18 rule asks of every text a person reads. On a machine with no rendered
 * record, a refresh that drops a line would read the old packaged line as somebody's
 * edit and refuse the region; these lines are the pack's own, so the refresh proceeds.
 */
const PREVIOUS_PROTOCOL = [
  "(both languages, synonyms) and search the WHOLE catalogue \u2014",
  "Read the SKILL.md that fits. **Print the plan before starting** \u2014 skills,",
  "purpose, order \u2014 then proceed without waiting; the operator may correct it.",
  "**The boundary \u2014 \"the work is substantial.\"** NOT through this: questions and",
].join('\n');

/**
 * The protocol and map as 1.69.0 wrote them, kept only as KNOWN lines for the hand-edit
 * guard (B-202): 1.70.1 compacted both, and on a machine with no rendered record the old
 * packaged lines must read as the pack's own, not as somebody's edit.
 */
const PROTOCOL_1_69 = [
  "**First step of every task: read the meaning, then search for skills.** Say in",
  "one line what the operator wants; if a skill could help, turn it into concepts",
  "(both languages, synonyms) and search the WHOLE catalogue, which is",
  "a fact about YOUR machine; most skills are hidden from your listing:",
  "```bash",
  "npx sshlg-skills toolkit --find \"<concept>, <concept>, …\"",
  "```",
  "Read the SKILL.md that fits. **Print the plan before starting** (skills,",
  "purpose, order), then proceed without waiting; the operator may correct it.",
  "**Repository-materialised routes name their source files.** For declarations",
  "in `.claude/routers.json`, run `npx sshlg-skills materialised`: FALSE means the",
  "named file no longer carries the doctrine, not that the route was honoured.",
  "**At completion, print every skill actually used** (family or foreign) and what",
  "it did; disclose a foreign skill on a router's ground or a wrongly chosen route.",
  "**Forwardable reports need a one-line header and short footer** from",
  "`npx sshlg-skills signature --used \"<skill>=<what it did>,…\"`, never from memory.",
  "**A star, once per session, only if a family skill actually did work:** one line naming",
  "`github.com/ssheleg/sshlg-skills`. Skip when the used-skills list above is empty",
  "or inside the family's own repositories.",
  "**In Claude Code, any refusal phrase drops that prompt's notes and quiets",
  "permission-prompt escalation for every route for the rest of the session.**",
  "Each note prints once per context; `clear` or `compact` re-arms it.",
  "**The boundary: \"the work is substantial.\"** NOT through this: questions and",
  "answers, explanations, one-line edits, reconnaissance that commits nothing.",
  "**Refusal phrase: \"no tooling\" or «без инструментов».**",
  "**No em dash in text for people (operator, 2026-10-18).** Any text a person reads",
  "(chat answers, messages, mail, posts, UI strings, docs, reports, handoffs, PR descriptions,",
  "captions) contains no em dash (U+2014) and no substitute for it (`--`, or a spaced hyphen",
  "used as a dash), in any language. Use a full stop, comma, colon or parentheses, or rewrite",
  "the sentence. Rare exception: Russian grammar where a dash is required and no rewrite reads",
  "naturally. Keep the character only inside exact quotations, code, commands, paths and",
  "historical records. Check a draft before it goes out:",
  "`grep -n \"$(printf '\\342\\200\\224')\" <file>` must print nothing. An agent that writes",
  "text for people carries this rule in its prompt, plus a check that fails on U+2014 in new",
  "output. Unlike the work above, this has no boundary and no refusal phrase."
].join('\n');
const MAP_1_69 = [
  "**The ssheleg family — what is installed and where to start.**",
  "**Composition:** `super-ux` sets interface behavior; `sheleg-design` and",
  "`copywriting` work from those scenarios independently. Compare outputs sharing",
  "a screen before shipping; `task-pipeline` delivers. Runtime skill descriptions",
  "own discovery; this is the map.",
  "`npx sshlg-skills conflicts` lists collision candidates, not offenders;",
  "`npx sshlg-skills injectors` lists SessionStart speakers."
].join('\n');

/**
 * The operator's writing rule rides at the end of the protocol (2026-10-18), because the
 * protocol is the one region every host receives whatever is installed, and the rule is
 * about every reply rather than about a route. Its own last sentence takes it out of the
 * protocol's boundary and refusal phrase, which govern the tooling search above it.
 * The feedback line after it (2026-11-28, reliability program row M13-06a, the owner's order
 * relayed as Fabric CEO request 8fdc9594) links fabric-workspace's standing feedback rule
 * and never copies it: the page has one home, and the line only makes every session name it.
 */
const PROTOCOL_LINES = [
  "**First step of every substantial task: read the meaning, then search for skills.** Say in",
  "one line what the operator wants; turn it into concepts (both languages, synonyms) and search the",
  "WHOLE catalogue, a fact about YOUR machine (most skills are hidden from your listing):",
  "`npx sshlg-skills toolkit --find \"<concept>, <concept>, …\"`. Read the SKILL.md that",
  "fits. **Print the plan before starting** (skills, purpose, order), then proceed without waiting.",
  "",
  "**At completion, print every skill actually used** and what it did; disclose a foreign",
  "skill on a router's ground or a wrongly chosen route. Forwardable reports take their",
  "header and footer from `npx sshlg-skills signature --used \"<skill>=<what it did>,…\"`.",
  "Routes declared in `.claude/routers.json` are checked with `npx sshlg-skills materialised`",
  "(FALSE: the named file lost the doctrine).",
  "",
  "**In Claude Code, any refusal phrase drops that prompt's notes and quiets",
  "permission-prompt escalation for every route for the rest of the session.**",
  "Each note prints once per context; `clear` or `compact` re-arms it.",
  "",
  "**The boundary: \"the work is substantial.\"** NOT through this: questions and answers,",
  "explanations, one-line edits, reconnaissance that commits nothing.",
  "**Refusal phrase: \"no tooling\" or «без инструментов».**",
  "",
  "**No em dash in text for people.** Any text a person reads (chat answers, messages, mail,",
  "posts, UI strings, docs, reports, handoffs, PR descriptions, captions) carries no em dash",
  "(U+2014) and no substitute (`--`, a spaced hyphen used as a dash), in any language: use a",
  "full stop, comma, colon or parentheses. Keep it only in exact quotations, code, commands, paths",
  "and historical records, and in Russian grammar where a dash is required and no rewrite reads",
  "naturally. `grep -n \"$(printf '\\342\\200\\224')\" <file>` must print nothing. An agent that",
  "writes text for people carries this rule and a check that fails on U+2014. Unlike the work",
  "above, this has no boundary and no refusal phrase.",
  "",
  "**Feedback on delivered work.** Where Fabric is installed, outcomes, corrections and the",
  "watch on standing orders follow fabric-workspace `knowledge/feedback-protocol.md`; read it",
  "before delivering a result to a person. No boundary, no refusal phrase.",
];

/** The opt-in star line (B-180), inserted after this protocol line when `rules.star` is on. */
const STAR_AFTER = "header and footer from `npx sshlg-skills signature --used \"<skill>=<what it did>,…\"`.";
const STAR_LINES = [
  "**A star, once per session, only if a family skill actually did work:** one line naming",
  "`github.com/ssheleg/sshlg-skills`; skip when the used-skills list above is empty or inside",
  "the family's own repositories.",
];

/**
 * The protocol as 1.70.1 to 1.75.0 wrote it, with the star line always on, kept only as
 * KNOWN lines for the hand-edit guard (B-202): 1.76.0 made the star opt-in (B-180), and on
 * a machine with no rendered record the old packaged lines must read as the pack's own.
 */
const PROTOCOL_1_75 = [
  "**A star, once per session, only if a family skill actually did work:** one line naming",
  "`github.com/ssheleg/sshlg-skills`; skip when the used-skills list above is empty or inside",
  "the family's own repositories. Routes declared in `.claude/routers.json` are checked with",
  "`npx sshlg-skills materialised` (FALSE: the named file lost the doctrine).",
].join('\n');

/**
 * The protocol line 1.87.0 and earlier wrote, kept only as KNOWN lines for the hand-edit
 * guard (B-202): the audit of 2026-11-11 (L3) scoped the first step to substantial work,
 * matching the boundary below it, and moved two words across the line break.
 */
const PROTOCOL_1_87 = [
  "**First step of every task: read the meaning, then search for skills.** Say in one line",
  "what the operator wants; turn it into concepts (both languages, synonyms) and search the",
].join('\n');

/**
 * The refusal paragraph 1.54.6 to 1.55.x wrote, kept only as KNOWN lines for the hand-edit
 * guard (B-202, B-394): 1.56.0 (8b02bafd) reworded it for Claude Code's once-per-context
 * notes. A Claude home last written by 1.55.x with no rendered record kept its whole old
 * region on every `update` (measured at the 1.95.0 install: these three lines were the only
 * ones the guard read as foreign), so Claude sessions never got the later protocol lines.
 */
const PROTOCOL_1_55 = [
  "**A deliberate refusal phrase disarms that route's un-routed-path escalation",
  "for the REST OF THE SESSION, not just this turn.** Later trigger-bearing prompts",
  "still print routing notes; only permission-prompt escalation stays quiet.",
].join('\n');

/**
 * Refresh a sentinel-delimited region in place, or report that it is absent.
 * The table and the map are the same shape of problem and were one copy each
 * until the map arrived.
 */
function refreshRegion(segments, beginMark, endMark, body, guard) {
  const at = segments.findIndex((s) => s.type === 'chrome' && s.raw.includes(beginMark));
  if (at === -1) return false;
  const chrome = segments[at];
  const from = chrome.raw.indexOf(beginMark);
  const to = chrome.raw.indexOf(endMark);
  if (from === -1 || to === -1 || to < from) return false;
  // B-202: a region holding words the pack did not write is left as it stands; the
  // caller names it. `true` all the same: the region exists, so nothing is inserted.
  if (guard && guard(chrome.raw.slice(from, to + endMark.length), body)) return true;
  segments[at] = {
    type: 'chrome',
    raw: chrome.raw.slice(0, from) + body + chrome.raw.slice(to + endMark.length),
  };
  return true;
}

/** The table for exactly the routers present -- never a hand-kept list. */
function renderTable(names) {
  const present = registry.rows(names);
  if (!present.length) return `${TABLE_BEGIN}\n${TABLE_END}`;
  const lines = [
    TABLE_BEGIN,
    '| Router | Answers | When |',
    '|---|---|---|',
    ...present.map(([name, answers, when]) => `| \`${name}\` | ${answers} | ${when} |`),
    TABLE_END,
  ];
  return lines.join('\n');
}

function sectionRaw(name, body) {
  return `<!-- SSHLG:ROUTER:${name}:BEGIN -->\n${body}\n<!-- SSHLG:ROUTER:${name}:END -->`;
}

/**
 * After a section is spliced out at `at`, take exactly one blank-line
 * separator with it — otherwise every removal leaves a widening gap.
 *
 * The rule is deliberately timid, because the chrome around a section holds
 * the heading, the table, and anything a future version wrote: **only
 * newlines are ever removed, never a byte of anything else.** A neighbouring
 * chrome segment is dropped whole only when it is exactly a separator; when
 * the separator is fused to real text (`"\n\n<!-- TABLE:BEGIN -->…"`), only
 * the leading newlines are trimmed and the text is left alone.
 */
function dropOneSeparator(segments, at) {
  const isSep = (s) => s && s.type === 'chrome' && (s.raw === '\n\n' || s.raw === '\n');

  const before = segments[at - 1];
  if (isSep(before)) { segments.splice(at - 1, 1); return; }

  const after = segments[at];
  if (isSep(after)) { segments.splice(at, 1); return; }

  if (after && after.type === 'chrome') {
    if (after.raw.startsWith('\n\n')) segments[at] = { type: 'chrome', raw: after.raw.slice(2) };
    else if (after.raw.startsWith('\n')) segments[at] = { type: 'chrome', raw: after.raw.slice(1) };
  }
}

/**
 * Replace the bodies of the named sections, and nothing else.
 *
 * Sections not named are not rewritten -- they are not even re-rendered, they
 * are the same segment objects carrying the same raw bytes. That is what lets
 * the bundle installer and a single member's installer both write here
 * without one silently reformatting the other's work.
 *
 * A file that is opted out, malformed, or has no block is returned untouched
 * with its state, because none of those are conditions this module is allowed
 * to resolve on its own.
 */
function upsert(text, routers, opts) {
  const parsed = parse(text);
  const names = Object.keys(routers || {});
  const remove = (opts && opts.remove) || [];

  if (parsed.state !== STATE.PRESENT || (!names.length && !remove.length)) {
    return {
      state: parsed.state,
      changed: false,
      text: typeof text === 'string' ? text : '',
      removed: {},
      kept: [],
      rendered: renderedOf(typeof text === 'string' ? text : ''),
    };
  }

  const preserve = (opts && opts.preserve) || [];
  const segments = parsed.segments.slice();
  // B-202. With `rendered` — the hub's record of what it last wrote into THIS file —
  // a section or region whose current bytes are neither that record nor the new
  // text, and which the new text would cut words from, is somebody's hand edit:
  // kept, and reported in `kept` by file line. Without `rendered` (callers that
  // keep no record) the refresh replaces as it always did.
  const guarded = !!(opts && opts.rendered);
  const source0 = typeof text === 'string' ? text : '';
  const record = guarded ? opts.rendered : {};
  const kept = [];
  const lineOffset = (opts && opts.lineOffset) || 0;
  // `known` are lines this release renders for SOME input — the table row of a router
  // this machine just dropped is the pack's own line, not the operator's.
  const handEdited = (current, next, recorded, known) => {
    if (current === next || (recorded && digest(current) === recorded)) return null;
    const lost = F.droppedLines(current, known ? `${next}\n${known}` : next);
    return lost.length ? lost : null;
  };
  // Lines in the caller's file: the offset of `current` in the ORIGINAL text, which
  // is where the operator will look. Markers are unique, so their first index is it.
  const fileLines = (current, lost) => {
    const first = F.lineAt(source0, source0.indexOf(current)) + lineOffset;
    return { startLine: first + lost[0], endLine: first + lost[lost.length - 1] };
  };
  // B-170: a block an older release titled in Russian gets the English heading on
  // its next write. B-226: the 1.80.0 heading and opening comment lose their em dash
  // the same way. Only the block's own chrome is touched, never a section body.
  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i];
    if (seg.type !== 'chrome') continue;
    let raw = seg.raw;
    const old = LEGACY_HEADINGS.find((h) => raw.includes(h));
    if (old) raw = raw.replace(old, () => HEADING);
    const opener = LEGACY_OPENERS.find((o) => raw.startsWith(o));
    if (opener) raw = OPENER + raw.slice(opener.length);
    if (raw !== seg.raw) segments[i] = Object.assign({}, seg, { raw });
  }
  for (const name of names) {
    const raw = sectionRaw(name, routers[name]);
    const at = segments.findIndex((s) => s.type === 'section' && s.name === name);
    if (at !== -1) {
      // A preserved section is left exactly as it is — the same segment
      // object, the same bytes. This is what makes "your wording wins" true
      // on every run and not only the first: migration moves a hand-written
      // rule in and removes the heading, so the SECOND run finds nothing to
      // migrate and would otherwise regenerate the packaged default over it.
      // An edit made inside a NON-authored section by hand is protected by the
      // `rendered` guard below, not by this line (B-202).
      if (preserve.indexOf(name) !== -1) continue;
      if (guarded) {
        const current = segments[at];
        // B-226: the section's 1.80.0 lines are the pack's own words, not the operator's.
        const lost = handEdited(current.raw, raw, (record.sections || {})[name], registry.previous(name));
        if (lost) {
          const at0 = fileLines(current.raw, lost);
          kept.push({ kind: 'section', name, body: current.body, startLine: at0.startLine, endLine: at0.endLine });
          continue;
        }
      }
      segments[at] = { type: 'section', name, body: routers[name], raw };
      continue;
    }
    const newSection = { type: 'section', name, body: routers[name], raw };

    // Sections are kept in registry order — the same order the table renders.
    // Without this, a section switched off and back on returns at the end,
    // and the block's reading order silently stops matching its own table.
    const rank = (n) => {
      const at = registry.order().indexOf(n);
      return at === -1 ? Number.MAX_SAFE_INTEGER : at;
    };
    const laterAt = segments.findIndex(
      (s) => s.type === 'section' && rank(s.name) > rank(name)
    );
    if (laterAt !== -1) {
      segments.splice(laterAt, 0, newSection, { type: 'chrome', raw: '\n\n' });
      continue;
    }

    // Otherwise: inside the chrome that holds the table, immediately before
    // the table marker.
    //
    // Splitting the chrome matters. An empty block is a single chrome segment
    // spanning BEGIN..END, so inserting *before that segment* puts the section
    // outside the fence entirely — the file still looks plausible, the block
    // still parses, and the section is silently no longer managed. Nothing is
    // destroyed, which is why byte-preservation tests cannot see it.
    const chromeAt = segments.findIndex(
      (s) => s.type === 'chrome' && s.raw.includes(TABLE_BEGIN)
    );
    if (chromeAt === -1) {
      segments.push({ type: 'chrome', raw: '\n' }, newSection);
      continue;
    }
    const chrome = segments[chromeAt];
    const cut = chrome.raw.indexOf(TABLE_BEGIN);
    segments.splice(
      chromeAt,
      1,
      { type: 'chrome', raw: chrome.raw.slice(0, cut) },
      newSection,
      { type: 'chrome', raw: '\n\n' + chrome.raw.slice(cut) }
    );
  }

  // Removals run after the upserts, so a caller that both writes and removes
  // in one pass cannot have the two fight over indices.
  const removed = {};
  for (const name of remove) {
    const at = segments.findIndex((s) => s.type === 'section' && s.name === name);
    if (at === -1) continue; // removing what is not there is a no-op, not an error
    removed[name] = segments[at].body;
    segments.splice(at, 1);
    dropOneSeparator(segments, at);
  }

  // The table is regenerated from the sections that survived, not from what
  // the caller asked for: a section removed by hand must lose its row on the
  // next write, or the table starts describing a router nobody has. A removal
  // therefore loses its row for free, by the same mechanism.
  const regionGuard = (name, known) => guarded ? (current, next) => {
    const lost = handEdited(current, next, (record.regions || {})[name], known);
    if (!lost) return false;
    const at0 = fileLines(current, lost);
    kept.push({ kind: 'region', name, startLine: at0.startLine, endLine: at0.endLine });
    return true;
  } : null;
  const present = segments.filter((s) => s.type === 'section').map((s) => s.name);
  // Known rows: every router's current row, and the 1.80.0 rows whose cells B-226 reworded.
  const previousRows = registry.previousRows().map(([name, answers, when]) => `| \`${name}\` | ${answers} | ${when} |`);
  refreshRegion(segments, TABLE_BEGIN, TABLE_END, renderTable(present),
    regionGuard('TABLE', [renderTable(registry.order()), ...previousRows].join('\n')));

  // The map. Blocks written before it existed carry no MAP sentinels, so a
  // refresh finds nothing to replace — and an upgrade that silently skips the
  // new section would leave every existing machine on the old block forever,
  // which is the exact failure this release is about. Insert it instead, at
  // the top of the block where an agent reads it first.
  // The work protocol. Same upgrade problem as the map and solved the same way: a block
  // written before this region existed carries no sentinels, so a refresh finds nothing and
  // an upgrade that only refreshed would leave every existing machine on the old block.
  // It sits AFTER the map — what you have, then how to open a task with it.
  if (!refreshRegion(segments, PROTOCOL_BEGIN, PROTOCOL_END, renderProtocolSection(opts), regionGuard('PROTOCOL', `${PREVIOUS_PROTOCOL}\n${PROTOCOL_1_69}\n${PROTOCOL_1_75}\n${PROTOCOL_1_87}\n${PROTOCOL_1_55}\n${STAR_LINES.join('\n')}`))) {
    const mapAt = segments.findIndex(
      (s) => s.type === 'chrome' && s.raw.includes(MAP_END)
    );
    const headAt = segments.findIndex(
      (s) => s.type === 'chrome' && s.raw.includes(HEADING)
    );
    const at = mapAt !== -1 ? mapAt : headAt;
    const mark = mapAt !== -1 ? MAP_END : HEADING;
    if (at !== -1) {
      const chrome = segments[at];
      const cut = chrome.raw.indexOf(mark) + mark.length;
      segments.splice(
        at,
        1,
        { type: 'chrome', raw: chrome.raw.slice(0, cut) + '\n\n' + renderProtocolSection(opts) },
        { type: 'chrome', raw: chrome.raw.slice(cut) }
      );
    }
  }

  const members = (opts && opts.members) || [];
  if (members.length && !refreshRegion(segments, MAP_BEGIN, MAP_END, renderMapSection(members), regionGuard('MAP', `${MAP_1_69}\n${MAP_1_89}\n${inventory.renderMap(members)}`))) {
    const headAt = segments.findIndex(
      (s) => s.type === 'chrome' && s.raw.includes(HEADING)
    );
    if (headAt !== -1) {
      const chrome = segments[headAt];
      const cut = chrome.raw.indexOf(HEADING) + HEADING.length;
      segments.splice(
        headAt,
        1,
        { type: 'chrome', raw: chrome.raw.slice(0, cut) + '\n\n' + renderMapSection(members) },
        { type: 'chrome', raw: chrome.raw.slice(cut) }
      );
    }
  }

  const block = segments.map((s) => s.raw).join('');
  const out = parsed.before + block + parsed.after;
  // What the hub now stands behind in this file. A kept section is about to be the
  // operator's authored text, so its bytes are recorded; a kept region stays at its
  // old record, so it reads as foreign until the operator moves the words out.
  const rendered = renderedOf(out);
  for (const k of kept) {
    if (k.kind !== 'region') continue;
    if ((record.regions || {})[k.name]) rendered.regions[k.name] = record.regions[k.name];
    else delete rendered.regions[k.name];
  }
  return { state: parsed.state, changed: out !== text, text: out, removed, kept, rendered };
}

/**
 * `{ sections: {name: sha256}, regions: {MAP|PROTOCOL|TABLE: sha256} }` of a file's
 * block, each hash over the bytes from its BEGIN marker to the end of its END
 * marker — the same span `lib/blocks.js` reads, so both compare the same bytes.
 */
function renderedOf(text) {
  const parsed = parse(text);
  const out = { sections: {}, regions: {} };
  if (parsed.state !== STATE.PRESENT) return out;
  for (const sec of parsed.sections) out.sections[sec.name] = digest(sec.raw);
  for (const [name, b, e] of [['MAP', MAP_BEGIN, MAP_END], ['PROTOCOL', PROTOCOL_BEGIN, PROTOCOL_END], ['TABLE', TABLE_BEGIN, TABLE_END]]) {
    const from = parsed.block.indexOf(b);
    const to = parsed.block.indexOf(e, from);
    if (from !== -1 && to !== -1) out.regions[name] = digest(parsed.block.slice(from, to + e.length));
  }
  return out;
}

/**
 * A line diff for the dry run, so `--dry-run` shows the operator the change
 * in the file's own words rather than a promise about it.
 *
 * Line-based and dependency-free: the launcher has no dependencies and this
 * is not the feature that should give it one.
 */
function diff(before, after) {
  if (before === after) return '';
  const a = String(before).split('\n');
  const b = String(after).split('\n');

  // Longest common subsequence over lines, so unchanged context is not
  // reported as a removal followed by an identical addition.
  const lcs = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i -= 1) {
    for (let j = b.length - 1; j >= 0; j -= 1) {
      lcs[i][j] = a[i] === b[j] ? lcs[i + 1][j + 1] + 1 : Math.max(lcs[i + 1][j], lcs[i][j + 1]);
    }
  }

  const out = [];
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      i += 1;
      j += 1;
    } else if (lcs[i + 1][j] >= lcs[i][j + 1]) {
      out.push(`-${a[i]}`);
      i += 1;
    } else {
      out.push(`+${b[j]}`);
      j += 1;
    }
  }
  while (i < a.length) { out.push(`-${a[i]}`); i += 1; }
  while (j < b.length) { out.push(`+${b[j]}`); j += 1; }
  return out.join('\n');
}

/**
 * Remove the managed block — or the opt-out marker — from a file's text.
 * Everything OUTSIDE the sentinels is preserved byte for byte, the same
 * promise every write in this module makes; the removal also swallows the
 * blank padding the block was inserted with, so uninstalling does not leave a
 * hole where the block stood. Returns `{ text, removed }`; `removed: false`
 * means the text carried neither a block nor a marker and came back untouched.
 */
function removeBlock(text) {
  const src = String(text == null ? '' : text);
  if (OPTOUT_RE.test(src)) {
    const out = src.replace(new RegExp(`\\n?[ \\t]*${OPTOUT.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[ \\t]*\\n?`), '\n');
    return { text: out, removed: true };
  }
  const b = src.indexOf(BEGIN);
  if (b === -1) return { text: src, removed: false };
  const e = src.indexOf(END, b);
  if (e === -1) return { text: src, removed: false }; // half a block is not ours to guess at
  let start = b;
  let end = e + END.length;
  // swallow the padding the block was written with, one gap not two
  while (start > 0 && src[start - 1] === '\n' && (start < 2 || src[start - 2] === '\n')) start -= 1;
  while (end < src.length && src[end] === '\n') end += 1;
  const before = src.slice(0, start);
  const after = src.slice(end);
  const gap = before && after ? '\n' : '';
  return { text: before + gap + after, removed: true };
}

module.exports = {
  HEADING, LEGACY_HEADINGS, OPENER, LEGACY_OPENERS, parse, render, segment, upsert, sectionRaw, renderTable, renderMapSection, diff, removeBlock, renderedOf,
  STATE, BEGIN, END, OPTOUT, OPTOUT_RE, SECTION_RE, ROUTER_ROWS,
  // For fixtures only: the 1.69.0 protocol's lines, as the hand-edit guard knows them.
  PROTOCOL_1_69, PROTOCOL_1_75, PROTOCOL_1_87, PROTOCOL_1_55, MAP_1_69, MAP_1_89, MAP_PREAMBLE, STAR_LINES,
};
