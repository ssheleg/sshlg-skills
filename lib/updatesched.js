'use strict';
/**
 * The nightly update job (B-323): the set installs itself on a machine where no session goes
 * idle, too. Until 1.86.0 the only unattended path was the idle hook (`hooks/notification.js`),
 * so a machine whose agents run headless, or whose operator never left a session idle, stayed
 * on its set until somebody typed `update`.
 *
 * - macOS: a LaunchAgent `~/Library/LaunchAgents/me.sshlg.skills.update.plist`, loaded into the
 *   login session with `launchctl bootstrap gui/<uid>`. A calendar job missed while the Mac
 *   slept runs once on wake. An account that never logs in graphically has no such session
 *   (B-334): `daemonFile` is the same job as a LaunchDaemon with `UserName`, which an
 *   administrator installs into the system domain; this launcher prints it and never runs sudo.
 * - Linux: a user timer `~/.config/systemd/user/sshlg-skills-update.{service,timer}`, enabled
 *   with `systemctl --user enable --now`; `Persistent=true` runs a missed night when the user's
 *   manager next starts (at boot with lingering, otherwise at login; no lingering, no run while
 *   logged out).
 * - Windows: a task `sshlg-skills-update` made with `schtasks /Create /SC DAILY`; no file.
 *
 * The job runs `<node> ~/.sshlg-skills/scheduler/lib/updaterun.js --scheduled`: the absolute
 * node path, because launchd and systemd see neither nvm nor Homebrew on PATH, and a copy of
 * this package's `lib/` the launcher refreshes on every `update`, because npx may prune its own
 * cache. The runner asks the registry, then updates only when a newer set is out and none ran
 * in the last day (`lib/updatecheck.js` decides; `update.lock` keeps it apart from the idle
 * updater and the operator's own run).
 *
 * Only mode `auto` (`lib/config.js`) has a job; `notify` and `off` remove it. Pure planning
 * (`plan`, `planRemoval`, the command lists) is separate from the writes (`apply`), which take
 * an injected runner, so fixtures need no scheduler and no HOME. Every file write goes through
 * `apply.protectedWrite` (copy first, compare before replace, read back); a removal copies first.
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const LABEL = 'me.sshlg.skills.update';
const UNIT = 'sshlg-skills-update';
const TASK = 'sshlg-skills-update';
const HOUR = 4;
const MARK = 'sshlg-skills managed update schedule (B-323). `npx sshlg-skills schedule --revert` removes it.';
/** MARK for an XML comment, which may not contain `--` (a plist that does is not XML and launchd skips it). */
const MARK_XML = 'sshlg-skills managed update schedule (B-323). `npx sshlg-skills schedule` with the revert flag removes it.';
/** What ownership is recognised by: stable across releases, so a reworded MARK is still ours. */
const OWNER = 'sshlg-skills managed update schedule';
const RECORD = 'schedule.json';

/** `launchd` | `systemd` | `schtasks` | null for a platform with no scheduler here. */
function platformOf(p) {
  if (p === 'darwin') return 'launchd';
  if (p === 'linux') return 'systemd';
  if (p === 'win32') return 'schtasks';
  return null;
}

/**
 * The minute, stable per account: the same machine always gets the same time (so a rerun
 * writes the same bytes), and a fleet does not ask the registry in the same second.
 */
function slot(home) {
  const h = crypto.createHash('sha256').update(String(home)).digest();
  return { hour: HOUR, minute: h[0] % 60 };
}

/** Where the runner copy lives, and the script the job executes. */
function schedulerDir(home) { return path.join(home, '.sshlg-skills', 'scheduler'); }
function scriptPath(home) { return path.join(schedulerDir(home), 'lib', 'updaterun.js'); }
function recordPath(home) { return path.join(home, '.sshlg-skills', RECORD); }
/**
 * Where launchd writes the job's stdout and stderr (B-399). Without it the job's output went
 * nowhere, which the harness registry reports as `no-log`; a hand fix that added it was undone
 * by the next `update`, which rewrites the plist from this template.
 */
function logPath(home) { return path.join(home, 'Library', 'Logs', 'sshlg-skills', 'update.log'); }

