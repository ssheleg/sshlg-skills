'use strict';
/**
 * The rule registry's records: a strict YAML subset, its writer, and the `rule/1` guard
 * (B-383, M2-02 of fabric-workspace's reliability program, spec C1 at `cb62b1e2`).
 *
 * Pure: text and objects in, values or typed errors out; no filesystem, no clock. The
 * launcher has no dependencies (intake decision 2), so records are read by this one
 * parser and written only in the subset it reads:
 *
 * - block maps (`key: value`, `key:` then an indented block) and block lists (`- value`,
 *   `- key: value` with the map's further keys at the dash's content column);
 * - plain scalars (`null`/`~`, `true`/`false`, integers, otherwise strings), double-quoted
 *   scalars with JSON escapes, single-quoted scalars with `''`; any of them may continue on
 *   lines deeper than its key or dash (YAML line folding: a break reads as a space, each
 *   blank line between as a newline), as a seeder that wraps at a column writes them; the
 *   writer below still writes one line per scalar;
 * - the two empty collections `[]` and `{}`, so an empty list or map can be written;
 * - whole-line comments and ` #` comments after a value.
 *
 * Refused with `file:line`: anchors and aliases, tags, flow collections other than the
 * two empty ones, block scalars (`|`, `>`), document markers (`---`, `...`) and so
 * multi-document files, directives, tab indentation, duplicate keys, a plain scalar that
 * holds `: ` or starts with an indicator, and indentation the structure does not explain.
 */

const crypto = require('crypto');

class YamlSubsetError extends Error {
  constructor(file, line, message) {
    super(`${file}:${line}: ${message}`);
    this.name = 'YamlSubsetError';
    this.code = 'yaml-subset';
    this.file = file;
    this.line = line;
    this.reason = message;
  }
}

/** Strips a ` #` comment outside quotes; returns the value part, right-trimmed. */
function stripComment(s) {
  let q = null;
  for (let i = 0; i < s.length; i += 1) {
    const c = s[i];
    if (q === '"') {
      if (c === '\\') i += 1;
      else if (c === '"') q = null;
    } else if (q === "'") {
      if (c === "'") {
        if (s[i + 1] === "'") i += 1;
        else q = null;
      }
    } else if (c === '"' || c === "'") {
      // Quotes open a scalar only at its start; elsewhere they are plain characters.
      if (i === 0 || /[\s:\-]/.test(s[i - 1])) q = c;
    } else if (c === '#' && (i === 0 || /\s/.test(s[i - 1]))) {
      return s.slice(0, i).replace(/\s+$/, '');
    }
  }
  return s.replace(/\s+$/, '');
}

const INT = /^-?(0|[1-9]\d*)$/;

/** One scalar token, already comment-stripped and trimmed. */
function scalar(tok, err) {
  if (tok === '' || tok === '~' || tok === 'null') return null;
  if (tok === 'true') return true;
  if (tok === 'false') return false;
  if (tok === '[]') return [];
  if (tok === '{}') return {};
  if (INT.test(tok)) {
    const n = Number(tok);
    if (!Number.isSafeInteger(n)) err(`integer ${tok} is outside the safe range`);
    return n;
  }
  const c = tok[0];
  if (c === '"') {
    if (tok.length < 2 || tok[tok.length - 1] !== '"') err('unterminated double-quoted scalar');
    try {
      const v = JSON.parse(tok);
      if (typeof v !== 'string') err('double-quoted scalar is not a string');
      return v;
    } catch (e) {
      if (e instanceof YamlSubsetError) throw e;
      return err('double-quoted scalar has an escape JSON does not read');
    }
  }
  if (c === "'") {
    if (tok.length < 2 || tok[tok.length - 1] !== "'") err('unterminated single-quoted scalar');
    const body = tok.slice(1, -1);
    if (/'(?!')/.test(body.replace(/''/g, ''))) err('single quote inside a single-quoted scalar is not doubled');
    return body.replace(/''/g, "'");
  }
  if (c === '&' || c === '*') return err('anchors and aliases are outside the subset');
  if (c === '!') return err('tags are outside the subset');
  if (c === '[' || c === '{') return err('flow collections are outside the subset (only [] and {})');
  if (c === '|' || c === '>') return err('block scalars are outside the subset; quote the text on one line');
  if (/^[\]},?:@`%]/.test(tok) || /^-(\s|$)/.test(tok)) return err(`plain scalar may not start with "${c}"; quote it`);
  if (/:(\s|$)/.test(tok)) return err('plain scalar holds ": "; quote it');
  return tok;
}

/** Splits `key: rest` (key plain or quoted). Answers null when the line is not a map entry. */
function splitKey(body, err) {
  let key;
  let rest;
  if (body[0] === '"' || body[0] === "'") {
    const q = body[0];
    let i = 1;
    for (; i < body.length; i += 1) {
      if (q === '"' && body[i] === '\\') { i += 1; continue; }
      if (body[i] === q) {
        if (q === "'" && body[i + 1] === "'") { i += 1; continue; }
        break;
      }
    }
    if (i >= body.length) return null;
    if (body[i + 1] !== ':' || !(body.length === i + 2 || /\s/.test(body[i + 2]))) return null;
    key = scalar(body.slice(0, i + 1), err);
    rest = body.slice(i + 2);
  } else {
    const m = /^([^\s#'"][^:]*?):(?:\s+|$)(.*)$/.exec(body);
    if (!m) return null;
    key = m[1];
    if (/^[-?&*!|>[\]{},%@`]/.test(key)) err(`key may not start with "${key[0]}"`);
    rest = m[2];
  }
  if (typeof key !== 'string') err('a key must be a string');
  return { key, rest: rest.trim() };
}

