#!/usr/bin/env node
'use strict';
require('./tmproot.js').isolate(); // B-350: no inherited host config root reaches this suite or its children
// Fixtures for lib/rulesdeny.js and its place in hooks/pre-tool-use.js (B-383, M2-02, spec
// C2 "Hand edits", intake decision 3): an Edit, MultiEdit or Write that touches the
// SSHLG:RULES:VIEW block's span is refused with a remedy; an edit elsewhere in the file
// passes. Pure cases pass text as data; the hook cases run the real hook process.

const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const D = require('../lib/rulesdeny.js');
const W = require('../lib/ruleswrite.js');

let checks = 0;
const failures = [];
function it(name, fn) {
  checks += 1;
  try { fn(); } catch (e) { failures.push(`${name}: ${e.message}`); }
}

const F = '/home/x/.claude/CLAUDE.md';
const BLOCK = W.blockText('<!-- rules: generated, do not edit; generation ' + 'a'.repeat(64) + ' -->', '- Rule one (rule PR-1)\n');
const TEXT = `# Owner\n\nKeep me.\n\n${BLOCK}\n## After\n\nTail text.\n`;
const edit = (old_string, new_string = 'X', extra = {}) => ({ tool_name: 'Edit', tool_input: { file_path: F, old_string, new_string, ...extra } });

it('an Edit inside the block, or across its edge, is refused with the remedy', () => {
  for (const s of ['Rule one', 'SSHLG:RULES:VIEW:BEGIN', 'Keep me.\n\n<!--', 'END -->\n\n## After']) {
    const why = D.decide(edit(s), TEXT, F);
    assert.ok(why, `not refused: ${JSON.stringify(s)}`);
    assert.match(why, /rules render/);
  }
});

it('an Edit outside the block passes; an old_string not in the file passes (the tool fails it)', () => {
  assert.strictEqual(D.decide(edit('Keep me.'), TEXT, F), null);
  assert.strictEqual(D.decide(edit('Tail text.'), TEXT, F), null);
  assert.strictEqual(D.decide(edit('nowhere'), TEXT, F), null);
});

it('replace_all judges every occurrence; without it only the first', () => {
  const t = `rule\n${BLOCK}`;
  assert.strictEqual(D.decide(edit('rule'), t, F), null, 'the first "rule" is outside the block');
  assert.ok(D.decide(edit('rule', 'X', { replace_all: true }), t, F), 'a later "rule" is inside the block');
});

it('MultiEdit follows the span through its edits', () => {
  const ok = { tool_name: 'MultiEdit', tool_input: { file_path: F, edits: [{ old_string: 'Keep me.', new_string: 'Kept.' }, { old_string: 'Tail text.', new_string: 'T' }] } };
  assert.strictEqual(D.decide(ok, TEXT, F), null);
  const bad = { tool_name: 'MultiEdit', tool_input: { file_path: F, edits: [{ old_string: 'Keep me.', new_string: 'Kept.' }, { old_string: 'Rule one', new_string: 'R' }] } };
  assert.ok(D.decide(bad, TEXT, F));
});

it('a Write that keeps the block byte for byte passes; one that changes or drops it is refused', () => {
  const w = (content) => ({ tool_name: 'Write', tool_input: { file_path: F, content } });
  assert.strictEqual(D.decide(w(TEXT.replace('Keep me.', 'Changed.')), TEXT, F), null);
  assert.ok(D.decide(w(TEXT.replace('Rule one', 'Rule 1')), TEXT, F));
  assert.ok(D.decide(w('# Owner only\n'), TEXT, F));
});

it('a file without the block, broken markers, other tools and malformed input pass', () => {
  assert.strictEqual(D.decide(edit('Keep'), '# Owner\nKeep\n', F), null);
  assert.strictEqual(D.decide(edit('Rule one'), `${BLOCK}${BLOCK}`, F), null, 'two blocks: the render reports it');
  assert.strictEqual(D.decide({ tool_name: 'Read', tool_input: { file_path: F } }, TEXT, F), null);
  assert.strictEqual(D.decide({ tool_name: 'Edit' }, TEXT, F), null);
  assert.strictEqual(D.decide(null, TEXT, F), null);
  assert.strictEqual(D.decide(edit('Rule one'), null, F), null);
});

it('fileOf: absolute and ~/ paths of the write tools only', () => {
  assert.strictEqual(D.fileOf({ tool_name: 'Edit', tool_input: { file_path: '~/.claude/CLAUDE.md' } }, '/h'), path.join('/h', '.claude', 'CLAUDE.md'));
  assert.strictEqual(D.fileOf({ tool_name: 'Write', tool_input: { file_path: F } }, '/h'), F);
  assert.strictEqual(D.fileOf({ tool_name: 'Edit', tool_input: { file_path: 'rel/x.md' } }, '/h'), null);
  assert.strictEqual(D.fileOf({ tool_name: 'Bash', tool_input: { command: 'echo' } }, '/h'), null);
});

// --- the real hook process ---
const HOME = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'rules-deny-')));
const ENV = Object.assign({}, process.env, { HOME, USERPROFILE: HOME, SSHLG_SKILLS_NO_PROBE: '1' });
function hook(payload) {
  const r = spawnSync(process.execPath, [path.join(__dirname, '..', 'hooks', 'pre-tool-use.js')], { input: JSON.stringify(payload), encoding: 'utf8', env: ENV });
  assert.strictEqual(r.status, 0, `hook exited ${r.status}: ${r.stderr}`);
  const out = (r.stdout || '').trim();
  return out ? JSON.parse(out) : null;
}
const decision = (out) => (out && out.hookSpecificOutput ? out.hookSpecificOutput.permissionDecision : null);

it('hook: an Edit inside the block of a rendered file is denied; an edit outside it is not', () => {
  const file = path.join(HOME, 'notes', 'VIEW.md');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, TEXT);
  const denied = hook({ hook_event_name: 'PreToolUse', tool_name: 'Edit', tool_input: { file_path: file, old_string: 'Rule one', new_string: 'R' } });
  assert.strictEqual(decision(denied), 'deny', JSON.stringify(denied));
  assert.match(denied.hookSpecificOutput.permissionDecisionReason, /SSHLG:RULES:VIEW/);
  const passed = hook({ hook_event_name: 'PreToolUse', tool_name: 'Edit', tool_input: { file_path: file, old_string: 'Tail text.', new_string: 'T' } });
  assert.notStrictEqual(decision(passed), 'deny', JSON.stringify(passed));
});

it('hook: a malformed payload or an unreadable target passes silently', () => {
  assert.notStrictEqual(decision(hook({ hook_event_name: 'PreToolUse', tool_name: 'Edit', tool_input: { file_path: 42 } })), 'deny');
  assert.notStrictEqual(decision(hook({ hook_event_name: 'PreToolUse', tool_name: 'Write', tool_input: { file_path: path.join(HOME, 'none.md'), content: 'x' } })), 'deny');
});

fs.rmSync(HOME, { recursive: true, force: true });
if (failures.length) {
  console.error(`FAIL: rules deny, ${failures.length} of ${checks}`);
  for (const f of failures) console.error(`  ${f}`);
  process.exit(1);
}
console.log(`OK (${checks} checks)`);