/**
 * PATH for the job: node's own directory first, then where agent CLIs install themselves
 * (`~/.local/bin`: Claude Code's native installer), then the system's, never the caller's shell.
 */
function jobPath(platform, node, home) {
  const dirs = [path.dirname(node)];
  if (home) dirs.push(path.join(home, '.local', 'bin'));
  if (platform === 'launchd') dirs.push('/opt/homebrew/bin', '/usr/local/bin', '/usr/bin', '/bin', '/usr/sbin', '/sbin');
  else dirs.push('/usr/local/bin', '/usr/bin', '/bin');
  return dirs.filter((d, i) => dirs.indexOf(d) === i).join(':');
}

/**
 * Whether a path names a version in one of its directories (`v22.3.0`, `26.10.0_2`, `21.6`,
 * `node-v22.3.0-linux-x64`): the mark of a version manager's own folder (nvm, fnm, Volta, asdf,
 * a Homebrew keg), which removing that version deletes. A name with no dot between digits
 * (`node22`, `a.b`) is not one.
 */
function versionedPath(p) {
  if (!p || typeof p !== 'string') return false;
  const dirs = p.split(/[\\/]+/).slice(0, -1);
  return dirs.some((d) => /^v?\d+\.\d+(\.\d+)*([._+-][0-9A-Za-z]+)*$/.test(d) || /(^|[-_])v?\d+\.\d+\.\d+([-_.]|$)/.test(d));
}

/**
 * The node the job runs: a PATH entry that resolves to the running node, so the path outlives
 * an upgrade (Homebrew's `/opt/homebrew/bin/node`, not its versioned Cellar keg, which
 * `brew cleanup` deletes and launchd then cannot start). Among such entries one whose path
 * names no version wins (B-358: under nvm the versioned folder is first on PATH and is the
 * running binary itself; a `current` link beside it survives `nvm uninstall`), then PATH order.
 * Never another node: an entry that resolves elsewhere is a different version. The running
 * binary only when no PATH entry resolves to it. `o`: {realpath, exists} for fixtures.
 */
function stableNode(execPath, pathDirs, o) {
  const real = (o && o.realpath) || ((p) => fs.realpathSync(p));
  const exists = (o && o.exists) || fs.existsSync;
  let want;
  try { want = real(execPath); } catch (_) { return execPath; }
  let versioned = null;
  for (const dir of pathDirs || []) {
    if (!path.isAbsolute(dir)) continue;
    for (const name of process.platform === 'win32' ? ['node.exe'] : ['node']) {
      const cand = path.join(dir, name);
      try {
        if (!exists(cand) || real(cand) !== want) continue;
        if (!versionedPath(cand)) return cand;
        if (versioned === null) versioned = cand;
      } catch (_) { /* next */ }
    }
  }
  return versioned === null ? execPath : versioned;
}

/**
 * Whether this run may touch the OS scheduler: only for the account's own home (a test or
 * sandbox HOME would load a job into the real login session), and not when told to skip.
 */
function shouldRegister(o) {
  return Boolean(o && o.home && o.accountHome && o.home === o.accountHome && (o.env || {}).SSHLG_SKILLS_SCHEDULE !== 'skip');
}

/**
 * Whether this process runs under the job itself: re-registering then would boot the job out
 * and kill this very update mid-run (launchd ends the job's process group).
 */
function insideJob(env) {
  const e = env || {};
  return e.SSHLG_SKILLS_JOB === '1' || e.XPC_SERVICE_NAME === LABEL;
}

/** A scheduler this login cannot reach (no systemd user manager, no GUI session, no binary). */
const UNREACHABLE = /ENOENT|Failed to connect to bus|No medium found|not been booted with systemd|Could not find domain|Domain does not support|Operation not permitted while System Integrity|user manager|DBUS_SESSION_BUS_ADDRESS|XDG_RUNTIME_DIR/i;

function xml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/** systemd's own quoting for one ExecStart word. */
function unitWord(s) { return `"${String(s).replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`; }

