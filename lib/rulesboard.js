'use strict';
/**
 * Files the render incidents' outbox on the Fabric board (B-383, M2-02, spec C2): one
 * `ceo.task` request per entry, addressed to the one Project `com.directory` lists for
 * that capability, with the entry's event id as the board's idempotency key, so a retry
 * after a lost answer is the same request, never a second.
 *
 * One short stdio conversation with `fabric-mcp` (newline-delimited JSON-RPC, MCP
 * 2025-03-26): `initialize`, `fabric_whoami` (the board admits a stdio session only after
 * it; "again in a moment" is retried), `com.directory`, `com.status` for the epoch, then
 * `com.submit` per entry. It runs as its own process (`node lib/rulesboard.js`, the
 * request as JSON on stdin, the answer as JSON on stdout) so the launcher stays
 * synchronous; `lib/rules-export.js` starts it with a time limit.
 *
 * Builder decisions:
 * - The CEO Project is read from `com.directory`, never written here: none or more than
 *   one Project taking `ceo.task` files nothing and says so.
 * - The board is reached from the folder the caller names (`cwd`): fabric-mcp maps a
 *   folder to the sending Project.
 * - No text from the entry beyond its title and body is sent; the body was built without
 *   detail strings (`lib/rulesincidents.js`).
 */

const { spawn } = require('child_process');

const CAPABILITY = 'ceo.task';
const DEFAULT_MCP = '/Applications/Fabric.app/Contents/Resources/bin/fabric-mcp';
const WHOAMI_TRIES = 4;
const WHOAMI_PAUSE_MS = 2000;
const REQUEST_HOURS = 24;

class BoardError extends Error {}

function conversation({ mcp, cwd, timeoutMs }) {
  let child;
  try {
    child = spawn(mcp, ['--runner', 'claude-code'], { cwd, stdio: ['pipe', 'pipe', 'ignore'] });
  } catch (e) { throw new BoardError(`fabric-mcp did not start: ${e.code || e.message}`); }
  let buf = '';
  let n = 0;
  const waiting = new Map();
  let ended = null;
  const fail = (why) => {
    ended = ended || why;
    for (const [, w] of waiting) w.reject(new BoardError(ended));
    waiting.clear();
  };
  child.on('error', (e) => fail(`fabric-mcp did not start: ${e.code || e.message}`));
  child.on('exit', () => fail('fabric-mcp ended'));
  child.stdin.on('error', () => fail('fabric-mcp closed its input'));
  child.stdout.on('data', (chunk) => {
    buf += chunk.toString('utf8');
    let i;
    while ((i = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, i);
      buf = buf.slice(i + 1);
      let doc;
      try { doc = JSON.parse(line); } catch (e) { continue; }
      const w = waiting.get(doc.id);
      if (!w) continue;
      waiting.delete(doc.id);
      if (doc.error) w.reject(new BoardError(String(doc.error.message || 'error').slice(0, 160)));
      else w.resolve(doc.result || {});
    }
  });
  const timer = setTimeout(() => { fail(`no answer in ${Math.round(timeoutMs / 1000)} s`); child.kill(); }, timeoutMs);
  const send = (msg) => { if (!ended) child.stdin.write(`${JSON.stringify(msg)}\n`); };
  const rpc = (method, params) => new Promise((resolve, reject) => {
    if (ended) { reject(new BoardError(ended)); return; }
    n += 1;
    waiting.set(n, { resolve, reject });
    send({ jsonrpc: '2.0', id: n, method, params });
  });
  const call = async (name, args) => {
    const result = await rpc('tools/call', { name, arguments: args });
    const text = ((result.content || []).find((c) => c.type === 'text') || {}).text || '';
    if (result.isError) throw new BoardError(`${name}: ${text.slice(0, 160)}`);
    try { return JSON.parse(text); } catch (e) { throw new BoardError(`${name}: not JSON`); }
  };
  const close = () => { clearTimeout(timer); ended = ended || 'closed'; try { child.stdin.end(); child.kill(); } catch (e) { /* gone */ } };
  return { rpc, send, call, close };
}

/**
 * Files `entries` ({eventId, title, text}); answers {results: [{eventId, ok, receipt} or
 * {eventId, ok: false, error}], error?}. Never throws.
 */
async function file({ entries, mcp = DEFAULT_MCP, cwd = process.cwd(), timeoutMs = 60000, now = Date.now, pauseMs = WHOAMI_PAUSE_MS }) {
  if (!entries.length) return { results: [] };
  let c;
  try {
    c = conversation({ mcp, cwd, timeoutMs });
    await c.rpc('initialize', { protocolVersion: '2025-03-26', capabilities: {}, clientInfo: { name: 'sshlg-skills-rules', version: '1' } });
    c.send({ jsonrpc: '2.0', method: 'notifications/initialized' });
    for (let i = 0; ; i += 1) {
      try { await c.call('fabric_whoami', {}); break; } catch (e) {
        if (!/again in a moment/.test(e.message) || i === WHOAMI_TRIES - 1) throw e;
        await new Promise((r) => setTimeout(r, pauseMs));
      }
    }
    const dir = await c.call('com.directory', { capability: CAPABILITY });
    const targets = (dir.projects || []).filter((p) => (p.capabilities || []).some((k) => k.capability === CAPABILITY));
    if (targets.length !== 1) return { results: [], error: `${targets.length} Projects take ${CAPABILITY}; filed nothing` };
    const target = targets[0].id;
    const epoch = ((await c.call('com.status', {})).idempotency || {}).epoch;
    if (epoch === undefined) return { results: [], error: 'com.status named no idempotency epoch' };
    const deadline = new Date(now() + REQUEST_HOURS * 3600 * 1000).toISOString();
    const results = [];
    for (const e of entries) {
      try {
        const r = await c.call('com.submit', {
          idempotency: { epoch, key: e.eventId },
          thread: { new: { participants: [target], subject: e.title } },
          kind: 'request', body: { text: e.text, format: 'text/markdown' },
          request: { target, capability: CAPABILITY, deadline },
        });
        const request = r.request || {};
        results.push({ eventId: e.eventId, ok: true, receipt: { id: r.message || request.id || null, thread: r.thread || null, state: request.state || 'queued' } });
      } catch (err) { results.push({ eventId: e.eventId, ok: false, error: err.message }); }
    }
    return { results };
  } catch (e) {
    return { results: [], error: e.message };
  } finally { if (c) c.close(); }
}

module.exports = { file, BoardError, CAPABILITY, DEFAULT_MCP };

if (require.main === module) {
  let input = '';
  process.stdin.on('data', (d) => { input += d; });
  process.stdin.on('end', async () => {
    let req;
    try { req = JSON.parse(input); } catch (e) { process.stdout.write(`${JSON.stringify({ results: [], error: 'request not JSON' })}\n`); return; }
    const out = await file(req);
    process.stdout.write(`${JSON.stringify(out)}\n`);
    process.exit(0);
  });
}
