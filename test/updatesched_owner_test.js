'use strict';
require('./tmproot.js').isolate(); // B-350: no inherited host config root reaches this suite or its children
/**
 * B-399: the nightly job stays ours after a plist writer drops its comment, and logs somewhere.
 *
 * On 2026-12-03 at 11:28 UTC a Studio space's `me.sshlg.skills.update.plist` was rewritten (log
 * paths added by hand, the harness registry's `no-log` finding) by a writer that drops XML
 * comments: plistlib, `plutil -convert xml1`, `defaults`. The ownership comment went with it, so
 * launcher 1.97.1 called its own job `conflict`, `update` failed its non-Codex part, and the
 * unattended record read `family 1, family_deferred 0` for a run whose only other trouble was
 * Codex holding its plugins back. The file under test is that file, byte for byte in shape.
 */
const assert = require('assert');
const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');
const S = require('../lib/updatesched.js');

let n = 0;
const it = (name, fn) => { fn(); n += 1; console.log(`  ok  ${name}`); };
const HOME = '/Users/someone';
const NODE = '/opt/homebrew/bin/node';
const base = (extra) => Object.assign({ platform: 'launchd', home: HOME, node: NODE, uid: 501, mode: 'auto',
  read: () => ({ text: null }) }, extra);
const LOG = path.join(HOME, 'Library', 'Logs', 'sshlg-skills', 'update.log');
const SCRIPT = path.join(HOME, '.sshlg-skills', 'scheduler', 'lib', 'updaterun.js');

/** The space's file as plistlib wrote it: no comment, keys sorted, tabs, log paths added. */
function rewritten(o) {
  const x = Object.assign({ label: 'me.sshlg.skills.update', args: [NODE, SCRIPT, '--scheduled'], log: LOG }, o);
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">',
    '<plist version="1.0">',
    '<dict>',
    '\t<key>EnvironmentVariables</key>',
    '\t<dict>',
    '\t\t<key>PATH</key>',
    '\t\t<string>/opt/homebrew/bin:/Users/someone/.local/bin:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin</string>',
    '\t\t<key>SSHLG_SKILLS_JOB</key>',
    '\t\t<string>1</string>',
    '\t</dict>',
    '\t<key>Label</key>',
    `\t<string>${x.label}</string>`,
    '\t<key>Nice</key>',
    '\t<integer>10</integer>',
    '\t<key>ProgramArguments</key>',
    '\t<array>',
    ...x.args.map((a) => `\t\t<string>${a}</string>`),
    '\t</array>',
    '\t<key>StandardErrorPath</key>',
    `\t<string>${x.log}</string>`,
    '\t<key>StandardOutPath</key>',
    `\t<string>${x.log}</string>`,
    '\t<key>StartCalendarInterval</key>',
    '\t<dict>',
    '\t\t<key>Hour</key>',
    '\t\t<integer>4</integer>',
    '\t\t<key>Minute</key>',
    '\t\t<integer>41</integer>',
    '\t</dict>',
    '</dict>',
    '</plist>',
    ''].join('\n');
}

it('(a) the LaunchAgent template logs stdout and stderr to ~/Library/Logs/sshlg-skills/update.log', () => {
  const [f] = S.jobFiles('launchd', base());
  assert.ok(f.text.includes(`<key>StandardOutPath</key><string>${LOG}</string>`), f.text);
  assert.ok(f.text.includes(`<key>StandardErrorPath</key><string>${LOG}</string>`), f.text);
  assert.strictEqual(S.logPath(HOME), LOG);
  // Still well-formed: no comment holds `--` (board finding fd6cf23d).
  for (const c of f.text.match(/<!--([\s\S]*?)-->/g) || []) assert.ok(!c.slice(4, -3).includes('--'), c);
});

it('(a) the LaunchDaemon form logs to the same file', () => {
  const d = S.daemonFile(Object.assign(base(), { user: 'someone' }));
  assert.ok(d.text.includes(`<key>StandardOutPath</key><string>${LOG}</string>`));
  assert.ok(d.text.includes(`<key>StandardErrorPath</key><string>${LOG}</string>`));
});

it('(b) the space\'s comment-less file is ours by Label and ProgramArguments: update, not conflict', () => {
  const p = S.plan(base({ read: () => ({ text: rewritten() }) }));
  assert.strictEqual(p.state, 'update', p.reason);
  assert.deepStrictEqual(p.adopted, [path.join(HOME, 'Library', 'LaunchAgents', 'me.sshlg.skills.update.plist')]);
  assert.strictEqual(S.owned('launchd', rewritten(), base()), 'job');
  const r = S.planRemoval(base({ mode: 'notify', read: () => ({ text: rewritten() }) }));
  assert.strictEqual(r.state, 'remove', 'revert must remove the comment-less job too');
});