/** The files a platform's job is made of, as `[{file, text}]`. Windows has none. */
function jobFiles(platform, o) {
  const { hour, minute } = slot(o.home);
  const script = o.script || scriptPath(o.home);
  if (platform === 'launchd') {
    const file = path.join(o.home, 'Library', 'LaunchAgents', `${LABEL}.plist`);
    const text = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      `<!-- ${MARK_XML} -->`,
      '<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">',
      '<plist version="1.0">',
      '<dict>',
      `  <key>Label</key><string>${LABEL}</string>`,
      '  <key>ProgramArguments</key>',
      '  <array>',
      `    <string>${xml(o.node)}</string>`,
      `    <string>${xml(script)}</string>`,
      '    <string>--scheduled</string>',
      '  </array>',
      '  <key>StartCalendarInterval</key>',
      `  <dict><key>Hour</key><integer>${hour}</integer><key>Minute</key><integer>${minute}</integer></dict>`,
      '  <key>EnvironmentVariables</key>',
      `  <dict><key>PATH</key><string>${xml(jobPath(platform, o.node, o.home))}</string>`
        + '<key>SSHLG_SKILLS_JOB</key><string>1</string></dict>',
      // Not ProcessType Background: macOS throttles such a job so hard that `npm view` took
      // 38 s and answered nothing (measured 2026-11-07); Nice keeps it out of the way enough.
      '  <key>Nice</key><integer>10</integer>',
      `  <key>StandardOutPath</key><string>${xml(logPath(o.home))}</string>`,
      `  <key>StandardErrorPath</key><string>${xml(logPath(o.home))}</string>`,
      '</dict>',
      '</plist>',
      ''].join('\n');
    return [{ file, text }];
  }
  if (platform === 'systemd') {
    const dir = path.join(o.home, '.config', 'systemd', 'user');
    const pad = (n) => String(n).padStart(2, '0');
    return [
      { file: path.join(dir, `${UNIT}.service`), text: [
        `# ${MARK}`,
        '[Unit]',
        'Description=sshlg-skills: install the next family set when one is out',
        '',
        '[Service]',
        'Type=oneshot',
        `ExecStart=${[o.node, script].map(unitWord).join(' ')} --scheduled`,
        `Environment=${unitWord(`PATH=${jobPath(platform, o.node, o.home)}`)} SSHLG_SKILLS_JOB=1`,
        'Nice=10',
        ''].join('\n') },
      { file: path.join(dir, `${UNIT}.timer`), text: [
        `# ${MARK}`,
        '[Unit]',
        'Description=sshlg-skills: nightly check for the next family set',
        '',
        '[Timer]',
        `OnCalendar=*-*-* ${pad(hour)}:${pad(minute)}:00`,
        'Persistent=true',
        '',
        '[Install]',
        'WantedBy=timers.target',
        ''].join('\n') },
    ];
  }
  return [];
}

/**
 * The label of the system-domain job for one account (B-334): one per user, since several
 * accounts of a machine may each have one. Null for a name launchd's label or a file name
 * cannot carry unquoted.
 */
function daemonLabel(user) {
  return typeof user === 'string' && /^[A-Za-z0-9_][A-Za-z0-9._-]{0,63}$/.test(user) ? `${LABEL}.${user}` : null;
}

/**
 * The nightly job as a LaunchDaemon (B-334): for an account with no graphical login, whose
 * `gui/<uid>` domain never exists, so the LaunchAgent is never loaded. launchd's system domain
 * starts it as `UserName` at the same minute, login or not. Installing it takes an
 * administrator (`/Library/LaunchDaemons`, root-owned, `launchctl bootstrap system`): this
 * module only says what the file is. `o`: {home, node, script, user}. Null off launchd's
 * ground (no user name a label can carry).
 */
