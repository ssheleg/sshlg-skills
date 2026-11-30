'use strict';
/**
 * The hand-edit deny for rendered rule views (B-383, M2-02, spec C2 "Hand edits"; intake
 * decision 3). A global file's view is the block `SSHLG:RULES:VIEW` inside a file the
 * owner also writes, so the deny refuses an edit that touches the block's span and lets
 * an edit elsewhere in the file pass.
 *
 * Pure: handed a `PreToolUse` payload and the target file's current text, it answers the
 * refusal's text or null. The hook reads the file; nothing here touches the filesystem.
 *
 * Builder decisions:
 * - A view file is recognised by the block in its current text, not by `views.json`: the
 *   hook has no inventory flags, and the render writes the block only into a viewed file.
 * - `Edit` and `MultiEdit` are refused when an occurrence their `old_string` would replace
 *   overlaps the span (all occurrences with `replace_all`, the first otherwise, the
 *   tool's own rule). An `old_string` not found passes: the tool itself fails it.
 * - `Write` replaces the whole file: refused when the new text's block differs from the
 *   current one, removing it included; a Write that keeps the block byte for byte passes.
 * - A shell write is not judged here (the guard's honest boundary): `rules render --check`
 *   names it (exit 1) and the next `rules render` repairs it.
 * - A file whose markers are broken (two BEGIN, an unclosed block) passes: the render
 *   reports it as `write-error`, and a deny there would block the owner's repair.
 */

const path = require('path');
const { blockSpan, BLOCK_ID } = require('./ruleswrite.js');

const TOOLS = ['Edit', 'MultiEdit', 'Write'];

/** The absolute file the call writes, or null. */
function fileOf(payload, home) {
  const p = payload || {};
  if (!TOOLS.includes(p.tool_name)) return null;
  const f = p.tool_input && p.tool_input.file_path;
  if (typeof f !== 'string' || !f) return null;
  if (f.startsWith('~/')) return home ? path.join(home, f.slice(2)) : null;
  return path.isAbsolute(f) ? path.normalize(f) : null;
}

function occurrences(text, needle, all) {
  const out = [];
  if (!needle) return out;
  let i = text.indexOf(needle);
  while (i !== -1) {
    out.push([i, i + needle.length]);
    if (!all) break;
    i = text.indexOf(needle, i + needle.length);
  }
  return out;
}

const overlaps = ([a, b], span) => a < span.end && b > span.start;

function refusal(file) {
  return `${file} holds the rendered rule view (block ${BLOCK_ID}); it is generated and is not edited by hand. `
    + 'Change the rule record in its registry home, commit it, and run `npx sshlg-skills rules render`. '
    + 'Text outside the block can be edited as before.';
}

/** The refusal's text when the call touches the block's span, else null. */
function decide(payload, text, file) {
  const p = payload || {};
  if (!TOOLS.includes(p.tool_name) || typeof text !== 'string') return null;
  const span = blockSpan(text);
  if (!span || span.error) return null;
  const input = p.tool_input || {};
  if (p.tool_name === 'Write') {
    if (typeof input.content !== 'string') return null;
    const next = blockSpan(input.content);
    return next && !next.error && next.text === span.text ? null : refusal(file);
  }
  const edits = p.tool_name === 'MultiEdit' ? (Array.isArray(input.edits) ? input.edits : []) : [input];
  // MultiEdit applies its edits in order; each is judged against the text the earlier ones
  // leave, and the span is followed through them.
  let t = text;
  for (const e of edits) {
    if (!e || typeof e.old_string !== 'string') continue;
    const s = blockSpan(t);
    if (!s || s.error) return null;
    const hits = occurrences(t, e.old_string, !!e.replace_all);
    if (hits.some((h) => overlaps(h, s))) return refusal(file);
    if (!hits.length || typeof e.new_string !== 'string') continue;
    t = e.replace_all ? t.split(e.old_string).join(e.new_string) : t.replace(e.old_string, () => e.new_string);
  }
  return null;
}

module.exports = { TOOLS, fileOf, decide };
