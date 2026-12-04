'use strict';
/**
 * The refusal that stands where a credential would reach the transcript.
 *
 * WHY A GUARD AND NOT A LINE OF DOCTRINE. "Never print a key value" was already
 * written, in the operator's own global instructions, and an agent holding it
 * leaked the same OpenRouter key TWICE in one session on 2026-09-05. Not from
 * ignorance — from a construct that reads as its own opposite:
 *
 *     echo "key: ${OPENROUTER_API_KEY:-not set}"
 *
 * That line was written to check whether a variable was SET. `${VAR:-fallback}`
 * expands to the VALUE when it is, so the check printed exactly what it existed
 * to keep quiet. Prose cannot fix a construct that disguises itself; a guard
 * that reads the command before it runs can.
 *
 * FIVE RULES, EACH THE NEGATIVE OF A REAL LEAK, and each carrying the safe
 * spelling. A refusal without a remedy is an obstacle, and an obstacle gets
 * switched off.
 *
 * WHAT IT DELIBERATELY DOES NOT DO. It does not deny a secret-shaped expansion
 * feeding an HTTP header — `curl -H "Authorization: Bearer $TOKEN"` is the
 * legitimate use and denying it would make the guard useless within a day. It
 * reads what could execute and cannot tell an example from an invocation, so
 * every refusal says so and names the escape.
 */

/** Shapes that are live credentials wherever they appear. */
const LITERALS = [
  [/\bsk-or-v1-[0-9a-f]{48,}/, 'an OpenRouter key'],
  [/\bsk-ant-[A-Za-z0-9_-]{24,}/, 'an Anthropic key'],
  [/\bsk-proj-[A-Za-z0-9_-]{24,}/, 'an OpenAI project key'],
  [/\bghp_[A-Za-z0-9]{30,}/, 'a GitHub personal token'],
  [/\bgho_[A-Za-z0-9]{30,}/, 'a GitHub OAuth token'],
  [/\bgithub_pat_[A-Za-z0-9_]{20,}/, 'a GitHub fine-grained token'],
  [/\bglpat-[A-Za-z0-9_-]{18,}/, 'a GitLab token'],
  [/\bxox[baprs]-[A-Za-z0-9-]{12,}/, 'a Slack token'],
  [/\blin_api_[A-Za-z0-9]{16,}/, 'a Linear key'],
  [/\bAKIA[0-9A-Z]{16}\b/, 'an AWS access key id'],
  [/\bAIza[0-9A-Za-z_-]{30,}/, 'a Google API key'],
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, 'a private key'],
];

const SECRETISH = 'KEY|TOKEN|SECRET|PASSWORD|PASSWD|CREDENTIAL|CREDS|APIKEY|AUTH|PRIVATE|PAT';
/**
 * A name says it holds a credential when one of its `_`-separated PARTS is one of
 * those words (plural allowed), or ends in an unambiguous one (`GHTOKEN`,
 * `DBPASSWORD`). The first version matched the words anywhere in the name, so
 * `echo $PATH` (PAT), `$KEYCHAIN_DIR` (KEY) and `$SSH_AUTH_SOCK` (AUTH) were
 * refused as leaks: ordinary work, and a guard that refuses ordinary work gets
 * switched off. `*PATH` names hold locations and `SSH_AUTH_SOCK` a socket path,
 * so both are exempt even when a part matches (`SSH_KEY_PATH`).
 */
const SECRET_PART = new RegExp('^(?:' + SECRETISH + ')S?$');
const SECRET_SUFFIX = /(?:TOKEN|SECRET|PASSWORD|PASSWD|APIKEY|CREDENTIALS?)S?$/;
function secretName(name) {
  if (typeof name !== 'string' || !name) return false;
  if (/PATH$/.test(name) || name === 'SSH_AUTH_SOCK') return false;
  return name.split('_').some((part) => SECRET_PART.test(part) || SECRET_SUFFIX.test(part));
}
/**
 * Dangerous expansions, and the safe ones this same guard RECOMMENDS.
 *
 * `${V:-x}` `${V:=x}` `${V:+x}` `${V:?x}` and bare `$V` all reach the value.
 * `${#V}` gives a length; `${V: -4}` and `${V:0:4}` give a slice. The whole
 * distinction between the last two is a SPACE: `${V:-4}` defaults to the string
 * "4", `${V: -4}` is the last four characters, and a guard that misses it
 * refuses its own remedy. The first version did exactly that, on three of the
 * four spellings it tells the reader to use.
 */