function daemonFile(o) {
  const label = daemonLabel(o.user);
  if (!label) return null;
  const { hour, minute } = slot(o.home);
  const script = o.script || scriptPath(o.home);
  const text = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    // Its own words: `schedule` with the revert flag removes the LaunchAgent, never this file.
    `<!-- ${OWNER} (B-334), as a system daemon for one account. An administrator installs and removes it. -->`,
    '<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">',
    '<plist version="1.0">',
    '<dict>',
    `  <key>Label</key><string>${xml(label)}</string>`,
    `  <key>UserName</key><string>${xml(o.user)}</string>`,
    '  <key>ProgramArguments</key>',
    '  <array>',
    `    <string>${xml(o.node)}</string>`,
    `    <string>${xml(script)}</string>`,
    '    <string>--scheduled</string>',
    '  </array>',
    '  <key>StartCalendarInterval</key>',
    `  <dict><key>Hour</key><integer>${hour}</integer><key>Minute</key><integer>${minute}</integer></dict>`,
    '  <key>EnvironmentVariables</key>',
    // HOME is said outright: the runner finds its state under it, and a system-domain job is
    // not promised the account's own.
    `  <dict><key>PATH</key><string>${xml(jobPath('launchd', o.node, o.home))}</string>`
      + `<key>HOME</key><string>${xml(o.home)}</string>`
      + '<key>SSHLG_SKILLS_JOB</key><string>1</string></dict>',
    `  <key>WorkingDirectory</key><string>${xml(o.home)}</string>`,
    '  <key>Nice</key><integer>10</integer>',
    `  <key>StandardOutPath</key><string>${xml(logPath(o.home))}</string>`,
    `  <key>StandardErrorPath</key><string>${xml(logPath(o.home))}</string>`,
    '</dict>',
    '</plist>',
    ''].join('\n');
  return { label, file: `/Library/LaunchDaemons/${label}.plist`, text };
}

/** The read-only question "is this account's system-domain job loaded?": exit 0 means yes. */
function daemonLoadedCommand(o) {
  const label = daemonLabel(o.user);
  return label ? { cmd: 'launchctl', args: ['print', `system/${label}`] } : null;
}

/** Whether an administrator has loaded this account's job into the system domain. */
function daemonLoaded(o) {
  if (o.platform !== 'launchd' || typeof o.run !== 'function') return false;
  const q = daemonLoadedCommand(o);
  return Boolean(q) && o.run(q.cmd, q.args).code === 0;
}

/** The Windows task's command line; `/TR` takes at most 261 characters. */
function taskCommand(o) {
  return `"${o.node}" "${o.script || scriptPath(o.home)}" --scheduled`;
}

/** What registers the job with the OS, as `[{cmd, args, allowFail}]`. */
function registerCommands(platform, o) {
  if (platform === 'launchd') {
    const domain = `gui/${o.uid}`;
    return [
      // A loaded job keeps its old definition until it is booted out; absent is not an error.
      { cmd: 'launchctl', args: ['bootout', `${domain}/${LABEL}`], allowFail: true },
      { cmd: 'launchctl', args: ['bootstrap', domain, jobFiles(platform, o)[0].file] },
    ];
  }
  if (platform === 'systemd') {
    return [
      { cmd: 'systemctl', args: ['--user', 'daemon-reload'] },
      { cmd: 'systemctl', args: ['--user', 'enable', '--now', `${UNIT}.timer`] },
    ];
  }
  if (platform === 'schtasks') {
    const { hour, minute } = slot(o.home);
    const pad = (n) => String(n).padStart(2, '0');
    return [{ cmd: 'schtasks', args: ['/Create', '/F', '/SC', 'DAILY', '/ST', `${pad(hour)}:${pad(minute)}`,
      '/TN', TASK, '/TR', taskCommand(o)] }];
  }
  return [];
}

/** What unregisters it. Every step may fail on a job that is not there. */
function unregisterCommands(platform, o) {
  if (platform === 'launchd') return [{ cmd: 'launchctl', args: ['bootout', `gui/${o.uid}/${LABEL}`], allowFail: true }];
  if (platform === 'systemd') return [{ cmd: 'systemctl', args: ['--user', 'disable', '--now', `${UNIT}.timer`], allowFail: true }];
  if (platform === 'schtasks') return [{ cmd: 'schtasks', args: ['/Delete', '/F', '/TN', TASK], allowFail: true }];
  return [];
}