/** Index of the quote that closes the quoted scalar opening `s`, or -1. */
function quoteEnd(s) {
  const q = s[0];
  for (let i = 1; i < s.length; i += 1) {
    if (q === '"' && s[i] === '\\') { i += 1; continue; }
    if (s[i] === q) {
      if (q === "'" && s[i + 1] === "'") { i += 1; continue; }
      return i;
    }
  }
  return -1;
}

/**
 * Parses a record file of the subset. `file` names it in errors. Throws YamlSubsetError.
 * An empty document (only blank and comment lines) is null.
 */
function parse(text, file = '<input>') {
  if (typeof text !== 'string') throw new TypeError('parse: text must be a string');
  const src = text.replace(/^\uFEFF/, '');
  const lines = [];
  // Blank and comment lines are dropped, but the next line remembers them: a multi-line
  // scalar reads a blank line as a newline and refuses a comment inside it.
  let blank = 0;
  let commentBefore = false;
  src.split(/\r?\n/).forEach((raw, i) => {
    const no = i + 1;
    const err = (m) => { throw new YamlSubsetError(file, no, m); };
    const lead = /^[ \t]*/.exec(raw)[0];
    if (lead.includes('\t')) err('tab in indentation is outside the subset');
    const rest = raw.slice(lead.length);
    if (rest === '') { blank += 1; return; }
    if (rest[0] === '#') { commentBefore = true; return; }
    if (/^(---|\.\.\.)(\s|$)/.test(raw)) err('document markers are outside the subset (one document per file)');
    if (lead === '' && rest[0] === '%') err('directives are outside the subset');
    const body = stripComment(rest);
    if (body === '') { commentBefore = true; return; }
    lines.push({ no, indent: lead.length, body, raw: rest.replace(/\s+$/, ''), blank, commentBefore });
    blank = 0;
    commentBefore = false;
  });
  if (!lines.length) return null;
  let pos = 0;

  function errAt(line, m) { throw new YamlSubsetError(file, line.no, m); }

  function block(indent) {
    const first = lines[pos];
    if (/^-(\s|$)/.test(first.body)) return list(indent);
    return map(indent);
  }

  // The value after `key:` or `-`. Nothing after it: a nested block deeper than the
  // parent, or (under a map key only) a list at the key's own column; otherwise null.
  function value(rest, line, parentIndent, underKey) {
    if (rest === '') {
      const next = lines[pos];
      if (next && next.indent > parentIndent) return block(next.indent);
      if (underKey && next && next.indent === parentIndent && /^-(\s|$)/.test(next.body)) return list(next.indent);
      return null;
    }
    return scalar(folded(rest, line, parentIndent), (m) => errAt(line, m));
  }

  // A scalar continued on the lines below it that sit deeper than `parentIndent` (YAML
  // line folding): a line break reads as one space, each blank line between as a newline.
  // A quoted scalar is joined from the raw lines and its trailing comment stripped once,
  // over the whole token; a plain one refuses a comment anywhere inside it. Errors name
  // the scalar's first line.
  function folded(first, line, parentIndent) {
    const cont = [];
    while (pos < lines.length && lines[pos].indent > parentIndent) { cont.push(lines[pos]); pos += 1; }
    if (!cont.length) return first;
    const q = first[0] === '"' || first[0] === "'" ? first[0] : null;
    const comment = (l) => !l.raw.endsWith(l.body);
    const refuseComment = () => errAt(line, 'a comment inside a multi-line scalar is outside the subset');
    if (!q) {
      if (comment(line) || cont.some((c) => c.commentBefore || comment(c))) refuseComment();
      return cont.reduce((tok, c) => tok + (c.blank ? '\n'.repeat(c.blank) : ' ') + c.body.trim(), first);
    }
    // Quoted: join the raw lines; the quote must close on the last of them, followed by
    // nothing or a comment.
    let tok = line.raw.slice(line.raw.lastIndexOf(first));
    if (quoteEnd(tok) >= 0) errAt(line, 'text after the closing quote of a quoted scalar');
    cont.forEach((c, i) => {
      if (c.commentBefore) refuseComment();
      tok += (c.blank ? (q === '"' ? '\\n' : '\n').repeat(c.blank) : ' ') + c.raw.trim();
      if (i < cont.length - 1 && quoteEnd(tok) >= 0) errAt(line, 'text after the closing quote of a quoted scalar');
    });
    const end = quoteEnd(tok);
    if (end < 0) return tok; // scalar() names it unterminated
    const after = tok.slice(end + 1);
    if (after !== '' && !/^\s+#/.test(after)) errAt(line, 'text after the closing quote of a quoted scalar');
    return tok.slice(0, end + 1);
  }

  function map(indent) {
    const out = {};
    while (pos < lines.length) {
      const line = lines[pos];
      if (line.indent < indent) break;
      if (line.indent > indent) errAt(line, 'indentation the structure does not explain');
      if (/^-(\s|$)/.test(line.body)) errAt(line, 'a list item where a map key was expected');
      const kv = splitKey(line.body, (m) => errAt(line, m));
      if (!kv) errAt(line, 'expected "key: value"');
      if (Object.prototype.hasOwnProperty.call(out, kv.key)) errAt(line, `duplicate key "${kv.key}"`);
      pos += 1;
      out[kv.key] = value(kv.rest, line, indent, true);
    }
    return out;
  }

  function list(indent) {
    const out = [];
    while (pos < lines.length) {
      const line = lines[pos];
      if (line.indent < indent) break;
      if (line.indent > indent) errAt(line, 'indentation the structure does not explain');
      const m = /^-(\s+|$)(.*)$/.exec(line.body);
      if (!m) break; // a map key at the list's column ends the list (a list under a map key)
      const item = m[2];
      const col = indent + 1 + m[1].length;
      pos += 1;
      if (item === '') {
        out.push(value('', line, indent, false));
        continue;
      }
      if (/^-(\s|$)/.test(item)) errAt(line, 'nested list on one line is outside the subset');
      const kv = splitKey(item, (x) => errAt(line, x));
      if (kv) {
        // `- key: value` opens a map whose further keys sit at the item's column.
        lines.splice(pos - 1, 1, { ...line, indent: col, body: item });
        pos -= 1;
        out.push(map(col));
      } else {
        out.push(scalar(folded(item, line, indent), (x) => errAt(line, x)));
      }
    }
    return out;
  }

  if (lines[0].indent !== 0) errAt(lines[0], 'the document must start at column 0');
  const top = block(0);
  if (pos < lines.length) errAt(lines[pos], 'indentation the structure does not explain');
  return top;
}

// ---- writer -------------------------------------------------------------------------

const PLAIN_SAFE = /^[A-Za-z0-9_./][A-Za-z0-9_./ ()=+,;<>@$%^-]*$/;

function scalarText(v) {
  if (v === null || v === undefined) return 'null';
  if (v === true) return 'true';
  if (v === false) return 'false';
  if (typeof v === 'number') {
    if (!Number.isSafeInteger(v)) throw new TypeError(`dump: only safe integers are in the subset, got ${v}`);
    return String(v);
  }
  if (typeof v !== 'string') throw new TypeError(`dump: unsupported scalar ${typeof v}`);
  const reserved = v === '' || /^(null|~|true|false|\[\]|\{\})$/.test(v) || INT.test(v) || /^-?\d/.test(v);
  if (!reserved && PLAIN_SAFE.test(v) && !/\s$/.test(v) && !/ #/.test(v) && !/: /.test(v)) return v;
  return JSON.stringify(v);
}

function keyText(k) {
  return /^[A-Za-z_][A-Za-z0-9_.-]*$/.test(k) ? k : JSON.stringify(k);
}

function isMap(v) { return v !== null && typeof v === 'object' && !Array.isArray(v); }

function emit(v, indent, out) {
  const pad = ' '.repeat(indent);
  if (Array.isArray(v)) {
    for (const item of v) {
      if (isMap(item) && Object.keys(item).length) {
        const sub = [];
        emit(item, indent + 2, sub);
        sub[0] = `${pad}- ${sub[0].slice(indent + 2)}`;
        out.push(...sub);
      } else if (Array.isArray(item) && item.length) {
        out.push(`${pad}-`);
        emit(item, indent + 2, out);
      } else {
        out.push(`${pad}- ${Array.isArray(item) ? '[]' : isMap(item) ? '{}' : scalarText(item)}`);
      }
    }
    return;
  }
  for (const [k, val] of Object.entries(v)) {
    if (val === undefined) continue;
    if (Array.isArray(val)) {
      if (!val.length) out.push(`${pad}${keyText(k)}: []`);
      else { out.push(`${pad}${keyText(k)}:`); emit(val, indent + 2, out); }
    } else if (isMap(val)) {
      if (!Object.keys(val).length) out.push(`${pad}${keyText(k)}: {}`);
      else { out.push(`${pad}${keyText(k)}:`); emit(val, indent + 2, out); }
    } else {
      out.push(`${pad}${keyText(k)}: ${scalarText(val)}`);
    }
  }
}

/** Writes a map in the subset `parse` reads; `parse(dump(x))` deep-equals `x`. */
function dump(value) {
  if (!isMap(value)) throw new TypeError('dump: a record file holds one map');
  const out = [];
  emit(value, 0, out);
  return `${out.join('\n')}\n`;
}

// ---- rule/1 -------------------------------------------------------------------------

const ID_RE = /^(?:(?:PR|OR|XR|AR)-\d{8}-[0-9a-f]{10}|PR-CANARY|PR-DRILL-\d{8}|OC-\d{2}|AR-R\d+(?:\.O\d+)?)$/;
const STATES = ['active', 'superseded', 'retired'];
const CLASSES = ['enforced', 'watched', 'advice'];
const LOADS = ['always', 'topic'];
const TRIGGER_KINDS = ['path', 'word', 'tool'];
const SCOPE_KEYS = ['sides', 'runtimes', 'machines', 'spaces', 'roles', 'projects'];
const FIELDS = ['id', 'rev', 'state', 'text', 'topic', 'values', 'class', 'binding', 'gate', 'scope', 'load',
  'triggers', 'origin', 'source', 'supersedes', 'narrows', 'recallQuery', 'recordedAt', 'recordedBy'];
const SIDE_RE = /^(personal|org:[a-z0-9][a-z0-9-]*)$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const STAMP_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/;
// Built from its code point: a detection constant, never printed (person_text_test reads string literals).
const EM_DASH = String.fromCharCode(0x2014);

/** The id's hex part: sha256 of `orderId:orderSeq`, its first ten hex digits. */
function idHex(orderId, orderSeq) {
  return crypto.createHash('sha256').update(`${orderId}:${orderSeq}`).digest('hex').slice(0, 10);
}

/** A rule id for a home's prefix (PR, OR, XR, AR), the order's date and its sequence. */
function ruleId(prefix, date, orderId, orderSeq) {
  if (!['PR', 'OR', 'XR', 'AR'].includes(prefix)) throw new TypeError(`ruleId: unknown prefix ${prefix}`);
  if (!DATE_RE.test(date)) throw new TypeError(`ruleId: date must be YYYY-MM-DD, got ${date}`);
  return `${prefix}-${date.replace(/-/g, '')}-${idHex(orderId, orderSeq)}`;
}

function fixtureErrors(f, where, errs) {
  if (!isMap(f)) { errs.push(`${where} must be a fixture/1 map`); return; }
  const inv = f.invoke;
  const hookInv = isMap(inv) && typeof inv.event === 'string' && typeof inv.toolName === 'string';
  const doorInv = isMap(inv) && typeof inv.door === 'string' && typeof inv.operation === 'string';
  if (!hookInv && !doorInv) errs.push(`${where}.invoke must be {event, toolName, toolInput} or {door, operation, params}`);
  if (!['refuse', 'allow', 'declared'].includes(f.expect)) errs.push(`${where}.expect must be refuse, allow or declared`);
}

function gateErrors(rule, errs) {
  const g = rule.gate;
  if (rule.class === 'advice') {
    if (g !== null && g !== undefined) errs.push('gate must be null for an advice rule');
    return;
  }
  if (!isMap(g)) { errs.push(`gate is required for a ${rule.class} rule`); return; }
  if (rule.class === 'watched') {
    const keys = Object.keys(g);
    if (keys.length !== 1 || !['probe', 'output'].includes(keys[0]) || typeof g[keys[0]] !== 'string' || !g[keys[0]]) {
      errs.push('gate of a watched rule is {probe} or {output}, one non-empty string');
    }
    return;
  }
  if (!['hook', 'door'].includes(g.kind)) errs.push('gate.kind must be hook or door');
  for (const k of ['ownerRepo', 'locate']) if (typeof g[k] !== 'string' || !g[k]) errs.push(`gate.${k} must be a non-empty string`);
  if (!['closed', 'open-declared'].includes(g.failMode)) errs.push('gate.failMode must be closed or open-declared');
  fixtureErrors(g.bad, 'gate.bad', errs);
  fixtureErrors(g.good, 'gate.good', errs);
  if (g.failMode === 'open-declared') fixtureErrors(g.degraded, 'gate.degraded', errs);
}

/**
 * Checks one `rule/1` record against spec C1 and the home it sits in (`{home, side}`).
 * Answers a list of reasons, empty when the record is valid. Never throws on bad input.
 */
function validateRule(rule, home) {
  const errs = [];
  if (!isMap(rule)) return ['a rule/1 record is a map'];
  for (const k of Object.keys(rule)) if (!FIELDS.includes(k)) errs.push(`unknown field "${k}"`);
  for (const k of FIELDS) if (!Object.prototype.hasOwnProperty.call(rule, k)) errs.push(`missing field "${k}"`);
  if (typeof rule.id !== 'string' || !ID_RE.test(rule.id)) errs.push(`id ${JSON.stringify(rule.id)} matches no rule/1 id form`);
  if (!Number.isSafeInteger(rule.rev) || rule.rev < 1) errs.push('rev must be an integer from 1');
  if (!STATES.includes(rule.state)) errs.push(`state must be one of ${STATES.join(', ')}`);
  if (typeof rule.text !== 'string' || !rule.text.trim()) errs.push('text must be a non-empty string');
  else {
    if ([...rule.text].length > 400) errs.push(`text is ${[...rule.text].length} characters, at most 400`);
    if (rule.text.includes(EM_DASH)) errs.push('text carries an em dash (U+2014)');
    if (/[\u0400-\u04FF]/.test(rule.text)) errs.push('text is not English (Cyrillic letters)');
  }
  if (typeof rule.topic !== 'string' || !rule.topic) errs.push('topic must be a non-empty string');
  if (!isMap(rule.values)) errs.push('values must be a map');
  if (!CLASSES.includes(rule.class)) errs.push(`class must be one of ${CLASSES.join(', ')}`);
  if (typeof rule.binding !== 'boolean') errs.push('binding must be true or false');
  if (rule.binding === true && isMap(rule.values) && !Object.keys(rule.values).length) {
    errs.push('a binding rule carries at least one values key');
  }
  if (CLASSES.includes(rule.class)) gateErrors(rule, errs);
  if (!isMap(rule.scope)) errs.push('scope must be a map');
  else {
    for (const k of Object.keys(rule.scope)) if (!SCOPE_KEYS.includes(k)) errs.push(`scope has unknown key "${k}"`);
    for (const k of SCOPE_KEYS) {
      const v = rule.scope[k];
      if (!Array.isArray(v) || v.some((x) => typeof x !== 'string' || !x)) errs.push(`scope.${k} must be a list of strings`);
    }
    const sides = rule.scope.sides;
    if (Array.isArray(sides)) {
      if (!sides.length) errs.push('scope.sides is required and may not be empty');
      else if (home && home.side && (sides.length !== 1 || sides[0] !== home.side)) {
        errs.push(`scope.sides must equal [${home.side}], the home's side`);
      }
      for (const s of sides) if (typeof s === 'string' && !SIDE_RE.test(s)) errs.push(`scope.sides has a malformed side "${s}"`);
    }
  }
  if (!LOADS.includes(rule.load)) errs.push(`load must be one of ${LOADS.join(', ')}`);
  if (!Array.isArray(rule.triggers)) errs.push('triggers must be a list');
  else rule.triggers.forEach((t, i) => {
    if (!isMap(t) || !TRIGGER_KINDS.includes(t.kind) || typeof t.pattern !== 'string' || !t.pattern) {
      errs.push(`triggers[${i}] must be {kind: path|word|tool, pattern}`);
    }
  });
  if (rule.load === 'topic' && Array.isArray(rule.triggers) && !rule.triggers.length) {
    errs.push('a topic-loaded rule needs at least one trigger');
  }
  if (rule.origin !== null && rule.origin !== undefined) {
    const o = rule.origin;
    if (!isMap(o) || typeof o.home !== 'string' || typeof o.id !== 'string') errs.push('origin must be null or {home, id, authority}');
    else if (!isMap(o.authority) || typeof o.authority.decision !== 'string' || !o.authority.decision
      || o.authority.check === undefined || o.authority.check === null) {
      errs.push('origin.authority needs both decision and check');
    }
  }
  const s = rule.source;
  if (!isMap(s)) errs.push('source must be {date, channel, orderId, orderSeq, wordsRef}');
  else {
    if (typeof s.date !== 'string' || !DATE_RE.test(s.date)) errs.push('source.date must be YYYY-MM-DD');
    if (typeof s.channel !== 'string' || !s.channel) errs.push('source.channel must be a non-empty string');
    if (typeof s.orderId !== 'string' || !s.orderId) errs.push('source.orderId must be a non-empty string');
    if (!Number.isSafeInteger(s.orderSeq) || s.orderSeq < 0) errs.push('source.orderSeq must be an integer from 0');
    if (s.wordsRef !== null && (typeof s.wordsRef !== 'string' || !/^W-[0-9a-f]{12}$/.test(s.wordsRef))) {
      errs.push('source.wordsRef must be null or W-<12 hex>');
    }
    // The hex of a dated id is derived from the order, so a record cannot claim another order's id.
    const m = typeof rule.id === 'string' && /^(PR|OR|XR|AR)-(\d{8})-([0-9a-f]{10})$/.exec(rule.id);
    if (m && typeof s.orderId === 'string' && Number.isSafeInteger(s.orderSeq) && m[3] !== idHex(s.orderId, s.orderSeq)) {
      errs.push('id hex is not sha256(orderId:orderSeq)');
    }
  }
  if (!Array.isArray(rule.supersedes) || rule.supersedes.some((x) => typeof x !== 'string' || !ID_RE.test(x))) {
    errs.push('supersedes must be a list of rule ids');
  } else if (rule.supersedes.includes(rule.id)) errs.push('a rule cannot supersede itself');
  if (rule.narrows !== null && (typeof rule.narrows !== 'string' || !ID_RE.test(rule.narrows))) errs.push('narrows must be null or a rule id');
  if (rule.recallQuery !== null && typeof rule.recallQuery !== 'string') errs.push('recallQuery must be null or a string');
  if (typeof rule.recordedAt !== 'string' || !STAMP_RE.test(rule.recordedAt)) errs.push('recordedAt must be an ISO 8601 time with a zone');
  const rb = rule.recordedBy;
  if (!isMap(rb) || typeof rb.tool !== 'string' || !rb.tool || typeof rb.project !== 'string' || !rb.project) {
    errs.push('recordedBy must be {tool, project}');
  }
  return errs;
}

/** Checks `home.yaml` (`{home, side, repo}`). Answers a list of reasons. */
function validateHome(h) {
  if (!isMap(h)) return ['home.yaml holds a map {home, side, repo}'];
  const errs = [];
  for (const k of Object.keys(h)) if (!['home', 'side', 'repo'].includes(k)) errs.push(`home.yaml has unknown key "${k}"`);
  for (const k of ['home', 'side', 'repo']) if (typeof h[k] !== 'string' || !h[k]) errs.push(`home.yaml needs ${k}`);
  if (typeof h.side === 'string' && !SIDE_RE.test(h.side)) errs.push(`home.yaml side "${h.side}" is malformed`);
  return errs;
}

module.exports = {
  YamlSubsetError, parse, dump, ruleId, idHex, validateRule, validateHome, FIELDS, SCOPE_KEYS,
};