const EXPANSION = /\$(\{)?(#)?([A-Za-z_][A-Za-z0-9_]*)(\}|:\s+-?\d|:\d)?/g;
/** True when the segment expands a credential-named variable to its value. */
function expandsValue(seg) {
  for (const m of seg.matchAll(EXPANSION)) {
    if (!secretName(m[3])) continue;
    const brace = Boolean(m[1]);
    const length = brace && m[2] && m[4] === '}';
    const slice = brace && !m[2] && m[4] && m[4] !== '}';
    if (!length && !slice) return true;
  }
  return false;
}
/** A segment whose FIRST word prints. Presence elsewhere in the line is not it. */
const PRINTS = /^\s*(echo|printf)\s/;
/**
 * `env` whose output goes NOWHERE but the transcript. The pipe is the whole
 * difference: `env | grep -c "^K="` counts and prints no value, and splitting the
 * command on `|` before testing threw that away — the guard then refused the
 * remedy printed in its own message.
 */
const DUMPS_ENV = /(^|[;&\n]\s*)(env|printenv|set)\s*(?=$|[;&\n])/;
const CURL_LOUD = /(^|[\s;&|])curl\b[^;&|]*(\s-v\b|\s--verbose\b|\s--trace)/;
const CURL_AUTH = /(Authorization|X-Api-Key|api[_-]?key|\s-u\s|\s--user\s)/i;

//: A pipe into an interpreter that reads its program from stdin.
const STDIN_PROGRAM = /\|\s*(?:python3?|node|ruby|perl)\s+-(?=\s|$)|\|\s*(?:sh|bash|zsh)\s+-s(?=\s|$)/;
const HEREDOC = /<<-?\s*['"]?\w+['"]?/;

/**
 * How a remedy names the vault door (R04, B-158). The Observatory checkout is not at
 * a fixed path on every machine, so no remedy may spell the checkout directory;
 * the engine resolves its own location. `test/secrets_test.js` refuses any remedy text
 * that names the script without this resolver in front of it.
 */
const USE_SECRET = '"$(project-observatory full-path)/tools/use_secret.py"';

/**
 * What to do when that resolver resolves to nothing (fix round, risk h). Without the
 * engine on PATH `$(project-observatory full-path)` expands to the empty string and the
 * remedy runs `/tools/use_secret.py`, which does not exist — the remedy then fails at
 * exactly the moment it is read. The guard is pure and cannot look at PATH, so the text
 * says it instead of printing conditionally. `test/secrets_test.js` holds every remedy
 * that names the script to carrying this sentence.
 */
const NOT_ON_PATH =
  'If `project-observatory` is not on PATH, that path expands to the root of the disk and '
  + 'fails: run `project-observatory full-path` to see why, or call `tools/use_secret.py` '
  + 'from the Observatory checkout this machine has: never copy the value instead.';

/**
 * The value-free door for Claude settings (G2): the reader refusal stays, and names the
 * command that prints one allow-listed key with credential-shaped strings redacted.
 */
const SETTINGS_DOOR =
  'For a Claude settings file, read one key value-free: '
  + 'npx sshlg-skills settings get enabledPlugins [--file FILE] '
  + '(also hooks, permissions, skillOverrides, extraKnownMarketplaces).';

const TAIL =
  '\nIf this text is QUOTED rather than run (a search, a document, a pasted log), '
  + 'this refusal is wrong about it. The guard reads what could execute and cannot '
  + 'tell an example from an invocation. Pass the body through a file, or split the '
  + 'pattern.';

/**
 * @param {string} command
 * @returns {{rule: string, why: string}|null} null when nothing is denied.
 */
/**
 * Showing output through a masking regex (2026-12-03, project-observatory session fe2f8367): `git show
 * …jwtConstants.ts | sed -E "s/([\"\x27`])[^\"\x27`]{6,}([\"\x27`])/\1<value>\2/g"`. BSD sed does not read
 * `\x27` inside a bracket, the class excluded the digits 2 and 7, and a hex JWT secret holding either was
 * printed whole. A regex written to hide a value proves nothing about the value it meets, so a sed, perl or
 * ruby substitution that writes a redaction marker to the terminal is refused; editing a file in place or
 * writing to a file is not showing, and passes.
 */
const REDACTION_MARKER = /<\s*(?:value|redacted|secret|hidden|masked|token)\s*>|\[(?:redacted|hidden|masked|value)\]|REDACTED|MASKED|\*\*\*/i;
const MASKING_TOOL = /^(?:g?sed|perl|ruby)\b/;
function unquoted(text) {
  return text.replace(/"(?:\\.|[^"\\])*"|'[^']*'/g, '""');
}
function redactsByRegex(command) {
  for (const part of command.split(/\|\||&&|[;\n]/)) {
    for (const stage of part.split('|')) {
      const t = stage.trim();
      if (!MASKING_TOOL.test(t) || !REDACTION_MARKER.test(t)) continue;
      const bare = unquoted(t);
      if (/^g?sed\b/.test(t) && /\s(?:-i\b|--in-place\b|-[a-zA-Z]*i)/.test(bare)) continue;
      if (/^(?:perl|ruby)\b/.test(t) && /\s-[a-zA-Z]*i/.test(bare)) continue;
      if (/(?:^|[^<&0-9])>{1,2}\s*[^&\s]/.test(bare)) continue;   // written to a file, not shown
      if (!/\bs([\/|#,@:]).*\1/.test(t)) continue;                 // no substitution
      return true;
    }
  }
  return false;
}

function inspect(command, options = {}) {
  if (typeof command !== 'string' || !command.trim()) return null;

  // ONE STDIN, TWO PASSENGERS. `producer | python3 - <<'PY'` sends the secret
  // AND the program down the same channel; the pipe wins, the interpreter
  // parses the connection string as source, and SyntaxError prints the line it
  // could not parse — password included. Measured on the operator's own agent,
  // 2026-09-14 (project-observatory DEC-0227). The producer's shape does not
  // matter: any pipe into a program that reads its code from stdin, with a
  // heredoc beside it, is this mistake.
  if (STDIN_PROGRAM.test(command) && HEREDOC.test(command)) {
    return { rule: 'secret-into-stdin-program', why:
      'This pipes into a program that reads its CODE from stdin (`python3 -`, `node -`, '
      + '`sh -s`) while a heredoc also feeds stdin. The pipe wins: the interpreter parses '
      + 'the piped value as source, cannot, and prints the offending line in its error: '
      + 'that is how a DATABASE_URL reached a transcript on 2026-09-14.\n'
      + 'Put the program in a file so stdin carries one thing:  … | python3 probe.py\n'
      + 'Or hand the value over as a variable with the output scrubbed:\n'
      + '  … | ' + USE_SECRET + ' pipe NAME -- python3 probe.py\n' + NOT_ON_PATH + TAIL };
  }

  for (const [rx, what] of LITERALS) {
    if (rx.test(command)) {
      return { rule: 'literal-credential', why:
        `This command carries ${what} as literal text. Anything in a command line is in `
        + 'the shell history and in the process table, where every process on this '
        + 'machine can read it, before the command has even run.\n'
        + 'Put the value in a file with mode 600 and have the program read the FILE, or '
        + 'pipe it on stdin. Never argv.' + TAIL };
    }
  }

  if (redactsByRegex(command)) {
    return { rule: 'regex-redaction', why:
      'This shows output through a regex that masks values. A pattern proves nothing about the value it meets: '
      + 'on 2026-12-03 a sed class that BSD sed read differently left a JWT secret visible in a transcript.\n'
      + 'Read the file inside a script that prints only names, counts, hashes or verdicts, never a line:\n'
      + '  python3 names_only.py FILE      (values compared in memory, nothing echoed)\n'
      + 'To compare a value with a vault slot:  ' + USE_SECRET + ' run --vault-only PROJECT NAME -- python3 compare.py\n'
      + NOT_ON_PATH + TAIL };
  }

  const segments = command.split(/\|\||&&|[;|&\n]/);
  const leaks = segments.some((seg) => PRINTS.test(seg) && expandsValue(seg));
  if (leaks) {
    return { rule: 'expansion-into-print', why:
      'This prints a variable whose name says it holds a credential. `${VAR:-fallback}` '
      + 'expands to the VALUE when VAR is set, so a line written to check whether '
      + 'something is set prints the thing it was meant to keep quiet: that exact '
      + 'construct leaked a live key twice in one session.\n'
      + 'To say it is present:  [ -n "$VAR" ] && echo set\n'
      + 'To say how long:       echo "${#VAR}"\n'
      + 'To tell two apart:     compare them in a program that prints only same/different'
      + TAIL };
  }

  // An internal error while deciding is a refusal, not a pass: the hook is silent on
  // a throw, and silence here is an unguarded read (G5, 2026-11-11). A malformed
  // PAYLOAD still fails silent in the hook; this is a well-formed command the reader
  // contract could not finish.
  let reads;
  try {
    reads = require('./secretreaders.js').inspect(command, options);
  } catch (e) {
    return { rule: 'secret-guard-error', why:
      'The credential-read check could not finish on this command (' + (e && e.name || 'error')
      + '), so it is refused rather than allowed unchecked.\n'
      + 'Split it into simpler steps: run the inner substitution on its own line, keep its '
      + 'result in a variable, and read only value-free facts (test -f FILE, wc -c < FILE). '
      + 'If the command is ordinary, record it as a backlog row in sshlg-skills so the '
      + 'guard learns its shape.' + TAIL };
  }
  if (reads) {
    return { rule: 'reads-secret-file', why:
      'This content reader can print credentials from a protected path or client configuration, and '
      + 'the transcript keeps whatever a command writes.\n'
      + 'To check it exists:    test -f FILE && echo present\n'
      + 'To check its size:     wc -c < FILE\n'
      + 'To check its mode:     stat -f "%Sp" FILE\n'
      + SETTINGS_DOOR + TAIL };
  }

  if (DUMPS_ENV.test(command)) {
    return { rule: 'dumps-environment', why:
      'This prints the whole environment, which on this machine includes exported '
      + 'credentials.\n'
      + 'Name the one you want:  printenv NAME >/dev/null && echo set\n'
      + 'Or count without value: env | grep -c "^NAME="' + TAIL };
  }

  if (CURL_LOUD.test(command) && CURL_AUTH.test(command)) {
    return { rule: 'curl-prints-headers', why:
      'Verbose curl prints the request headers, and this request carries an '
      + 'Authorization header or a -u credential, so the key lands in the transcript '
      + 'even though the command never echoes it.\n'
      + 'Drop -v, and read the outcome instead: '
      + 'curl -sS -o /dev/null -w "%{http_code}"' + TAIL };
  }

  return null;
}

module.exports = { inspect, LITERALS, SECRETISH, secretName, SETTINGS_DOOR, USE_SECRET, NOT_ON_PATH };

/**
 * The layer that exists because the first one cannot be complete.
 *
 * `inspect` denies shapes somebody thought of. A tool that prints its own
 * configuration, a stack trace carrying a header, a `docker inspect` — none of
 * those look like a leak in the command, and all of them put one in the
 * transcript. This reads what came BACK.
 *
 * It cannot unprint. Its whole value is the interval between leaking and
 * knowing: on 2026-09-05 a live key sat in a transcript for hours because
 * nothing looked. A credential noticed in the same turn is rotated in a minute;
 * one noticed at the end of a session has been in a file on disk all day.
 *
 * It reports the SHAPE and where, never the value — a warning that quoted the
 * secret would leak it a second time, into the very context the first copy is
 * already sitting in.
 */
function scan(output) {
  if (typeof output !== 'string' || !output) return null;
  const found = [];
  for (const [rx, what] of LITERALS) {
    const m = output.match(new RegExp(rx.source, 'g'));
    if (m) found.push({ what, count: m.length });
  }
  if (!found.length) return null;
  return {
    found,
    why: 'This command PRINTED something shaped like a live credential: '
      + found.map((f) => `${f.what}${f.count > 1 ? ` \u00d7${f.count}` : ''}`).join(', ')
      + '. It is in the transcript now and cannot be taken back.\n'
      + 'Treat it as compromised and rotate it at the provider before doing anything '
      + 'else; a key that was printed once is a key everything downstream of this '
      + 'session has seen. Then find why it printed: the command is what to change, '
      + 'not this warning.',
  };
}

module.exports.scan = scan;