/** The read-only question "is the job registered?": exit 0 means yes. */
function loadedCommand(platform, o) {
  if (platform === 'launchd') return { cmd: 'launchctl', args: ['print', `gui/${o.uid}/${LABEL}`] };
  if (platform === 'systemd') return { cmd: 'systemctl', args: ['--user', 'is-enabled', `${UNIT}.timer`] };
  if (platform === 'schtasks') return { cmd: 'schtasks', args: ['/Query', '/TN', TASK] };
  return null;
}

function unxml(s) {
  return String(s).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d))).replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&amp;/g, '&');
}

/**
 * Whose job file this is (B-399): `mark` when it carries the ownership line, `job` when it is
 * launchd's job of ours by what it does, null otherwise. The comment alone was the test until
 * 1.97.2, and every plist writer but this launcher drops comments (plistlib, `plutil -convert`,
 * `defaults`, Xcode), so one hand edit made our own job foreign. What launchd itself reads is
 * the test now: the top-level `Label` is ours and `ProgramArguments` is exactly
 * `[<any node>, <this account's runner copy>, --scheduled]`. A binary plist (`plutil -convert
 * binary1`) keeps its ASCII strings as they are, so it is ours when it holds the label, the
 * runner path and the flag. Our label running another program stays foreign.
 */
function owned(platform, text, o) {
  if (text === null || text === undefined) return null;
  const t = String(text);
  if (t.includes(OWNER)) return 'mark';
  if (platform !== 'launchd') return null;
  const script = (o && o.script) || scriptPath(o.home);
  if (t.startsWith('bplist')) {
    return t.includes(LABEL) && t.includes(script) && t.includes('--scheduled') ? 'job' : null;
  }
  const body = t.replace(/<!--[\s\S]*?-->/g, '');
  // The top-level dict only: nested dicts (EnvironmentVariables, StartCalendarInterval) are cut
  // out first, so a key named Label inside one of them is not read as the job's.
  const top = body.replace(/<dict>([\s\S]*)<\/dict>/, (_, inner) => inner)
    .replace(/<dict>[\s\S]*?<\/dict>|<dict\s*\/>/g, '');
  const label = /<key>\s*Label\s*<\/key>\s*<string>([^<]*)<\/string>/.exec(top);
  if (!label || unxml(label[1]) !== LABEL) return null;
  const arr = /<key>\s*ProgramArguments\s*<\/key>\s*<array>([\s\S]*?)<\/array>/.exec(top);
  if (!arr) return null;
  if (/<(?!\/?string>)/.test(arr[1].replace(/<string>[^<]*<\/string>/g, ''))) return null; // only strings
  const args = [...arr[1].matchAll(/<string>([^<]*)<\/string>/g)].map((m) => unxml(m[1]));
  return args.length === 3 && args[1] === script && args[2] === '--scheduled' ? 'job' : null;
}

/**
 * Whether a schedule step's result lets the run it belongs to stay green (B-399, decision (c)).
 * `conflict: 'warn'` is install and update: a file at our path that is not ours is the
 * operator's or another tool's job, left as it is and said; the set itself installed, so the
 * run (and its unattended record) does not fail on it. `schedule --apply` and `config set
 * update.mode` ask for the job itself and fail on it. `unreadable` and every write or
 * registration failure fail everywhere.
 */
function countsAsOk(res, opts) {
  if (res && res.ok) return true;
  return Boolean(res && res.state === 'conflict' && opts && opts.conflict === 'warn');
}

function readText(file) {
  try { return { text: fs.readFileSync(file, 'utf8') }; } catch (e) { return e.code === 'ENOENT' ? { text: null } : { error: e.code || e.message }; }
}

/**
 * What `apply` would do to bring the job level with the mode. `o`: {platform, home, node,
 * script, uid, mode, read}. Returns `{platform, state, files, reason?}`: state is
 * `unsupported` | `unreadable` | `conflict` | `current` | `install` | `update` | `remove` |
 * `absent`; each file is `{file, text, next}` (`next` null deletes). `current` still
 * re-registers when the OS has lost the job; `apply` asks.
 */