it('(b) a plist with our label but another program, or another label, stays foreign', () => {
  const cases = {
    'another script': rewritten({ args: [NODE, '/opt/other/run.js', '--scheduled'] }),
    'no --scheduled': rewritten({ args: [NODE, SCRIPT] }),
    'an extra argument': rewritten({ args: [NODE, SCRIPT, '--scheduled', '--force'] }),
    'another label': rewritten({ label: 'com.example.update' }),
    'our label only in a comment': rewritten({ label: 'com.example.update' }).replace('<dict>', '<!-- me.sshlg.skills.update --><dict>'),
    'empty dict': '<plist version="1.0"><dict/></plist>',
  };
  for (const [name, text] of Object.entries(cases)) {
    assert.strictEqual(S.owned('launchd', text, base()), null, name);
    const p = S.plan(base({ read: () => ({ text }) }));
    assert.strictEqual(p.state, 'conflict', name);
    assert.strictEqual(S.planRemoval(base({ mode: 'off', read: () => ({ text }) })).state, 'absent', `${name}: revert would remove a foreign file`);
  }
});

it('(b) escaped characters in the paths are read as the XML says', () => {
  const home = '/Users/a&b';
  const o = base({ home });
  const script = S.scriptPath(home).replace(/&/g, '&amp;');
  const text = rewritten({ args: [NODE, script, '--scheduled'] });
  assert.strictEqual(S.owned('launchd', text, o), 'job');
});

it('(b) a binary plist (plutil -convert binary1) carrying our label, runner and flag is ours', () => {
  const text = `bplist00Ô\u0001\u0002me.sshlg.skills.update\u0000${SCRIPT}\u0000--scheduled\u0000ProgramArguments\u0000Label`;
  assert.strictEqual(S.owned('launchd', text, base()), 'job');
  assert.strictEqual(S.owned('launchd', `bplist00 me.sshlg.skills.update ${NODE}`, base()), null);
});

it('(b) the comment is still enough: an older release\'s file with the mark is ours', () => {
  const want = S.jobFiles('launchd', base())[0].text;
  assert.strictEqual(S.owned('launchd', want, base()), 'mark');
});

it('(a)+(b) apply rewrites the comment-less file from the template, keeps a copy, makes the log folder; three runs, one hash', () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'sched-owner-'));
  try {
    const o = { platform: 'launchd', home, node: NODE, uid: 501, mode: 'auto', register: false };
    const file = path.join(home, 'Library', 'LaunchAgents', 'me.sshlg.skills.update.plist');
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const before = rewritten({ args: [NODE, S.scriptPath(home), '--scheduled'], log: S.logPath(home) });
    fs.writeFileSync(file, before);
    const p = S.plan(o);
    assert.strictEqual(p.state, 'update');
    const r = S.apply(p, o);
    assert.strictEqual(r.ok, true, r.lines.join('\n'));
    assert.ok(r.lines.some((l) => /recognised as ours by its Label and ProgramArguments/.test(l)), r.lines.join('\n'));
    const after = fs.readFileSync(file, 'utf8');
    assert.ok(after.includes(S.MARK_XML), 'the mark is back');
    assert.ok(after.includes(`<key>StandardOutPath</key><string>${S.logPath(home)}</string>`), 'the log path the hand fix added is kept');
    assert.ok(fs.statSync(path.dirname(S.logPath(home))).isDirectory(), 'launchd does not make the log folder itself');
    const hashes = [];
    for (let i = 0; i < 3; i += 1) {
      const q = S.plan(o);
      assert.strictEqual(q.state, 'current', `run ${i + 1}`);
      assert.strictEqual(S.apply(q, o).ok, true);
      hashes.push(crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'));
    }
    assert.strictEqual(new Set(hashes).size, 1, hashes.join());
  } finally { fs.rmSync(home, { recursive: true, force: true }); }
});

it('(c) a conflict leaves install and update green and fails only `schedule --apply` and `config set`', () => {
  const conflict = { ok: false, state: 'conflict', lines: [] };
  assert.strictEqual(S.countsAsOk(conflict, { conflict: 'warn' }), true);
  assert.strictEqual(S.countsAsOk(conflict, {}), false);
  assert.strictEqual(S.countsAsOk(conflict), false);
  for (const state of ['unreadable', 'install', 'update']) {
    assert.strictEqual(S.countsAsOk({ ok: false, state }, { conflict: 'warn' }), false, `${state}: a real failure was waved through`);
  }
  assert.strictEqual(S.countsAsOk({ ok: true, state: 'current' }, {}), true);
});

it('(c) the update outcome: a schedule conflict no longer turns a Codex-only deferral into a failure', () => {
  const U = require('../lib/updatecheck.js');
  const ok = S.countsAsOk({ ok: false, state: 'conflict' }, { conflict: 'warn' });
  assert.deepStrictEqual(U.updateOutcome({ ok: false, codexOk: false, codexHeld: true, restOk: ok }),
    { ok: false, codexDeferredOnly: true });
});

console.log(`\nPASS: nightly job ownership and logs (B-399) — ${n} case(s)`);