function plan(o) {
  const platform = o.platform;
  if (!platform) return { platform, state: 'unsupported', files: [], reason: 'no scheduler this launcher knows on this platform' };
  if (o.mode !== 'auto') return planRemoval(o);
  if (platform === 'schtasks' && taskCommand(o).length > 261) {
    return { platform, state: 'unsupported', files: [], reason: `the task command is ${taskCommand(o).length} characters; schtasks /TR takes 261` };
  }
  const read = o.read || readText;
  const files = [];
  const adopted = [];
  let present = false;
  for (const want of jobFiles(platform, o)) {
    const cur = read(want.file);
    if (cur.error) return { platform, state: 'unreadable', files: [], reason: `${want.file}: ${cur.error}` };
    const who = cur.text === null ? null : owned(platform, cur.text, o);
    if (cur.text !== null && !who) {
      return { platform, state: 'conflict', files: [], reason: `${want.file} was not written by sshlg-skills; left as it is` };
    }
    if (who === 'job') adopted.push(want.file);
    if (cur.text !== null) present = true;
    files.push({ file: want.file, text: cur.text, next: want.text });
  }
  const changed = files.filter((f) => f.text !== f.next);
  if (platform === 'schtasks') {
    // No file says whether the task was ever made: the record does (B-324). Without one this is
    // the first install, so the one-time announcement shows on Windows too; with one, an
    // interactive run still re-creates the task (`/F`), which costs nothing and repairs a task
    // edited by hand.
    const rec = read(recordPath(o.home));
    let registered = false;
    try { registered = Boolean(rec.text && JSON.parse(rec.text).registered); } catch (_) { registered = false; }
    return { platform, state: rec.error || registered ? 'current' : 'install', files: [], register: true };
  }
  if (!changed.length) return { platform, state: 'current', files };
  return Object.assign({ platform, state: present ? 'update' : 'install', files }, adopted.length ? { adopted } : {});
}

/**
 * What removing the job would do: the files of ours, deleted; others' files left alone. On
 * launchd, a job still loaded whose plist is gone is present too (`files: [], loaded: true`):
 * asked with `o.run`, never for a fixture HOME (`register: false`).
 */
function planRemoval(o) {
  const platform = o.platform;
  if (!platform) return { platform, state: 'unsupported', files: [], reason: 'no scheduler this launcher knows on this platform' };
  const read = o.read || readText;
  const files = [];
  for (const want of jobFiles(platform, o)) {
    const cur = read(want.file);
    if (cur.error) return { platform, state: 'unreadable', files: [], reason: `${want.file}: ${cur.error}` };
    if (cur.text !== null && owned(platform, cur.text, o)) files.push({ file: want.file, text: cur.text, next: null });
  }
  if (platform === 'schtasks') return { platform, state: 'remove', files: [], unregister: true };
  if (!files.length && platform === 'launchd' && o.register !== false && typeof o.run === 'function') {
    // A plist deleted by hand leaves its job loaded until logout, still running at night
    // (B-324). Asked only when nothing at all sits at our path: a foreign file there may be
    // what is loaded under the label, and that is not ours to boot out.
    const nothingThere = jobFiles(platform, o).every((want) => read(want.file).text === null);
    const q = loadedCommand(platform, o);
    if (nothingThere && o.run(q.cmd, q.args).code === 0) return { platform, state: 'remove', files: [], loaded: true };
  }
  return { platform, state: files.length ? 'remove' : 'absent', files };
}

/**
 * Carry out a plan. `o`: the plan's options plus `run(cmd, args) -> {code, stdout, stderr}`
 * and `register` (false: write the files, never touch the OS; a fixture HOME is not the
 * account whose login session launchd would load the job into). Returns
 * `{ok, state, lines}`, one line per thing done, every failure named.
 */
function apply(p, o) {
  const lines = [];
  const writer = require('./apply.js');
  const runAll = (cmds) => {
    for (const c of cmds) {
      const r = o.run(c.cmd, c.args);
      if (r.code !== 0 && !c.allowFail) {
        return `${c.cmd} ${c.args.join(' ')} exited ${r.code}: ${String(r.stderr || r.stdout || '').trim().split('\n')[0].slice(0, 200)}`;
      }
    }
    return null;
  };
  if (['unsupported', 'unreadable', 'conflict'].includes(p.state)) {
    return { ok: p.state === 'unsupported', state: p.state, lines: [`not scheduled: ${p.reason}`] };
  }
  if (p.state === 'absent') return { ok: true, state: 'absent', lines: ['no nightly job here: nothing to remove'] };
  if (p.state === 'remove') {
    if (o.register !== false && insideJob(o.env)) {
      // The job itself saw a mode other than auto (B-324): booting the job out from inside it
      // ends this update mid-run. The mode is read again first (this run holds update.lock, so
      // no `config set` changes it meanwhile); either way nothing is removed from here.
      let now = null;
      try { now = typeof o.reread === 'function' ? o.reread() : null; } catch (_) { now = null; }
      if (now === 'auto') return { ok: true, state: 'kept', lines: ['kept: update.mode is auto again (read again under update.lock); the job stays'] };
      return { ok: true, state: 'deferred', lines: [`not removed: this run is the job itself, and booting it out would end this update; `
        + `it runs nothing while update.mode is ${now || o.mode}, and the next interactive install, update or \`schedule --revert\` removes it`] };
    }
    if (p.platform === 'schtasks') {
      const q = loadedCommand(p.platform, o);
      if (o.register === false || o.run(q.cmd, q.args).code !== 0) {
        return { ok: true, state: 'absent', lines: ['no nightly job here: nothing to remove'] };
      }
    }
    // The copies first: a copy that fails must leave the job registered, not half removed.
    const saved = [];
    for (const f of p.files) {
      const c = writer.protect(f.file, { home: o.home });
      if (c.action === 'backup-failed') return { ok: false, state: p.state, lines: [`not removed: no copy of ${f.file} (${c.error})`] };
      saved.push(c);
    }
    if (o.register !== false) {
      const err = runAll(unregisterCommands(p.platform, o));
      if (err) return { ok: false, state: p.state, lines: [`not removed: ${err}`] };
    }
    for (const [i, f] of p.files.entries()) {
      if (readText(f.file).text !== f.text) return { ok: false, state: p.state, lines: lines.concat(`not removed: ${f.file} changed while this ran`) };
      try { fs.unlinkSync(f.file); } catch (e) {
        return { ok: false, state: p.state, lines: lines.concat(`not removed: ${f.file}: ${e.code || e.message}`) };
      }
      lines.push(`removed ${f.file}${saved[i].path ? ` (copy: ${saved[i].path})` : ''}`);
    }
    if (p.platform === 'systemd' && p.files.length && o.register !== false) {
      const err = runAll([{ cmd: 'systemctl', args: ['--user', 'daemon-reload'], allowFail: true }]);
      if (err) lines.push(`warning: ${err}`);
    }
    if (p.platform === 'schtasks') lines.push(`removed the task ${TASK}`);
    if (p.loaded && !p.files.length && o.register !== false) lines.push(`booted out ${LABEL}: it was still loaded although its file was gone`);
    try { fs.unlinkSync(recordPath(o.home)); } catch (_) { /* no record: nothing to clear */ }
    return { ok: true, state: p.state, lines };
  }
  for (const f of p.files.filter((x) => x.text !== x.next)) {
    // An I/O failure is a named failure, never a stack trace that ends the run (B-323, round 6).
    let w;
    try {
      fs.mkdirSync(path.dirname(f.file), { recursive: true });
      w = writer.protectedWrite(f.file, f.next, { home: o.home, expected: f.text });
    } catch (e) {
      return { ok: false, state: p.state, lines: lines.concat(`not scheduled: ${f.file}: ${e.code || e.message}`) };
    }
    if (!w.ok) return { ok: false, state: p.state, lines: lines.concat(`not scheduled: ${f.file}: ${w.action}${w.error ? ` (${w.error})` : ''}`) };
    lines.push(`${f.text === null ? 'wrote' : 'rewrote'} ${f.file}`
      + ((p.adopted || []).includes(f.file) ? ' (recognised as ours by its Label and ProgramArguments; its ownership comment was gone)' : ''));
  }
  if (p.platform === 'launchd') {
    // launchd opens StandardOutPath itself and makes no folder for it (B-399). Before
    // registration, so an account whose LaunchAgent cannot load still has it for its daemon.
    try { fs.mkdirSync(path.dirname(logPath(o.home)), { recursive: true }); } catch (e) {
      lines.push(`warning: ${path.dirname(logPath(o.home))} not made (${e.code || e.message}); the job runs, its output goes nowhere`);
    }
  }
  // What the OS was last given: a definition written from inside the job is on disk but not
  // loaded, and the next interactive run must register it although the file looks level.
  const defHash = crypto.createHash('sha256').update(jobFiles(p.platform, o).map((f) => f.text).join('\0')
    + (p.platform === 'schtasks' ? taskCommand(o) : '')).digest('hex');
  let prior = null;
  try { prior = JSON.parse(fs.readFileSync(recordPath(o.home), 'utf8')); } catch (_) { prior = null; }
  let registeredHash = prior && prior.registered ? prior.registered : null;
  if (o.register === false) {
    lines.push('not registered with the OS: this HOME is not the account\'s own (a fixture or a sandbox)');
  } else if (insideJob(o.env)) {
    // Booting the job out (or re-creating a Windows task) from inside it would kill this update;
    // the file is in place, and the next interactive install, update or login loads it.
    if (p.state !== 'current' || registeredHash !== defHash) {
      lines.push('not re-registered: this run is the job itself; the next interactive install, update or `schedule --apply` registers the new definition');
    }
  } else {
    const probe = loadedCommand(p.platform, o);
    const loaded = probe && o.run(probe.cmd, probe.args).code === 0;
    if (p.state !== 'current' || !loaded || p.register || registeredHash !== defHash) {
      const err = runAll(registerCommands(p.platform, o));
      if (err && UNREACHABLE.test(err)) {
        // B-334: an account with no graphical login whose job an administrator loaded into the
        // system domain is scheduled; saying "not registered" every night would be false.
        if (daemonLoaded(Object.assign({}, o, { platform: p.platform }))) {
          lines.push(`no login session here; the job runs as the system daemon ${daemonLabel(o.user)}`);
          return { ok: true, state: 'daemon', lines };
        }
        // An environment without a user scheduler (a container, WSL without systemd, no GUI
        // login) is not a failed update: said, and the exit code stays what it was.
        lines.push(`not registered: no user scheduler reachable here (${err}); `
          + 'run `npx sshlg-skills schedule --apply` from a login session that has one'
          + (p.platform === 'launchd' && daemonLabel(o.user)
            ? '; for an account that never logs in graphically, `npx sshlg-skills schedule --daemon` prints the job an administrator installs'
            : ''));
        return { ok: true, state: 'unreachable', lines };
      }
      if (err) return { ok: false, state: p.state, lines: lines.concat(`not registered: ${err}`) };
      lines.push(`registered with ${p.platform}`);
    }
    registeredHash = defHash;
  }
  const { hour, minute } = slot(o.home);
  const record = { schema: 1, platform: p.platform, files: jobFiles(p.platform, o).map((f) => f.file),
    task: p.platform === 'schtasks' ? TASK : undefined, node: o.node, script: o.script || scriptPath(o.home),
    registered: registeredHash || undefined,
    at: `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')} local` };
  try {
    require('./store.js').writeJson(recordPath(o.home), () => record);
  } catch (e) { lines.push(`warning: ${RECORD} not written (${e.message})`); }
  return { ok: true, state: p.state, lines };
}

module.exports = {
  LABEL, UNIT, TASK, HOUR, MARK, MARK_XML, OWNER, RECORD, UNREACHABLE, platformOf, slot, stableNode, versionedPath, shouldRegister, insideJob, schedulerDir, scriptPath, recordPath, logPath, jobPath, owned, countsAsOk,
  jobFiles, daemonLabel, daemonFile, daemonLoadedCommand, daemonLoaded, taskCommand, registerCommands, unregisterCommands, loadedCommand, plan, planRemoval, apply,
};
