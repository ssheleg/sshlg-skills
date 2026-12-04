## v1.97.10 (2026-12-04): the install summary names this machine's update command

- **A git machine is no longer told to run npm's `latest`** (B-410, found on the Mac Studio's 1.97.9 install). The
  closing "How the next version arrives" section printed `npx sshlg-skills@latest update` whatever `update.source`
  said; on a git machine that command installs npm's 1.92.7 (B-381), a rollback the `PreToolUse` hook refuses inside
  Claude Code and nothing refuses in a terminal. `lib/updatesource.js` `updateLine()` now gives the line for this
  machine's source: npm keeps `npx sshlg-skills@latest update`; git gets `npx --yes github:ssheleg/sshlg-skills#vX.Y.Z
  update` (or `git+<url>` for another forge) and a note naming `git ls-remote --tags <url>`. `lib/updatemodel.js`
  `notice()` takes it as a fourth argument; without it the npm line stands. `test/updatemodel_test.js` gains one case
  (10 to 11 checks), red before the change (`S.updateLine is not a function`).

## v1.97.9 (2026-12-04): the unattended update waits for the mirror and fails by name

- **A tag the primary forge holds before GitHub does no longer fails in silence** (B-408; Fabric CEO, request
  d94980e3, found by task-pipeline-8a on the MacBook: v1.97.7 on Forgejo, GitHub still at v1.97.6). Releases are
  tagged on Forgejo first (order 722) and reach GitHub, where `npx github:` installs from, when the mirror runs. The
  unattended runner (`lib/updaterun.js`, idle and nightly) ran `npx` for a tag the source did not hold, kept only
  `ok: false`, printed nothing (the launchd log stayed empty), and the next session said "FAILED: run
  `npx sshlg-skills@latest update` to see why", the rollback command a git machine's hook refuses. Now, on
  `update.source git`, it asks the install source for the exact tag first (`git ls-remote`), waits up to ten minutes
  for the mirror (`SSHLG_SKILLS_MIRROR_WAIT_S`, 0 for none), and a tag still missing fails by name: the tag, the
  source and its newest tag. A failed `npx` keeps its last error line (credentials in URLs masked, at most 300
  characters). Both go to stderr (the scheduler's log) and to `state.json` `updateCheck` as `reason` and `spec`, and
  the session's FAILED line names the reason and the command for this machine's source. Reading the tag from Forgejo
  instead was weighed and not taken: the launcher then installs member commits from GitHub, which lag by the same
  mirror. `test/updatesource_test.js` gains 7 cases (four pure, three through the runner with stub `git` and `npx`);
  the three runner cases were red before the change (`npx ran for a tag the source does not hold`).
- **Why GitHub stopped at v1.97.6:** the Studio's mirror IP-gates every outward push to a public repository on the
  lines it adds since GitHub's state, and held `main`, `v1.97.7` and `v1.97.8` (`mirror.json`, run of 2026-12-04
  16:13 UTC: `IP gate: ip gate exit 1`). The flagged passage was the B-383 backlog row: one edit re-added the whole
  row, and its words on agent templates and the rule routes read as a `[secret]` disclosure. The row now names the
  route list by its file (`lib/rulesselect.js`) and the template targets in general words; the gate passes on the
  lines this release adds over GitHub's `main` (`ip_gate.py scan`, exit 0). `v1.97.7` and `v1.97.8` stay off GitHub:
  their trees still hold the old row; this release's tag is the first after `v1.97.6` that the mirror publishes.
- **B-409 filed:** an `npx` that resolves to this repository's own checkout installs whatever that checkout holds;
  on 2026-12-04 the MacBook's runtime was found at 1.55.3, the version of a stale local branch, with no downgrade
  guard in that launcher.

## v1.97.8 (2026-12-04): eight members re-pinned with their system documentation in English

- **B-402 closed** (Fabric CEO order 72185b98, fabric-workspace request 448b47fa): the members' living system lines
  (docs, comments, config) are English, measured by the vendored `tools/lang/cyrillic_scan.py`: 350 lines in the 9
  repositories on 2026-11-30, 0 at these pins (`check` exit 0 in each). Owner quotes and the Russian trigger phrases
  routing must match stay, set in «» so the scanner reads them as data.
- **Pins:** super-ux 0.69.5, make-skill 0.33.10, sheleg-dev 0.16.6, agent-stack 0.33.6, agent-sync 1.23.12,
  seo-aeo-audit 0.33.2 and task-pipeline 1.131.2 (each its English-docs release), and sheleg-design 1.70.1: the
  installer's routing step runs the installed launcher with `node`, never `npx`, and skips itself on a loaded
  machine (`ROUTERS_MAX_LOAD` 1.5), with `test/offer_routers_test.js`.
- **Family description total 11471 → 11497** (DOCMAP, a recorded choice): the «» quotes around Russian trigger phrases
  add 26 characters (seven sheleg-dev skills +2 each, agent-sync +8, sheleg-design +4); B-374 wins them back.
- **B-407 filed:** member CI on Forgejo is red for runner reasons (root, `pipefail`, a new strict-validator warning,
  the House skill audit), the same reds as on the members' earlier Forgejo candidates.

## v1.97.7 (2026-12-04): direct X profile links; `update.source git`

- **Every link to @sshlg93 is the profile itself** (owner order of 2026-12-02, relayed by the Fabric CEO): README,
  the site's follow button and footer (`scripts/site.js`) and nine member READMEs point at `https://x.com/sshlg93`
  instead of `x.com/intent/follow`, with the visible text unchanged. The site's popup script for the follow intent is
  gone, so the link is an ordinary new tab. `test/site_test.js` asserts the profile URL on every follow control, that
  no page links to `x.com/intent/`, and that no popup script is left. History entries below stay as written.
- **`update.source git`: the updater reads release tags, and the hook refuses an update that rolls a machine back**
  (Fabric CEO, 2026-12-02, harness parity check STU-476: the Mac Studio on 1.96.0, the MacBook on 1.92.7, npm stuck at
  1.92.7 behind the owner's two-factor code, B-381). `lib/updatesource.js`: with `npx sshlg-skills config set
  update.source git` the session probe and the nightly job ask `git ls-remote --tags` for the highest `vX.Y.Z` and run
  `npx --yes github:ssheleg/sshlg-skills#vX.Y.Z update` (`SSHLG_SKILLS_GIT_URL` for another repository); `npm` stays the
  default. The session notice names the same command. The `PreToolUse` hook denies `npx … sshlg-skills@latest update`
  on a git machine, or wherever npm's cached `latest` is older than the installed version, and a pinned older version,
  naming the tag to run: that command installed 1.92.7 over the MacBook's 1.96.0 runtime on 2026-12-01.
  `test/updatesource_test.js` (26 cases, three through the hook process; negative control: a `rollback` that
  answers nothing fails it).
- **Why a space kept agent-sync 1.23.7** (Fabric CEO, order 7b27679d): the Studio's `sshlg` space ran `update` from
  npm's `latest`, 1.92.7, and `update` installs the member commits of the launcher that runs it, never a local checkout;
  1.92.7 (like 1.96.0 and 1.97.0) pins agent-sync at `0e9eb5fd` (1.23.7), and 1.97.1 moved the pin to `1e17e2b2`
  (1.23.11), which this release keeps. npm stays at 1.92.7 until B-381's token, so such a space moves only by the git
  source; three cases in `test/updatesource_test.js` name the incident. 1.97.2's guard (B-397) refuses the same
  downgrade inside a launcher that has it; this hook refuses the command before npm's 1.92.7, which has no guard, runs.
- **English system docs are part of `npm test`** (family row B-402, order 72185b98): `test/english_docs_test.py` runs the
  vendored scanner (`tools/lang/cyrillic_scan.py`, refreshed to fabric-workspace main `271fa89d`, hash pinned in
  `tools/lang/SOURCE`) over doc, comment, config and other lines. The old CI step checked doc and comment only, and
  GitHub Actions no longer run it. `.cyrillic-allow` gains the two routing eval files (Russian requests the router
  must recognise) and the CLI golden (the launcher's own Russian interface strings), each with its reason; a
  negative control shows a Russian doc or config line fails and an owner quote in «» passes.
- **Members re-pinned for that link:** agent-stack 0.33.5, make-skill 0.33.9, seo-aeo-audit 0.33.1, sheleg-design
  1.69.3 (then 1.70.0 from 1.97.4), sheleg-dev 0.16.5, super-ux 0.69.4, telegram-dev 0.5.7 (sheleg-design and telegram-dev took one more patch:
  their X-link release added no verification-ledger section, which the hub's validator counts as a lagging ledger).
  task-pipeline (1.131.1 since 1.97.6) and agent-sync 1.23.11 keep the pins of 1.97.6 and 1.97.1, which already contain their X-link
  releases (1.121.2 and 1.23.10). This work was cut as 1.97.0 on a branch while other sessions released 1.97.0 to
  1.97.6 from `main`; it is rebuilt on 1.97.6 under the next number. web3d-dev and xr-dev keep their pins.
- **The windows job no longer waits forever on Forgejo** (B-403): `runs-on` is `windows-latest` on GitHub and
  `ubuntu-latest` elsewhere, beside the `if` that skips it there. Forgejo evaluates a job's `if` on the runner that takes
  it, and no runner takes `windows-latest`, so the `if` alone left run 11978's job `waiting`.
- **The MCP schema bridge cannot abort at exit any more** (B-404, crash class `6c8dcce3fb71`, board request 4cd6e0df):
  1.97.3's fix still let two paths reach a normal shutdown, an exception whose traceback could not be written and a
  signal after `main` returned, and that shutdown aborts while the stdin reader is blocked in a buffered `readline`.
  The reader now reads fd 0 with `os.read`, and `run()` leaves through `os._exit` in a `finally`. Three new cases.
- **The secrets suite's random draw no longer fails one run in about 400** (B-250 follow-up, Forgejo run 12266): a
  600-character token that holds `ghp_`, `gho_` or `AIza` after a boundary (27 in 21,000,000 draws) is left by the
  labelled layer to `secrets.scan`, which reports it; the draw counted only the labelled layer. It now counts either,
  and a planted case asserts the hand-off.
- **The secret guard refuses a regex "redaction" of a secret-bearing read** (class fix of the 2026-12-03 miss, session
  fe2f8367): a pipeline that prints a file through `sed`/`perl`/`ruby` substitutions writing a marker (`<value>`,
  `[redacted]`, `***` and the like) to the terminal is refused as `regex-redaction`. Such a mask is only as good as its
  pattern: BSD sed read `\x27` inside a bracket as the characters `\`, `x`, `2`, `7`, so values holding 2 or 7 passed
  through. In-place edits (`sed -i`, `perl -i`), output written to a file and stages without a substitution still pass;
  the remedy names a script that prints only names, counts, hashes or verdicts.
- **`rules export` reads a scalar wrapped over several lines** (B-383): the rule records' YAML subset now takes a
  plain, single- or double-quoted scalar continued on deeper lines (YAML folding: a break reads as a space, a blank line as
  a newline; a comment inside it is refused). The personal home's seeder wraps `text` at 120 columns, so 195 of its 262
  records were refused before; every file of that home now parses equal to PyYAML. The writer still writes one line.
- **The suite runs as an ordinary user on Forgejo** (B-405): the runner runs jobs as root, and root ignores the file
  modes the backup-refusal cases set, so five suites failed there only (run 11978). `scripts/ci/unprivileged.sh` is the
  `npm test` step's shell: as root it runs the step as a created user and hands the workspace back; otherwise it runs as
  itself. The three jobs also install PyYAML, which GitHub's image ships and Forgejo's does not: without it the
  validator skipped its workflow parse and the unparseable-workflow plant passed (run 12073).
  One self-test quoted a step name holding `` `npm test` `` in double quotes, so bash ran the whole suite inside it and
  passed its output as an argument: `Argument list too long` (run 12266). The name is single-quoted now.

## v1.97.6 (2026-12-04): task-pipeline 1.131.1, dispatch worktrees stay clean so they can be removed

- **task-pipeline 1.131.1** (`a0146739`, tag `v1.131.1`; the pin was 1.129.1, so 1.130.0 and 1.131.0 arrive with it):
  `ledger.py hook` writes nothing into a run ledger a working tree only inherited (byte for byte HEAD's blob), and
  `memory-nudge.sh` keeps its markers in the git dir, so a dispatch worktree of a host that commits an unowned
  `.task-pipeline/run.md` stays clean and Switchboard can remove it (DEC-0008; on the Mac Studio such copies held about
  20 GB on 2026-12-03). 1.130.0 adds `model_policy.py` and the check that the spec-only model tier runs only spec steps;
  1.131.0 makes `spec_protocol.py check` require a decisions table with each decision's origin and an `Exceeded` block
  when research found a better way. Requested on the board by the task-pipeline project (message 1eecdd94). Pinned in
  `skills.json`, `claude-plugin-pins.json`, the README row, the CLI golden and `ctx-04.06`.

## v1.97.4 (2026-12-04): sheleg-design 1.70.0, every design delivery ends on the art director's verdict

- **sheleg-design 1.70.0** (`db70a37d`, tag `v1.70.0`; the pin was 1.68.0, so 1.69.0 to 1.69.3 arrive with it): a new
  `ART_DIRECTOR.md` closes every piece of design work with a written accept, iterate or reject, judged by a blind panel
  of three or more model families other than the generator's, over a checklist where an unmeasured row blocks like a
  failure (rule R67 of the agents database, board request ecde6c60); a new `templates/one-prompt-brief.md` turns one
  sentence into a full brief; the director record gains a `Verdict` that `--check-record` enforces, so **a record that
  passed under 1.69 fails until it carries one**. 1.69.0 added the never and keep register, the brand character's single
  source, judging at the size shown and slop markers V050 to V052; 1.69.2 and 1.69.3 fixed the README's X link and the
  member's verification ledger. Pinned in `skills.json`, `claude-plugin-pins.json`, the README row, the CLI golden and
  `ctx-04.06`.

## v1.97.3 (2026-12-03): the nightly job logs, stays ours without its comment, and a stale run keeps newer launchers

- **The LaunchAgent logs** (B-399 (a), `lib/updatesched.js`): `StandardOutPath` and `StandardErrorPath` are
  `~/Library/Logs/sshlg-skills/update.log` in the template and in `schedule --daemon`'s file; the folder is made before
  registration. A hand fix for the harness registry's `no-log` finding was undone by the next `update`, which rewrites
  the plist from the template.
- **Ownership by what the job does** (B-399 (b)): a plist without the ownership comment is ours when its top-level
  `Label` is `me.sshlg.skills.update` and `ProgramArguments` is exactly `[<node>, <runner copy>, --scheduled]` (a binary
  plist: those strings). It is rewritten from the template (copy first) with a line saying so; `schedule --revert`
  removes it. Cause: a writer that drops XML comments rewrote a Studio space's plist at 11:28 UTC, so 1.97.1 called its
  own job a `conflict` (Fabric CEO, studio-agent board request 24a69387).
- **A foreign job file does not fail install or update** (B-399 (c), decision): it is still left alone and reported,
  now with a warning; `restOk` stays true, so a run where only Codex held its plugins back records
  `codexDeferredOnly: true` rather than a family failure. `schedule --apply` and `config set update.mode` still fail on it.
- **Launcher copies are pruned by version** (task 310c26a9, `lib/selfcopy.js` `pruneList`): a copy newer than the
  running package is never removed, older ones are ranked by version, not write time; a folder that is not
  `<X.Y.Z>-<digest>` is left alone.
- **MCP schema bridge exits cleanly** (B-398, `scripts/host-compat/mcp_schema_bridge.py`): it no longer aborts with `Fatal Python error: _enter_buffered_busy` (SIGABRT, a "Python quit unexpectedly" report on macOS) when the server exits while the host keeps stdin open. It flushes and leaves through `os._exit`, so stdin is never finalized under the daemon reader, and a host that closes stdout first ends the session without a traceback. Exit codes are unchanged. The bridge is not in the npm package; installed copies are refreshed by copying the file.

## v1.97.2 (2026-12-03): `install` and `update` refuse to move a machine back to an older set

- **Downgrade guard** (B-397, `lib/downgradeguard.js`): before anything changes, and before the launcher copies itself
  (which also prunes older copies), `install` and `update` compare the running package with the newest complete
  launcher copy in `~/.sshlg-skills/launcher/` and with the user-scope Claude Code plugins in `installed_plugins.json`.
  Anything newer refuses the run with exit 3, naming each newer version, where it is and the newer launcher's route
  (`node <launcher>/bin/sshlg-skills.js update`). No network is read; equal versions pass; `--dry-run` shows the same
  refusal. `--allow-downgrade` keeps the old behaviour for a deliberate rollback and names what moves back. Cause:
  on 2026-12-03 at 12:59 UTC `npx --yes sshlg-skills@latest update` ran npm's stale `latest` (1.92.7) in a Studio space
  that held launcher 1.97.1 and moved task-pipeline, super-ux and agent-sync back (Fabric CEO, board thread 024b9d27).
  The guard protects a machine once npm's `latest` carries it; 1.92.7 itself has none.

## v1.97.1 (2026-12-03): agent-sync 1.23.11, one key per guarded register

- **agent-sync 1.23.11** (`1e17e2b2`, tag `v1.23.11`): `acquire` of a guarded path also takes that register's resource
  key and gives the path key back when another run holds it, naming the holder and the two commands; `status` flags a
  path key held without its resource key. Before it, a run holding `docs/backlog.md` and a run holding
  `res--<repo>--docs-backlog-md` both won one register (defect from fabric-agent-contract, board request cc7979b0).
  Pinned in `skills.json`, `claude-plugin-pins.json`, the README row, the CLI golden and `ctx-04.06`.

## v1.97.0 (2026-12-03): `rules select`, `inventory`, `render` and `incidents`; task-pipeline 1.129.1; a publish route without GitHub Actions

- **The rule registry renders its views** (B-383 C2, PRs #400 to #405): `npx sshlg-skills rules select` (the rules one session
  combination loads, and each one's route), `rules inventory` (every rule view and its coherence), `rules render --check` (the
  candidate check: exit 0, 1 when a view's bytes changed, 3 on overflow, conflict, an undeliverable or mixed-side
  record), `rules render` (writes each passed view as the `SSHLG:RULES:VIEW` block of its file through the staged write
  protocol, every byte outside the block kept) and `rules incidents [--file]` (one incident per view and reason, filed
  to the board's `ceo.task` Project). The `PreToolUse` hook denies a hand edit inside the block's span.
- **task-pipeline 1.129.1** (`0d94e8c5`): pinned in `skills.json`, `claude-plugin-pins.json`, the README row and the
  CLI golden; 1.129.0 stays on Forgejo only.
- **`npm run publish:npm -- vX.Y.Z [--dry-run]`** (B-381, `scripts/publish-npm.js`, `lib/npmpublish.js`): publishes
  a tagged release from a clean checkout of its annotated tag with the token in Project Observatory's vault slot
  `sshlg-skills/prod/NPM_TOKEN`, through `use_secret.py run --vault-only`; the value is in no file, argv or log. It
  refuses a lightweight tag, a HEAD off the tag, a dirty tree, a version or CHANGELOG mismatch and a version older than
  npm's `latest`, runs `test/validate.py`, then waits until the registry serves the version. GitHub Actions are off
  since order 722, so `release.yml`'s OIDC publish no longer runs; this is the route until a Forgejo lane exists.
- Four archived documents name no other project (isolation, PR #407).

## v1.96.0 (2026-11-30): `rules export`, the rule registry's first reader; Claude Code's PROTOCOL region refreshes

- **`npx sshlg-skills rules export --home <path> [--json]`** (B-383 first part, M2-02, PR #394): the rule registry's one
  reader (`lib/rules-export.js`, `rules-export/1`); exit 0 when every record is valid, 1 when one is refused (file, line,
  reasons), 2 on usage or a missing home; it writes nothing. Under it, `lib/rulerecords.js` is a pure module: the strict
  YAML subset of the intake (anchors, aliases, tags, flow collections, block scalars and tabs refused with `file:line`),
  a `dump` that writes only that subset, `ruleId` from `sha256(orderId:orderSeq)`, and the `rule/1` and `home.yaml`
  guards.
- **`update` refreshes a PROTOCOL region last written by 1.54.6 to 1.55.x** (B-394, PR #397): the 1.55.x refusal
  paragraph joins the region's known lines (`lib/routers.js` `PROTOCOL_1_55`), so `~/.claude/CLAUDE.md` on such a
  machine takes the em dash rule and the feedback line instead of being kept as a hand edit.
- **`blocks install --agent claude` inside a Switchboard isolated home** (B-393, PR #395): the writer follows only a
  profile home's link to the default home's instruction file.

## v1.95.0 (2026-11-30): the feedback line in the routing block, English system documentation (wave 1)

- **The routing block names the feedback rule** (B-392 part a, M13-06a, PR #392): one line in the block's protocol
  region (`lib/routers.js` `PROTOCOL_LINES`) links fabric-workspace `knowledge/feedback-protocol.md` and copies none
  of it, so every host's sessions learn where the feedback rule lives after `update`. The block budget moves from
  15,500 to 15,800 characters. Part (b), the `watch` field in `rule/1`, waits on B-383 and B-384.
- **English system documentation, wave 1** (order 72185b98, board request 448b47fa, PR #374): Russian phrases in code
  comments, tests and the README are quoted, and `python3 tools/lang/cyrillic_scan.py check .` (vendored from
  fabric-workspace, hash in `tools/lang/SOURCE`) runs in `validate` and the `.githooks/pre-commit` hook, with one
  reason per glob in `.cyrillic-allow` for dated records and router input fixtures.
- Backlog: the module 2 rows of the reliability program (B-383 to B-391), the feedback row (B-392) and B-393 (`blocks
  install --agent claude` in a Switchboard isolated home) land from stranded PRs #375 and #377 (PR #392).
- `test/runtime_recovery_test.js` gives its launcher calls 60 s instead of 15: on a machine at load average 60 one call
  took longer and the suite failed while the code was correct (Fabric task ec2f32be).
- Distribution: as for 1.94.0, an npm publish needs the owner's 2FA web approval (B-381), so hosts take this release
  from the tagged checkout with `env -u CLAUDE_CONFIG_DIR node bin/sshlg-skills.js update`.

## v1.94.0 (2026-11-30): `audit runner`, each runner's load and trigger check

- **`npx sshlg-skills audit runner <id> [--json]`** (B-371 load half, PR #387): `runner-check/1` for one runner
  (`claude-code`, `codex`, `hermes`, `pi`, `kimi`): every family member's skills against the copies the `audit skills`
  walker reads for it. Exit 0 loaded or absent by design (Codex with an isolated `CODEX_HOME`), 1 missing, 3 not read.
- **`audit runner <id> --probes | --grade <answers.json>`** (B-371 trigger half, PR #388): `runner-probes/1` prints one
  probe per family skill, a trigger phrase from the skill's own `SKILL.md` description at the pin (never a refusal
  phrase; otherwise its `Use when` clause); `--grade` reads `runner-answers/1` and answers `runner-trigger/1` (exit 0
  routed, 1 misrouted or silent, 3 not all answered, 2 a file for another runner or shape), for the nightly runner
  matrix.
- **Kimi Code is read** (B-371, PR #388; B-376, PR #389): `audit skills` and `audit runner kimi` read Kimi Code's skill
  roots as Kimi Code 2.1.1 discovers them (`<KIMI_CODE_HOME or ~/.kimi-code>/skills`, `~/.agents/skills`, and with
  `--project` the Git root's `.kimi-code/skills` and `.agents/skills`), and the routing block in both files Kimi reads
  for instructions by the block's own `SSHLG:ROUTERS:BEGIN` marker and the `SSHLG:ROUTERS:OPTOUT` line; an opted-out
  entry reads `opted-out`, not present. No Kimi-only routing target: it would get round the operator's opt-out.
- B-369 first step (PR #386): the places where a pinned member writes a report file, commit-addressed, and the
  `artifacts.record` call each member owes once the adapter ships it. B-375 closed: the opt-out phrases ship in the
  pinned task-pipeline 1.120.0.
- Distribution: as for 1.93.0, an npm publish needs the owner's 2FA web approval (B-381), so hosts take this release
  from the tagged checkout with `env -u CLAUDE_CONFIG_DIR node bin/sshlg-skills.js update`.

## v1.93.0 (2026-11-30): `audit skills` and `digest`, a read-only skills audit with the pins' digests

- **`npx sshlg-skills audit skills [--json] [--project <dir>]`** (B-368, ST-18, PR #378): a read-only report of the
  skills each runner loads (Claude Code, Codex, Pi, Hermes) with four hint kinds, `duplicate`, `shadowed`, `stale` and
  `unused`, in the `skills-audit/1` shape whose items are the contract's `project-setup/1` skills items. Each hint names
  its runner and the command a person or agent may run; the audit runs none.
- **`npx sshlg-skills digest [<member>] [--json]`** (B-378, PR #379): the `skill-digest/1` values (fabric-agent-contract
  DEC-0204, DEC-0206) of each pinned member and its skills, read from `claude-plugin-pins.json`, so a device baseline
  can require "the family at this release" by digest.
- **A `stale` finding cites the pin digest** (B-378, PR #384): the finding's evidence carries `pinned` (plugin, pinned
  and installed version, plugin and skill digest per runner); the hint keeps the contract's shape.
- The `labelled_secrets` B-250 property test no longer fails about once in 200 runs: its random draw skips the
  scanner's accepted residue (a placeholder word between two base64url letters), and the trade is asserted on its own
  (Fabric task 2783e720).
- CONTRIBUTING: merging while hosted CI is unavailable (local checks on the PR head, merge pinned to the SHA) (#381).
- Distribution: hosted Actions are locked for billing and an npm publish needs the owner's 2FA web approval (B-381), so
  hosts take this release from the tagged checkout with `env -u CLAUDE_CONFIG_DIR node bin/sshlg-skills.js update`.

## v1.92.9 (2026-11-30): task-pipeline 1.120.0 pinned (the cycle guard, one run ledger per run)

- **task-pipeline 1.120.0 pinned** (tag `v1.120.0` at `fa142f1`, ssheleg/task-pipeline main): 1.119.0 gives every run
  one run ledger owned by one session (cycle v2 lane L1), and 1.120.0 adds `scripts/cycle_guard.py`, the cycle
  watcher's rules W-1 to W-13 refused in code (every step marked `subscription` or `tokens` in advance, a budget per
  step and per cycle, a journal of every call). Versions 1.115.0 to 1.119.0 were never released on their own; their
  changes ship in 1.120.0. Its suite `npm run test:all` ran green on the Mac Studio.
- B-380. The CLI golden and the ctx-04.06 receipt follow the pin.
- Distribution: npm still serves `task-pipeline-skill` 1.114.0 and `sshlg-skills` 1.92.7, because an npm publish
  needs the owner's 2FA web approval and hosted Actions are locked for billing. Hosts take this pin from the merged
  checkout with `env -u CLAUDE_CONFIG_DIR node bin/sshlg-skills.js update`.

## v1.92.8 (2026-11-28): super-ux 0.69.1 pinned (AT-17, no devaluation in public text)

- **super-ux 0.69.1 pinned** (tag `v0.69.1` at `ad65da1`, ssheleg/super-ux#71, on top of `v0.69.0` at `65b92c6`,
  ssheleg/super-ux#70): the copywriting catalogue gains AT-17 "no devaluation in public text", the owner's rule of
  2026-11-28 (Fabric board request 976e4a2f), and 0.69.1 names the exceptions its checker found.
- B-379. The CLI golden and the ctx-04.06 receipt follow the pin.

## v1.92.7 (2026-11-25): super-ux 0.68.0 and sheleg-design 1.68.0 pinned (UI mechanics, the action map)

- **super-ux 0.68.0 pinned** (tag `v0.68.0` at `e10cb7a`, ssheleg/super-ux#67): a screen's `Actions:` table (the action
  map), `ux_lint.py` U096 to U106, and the novice in the test panel.
- **sheleg-design 1.68.0 pinned** (tag `v1.68.0` at `4c0accc`, ssheleg/sheleg-design-skill#67): control profiles and
  spacing, iPad and regular width, screen ceilings.
- Both found by `python3 test/check_pins.py` (BEHIND) during the B-370 audit; both members released on 2026-11-23
  for the operator's order of that day (request dcc725be). The CLI golden and the ctx-04.06 receipt follow the pins.

## v1.92.6 (2026-11-25): the content-read guard lets source code under `secrets/` be read (B-367)

- **`secrets/` folders no longer hide source code** (PR #351, Fabric board request 08206413 from webpilot, BL-266):
  `secretsFolder` in `lib/secretreaders.js` lifts the folder rule for `.js`, `.jsx`, `.ts`, `.tsx`, `.mjs`, `.cjs`,
  `.mts`, `.cts` and `.py`. Key-file names (`.env`, `*.pem`, `*.key`, `credentials.json`), every other extension under
  `secrets/`, the agentgateway key folder and a recursive search of a `secrets/` folder stay refused.
- `node test/secret_readers_test.js`: 181 checks; webpilot's two Read cases were red on the previous code.

## v1.92.5 (2026-11-25): agent-sync 1.23.7 pinned; the coordination page tells the truth about this hub (B-344)

- **agent-sync 1.23.7 pinned** (npm `@ssheleg/agent-sync@1.23.7`, PRs ssheleg/agent-sync#52, #53 and #54, tag `v1.23.7`
  at `0e9eb5f`): `setup` no longer writes "credentials read from `(none found)`" for a repository with no
  `.env.agent-sync`, nor "Ids live in the parent repository" for one that is not a submodule; the local gate tells a
  suite's leak from another session's write.
- `docs/AGENT_SYNC.md` regenerated with `agent_sync.py setup` from the pinned script; both lines read back.
- The CLI golden and the ctx-04.06 receipt follow the pin.

## v1.92.4 (2026-11-25): seo-aeo-audit 0.33.0 pinned (Google's ranking hub and generative AI controls)

- **seo-aeo-audit 0.33.0 pinned** (PR ssheleg/seo-aeo-audit#72, squash `9649d47`, tag `v0.33.0`): research of
  Google's Search Central update of 2026-11-24 (the ranking hub, advance notice of significant ranking updates, the
  five generative AI controls, the planned `__usage_ai-training` token, how AI Overviews and AI Mode pick supporting
  links), carried into the update timeline, the crawler table (track K2a) and the AI-answer checks.
- The CLI golden and the ctx-04.06 receipt follow the pin.

## v1.92.3 (2026-11-24): task-pipeline 1.114.0 pinned (money by role, the project brain's minimum)

- **task-pipeline 1.114.0 pinned** (npm `task-pipeline-skill@1.114.0`, PR ssheleg/task-pipeline#188, release run
  45276162070): the owner's order of 2026-11-23 on the model and token budget by role. A spec's meanings are thought by
  the strongest model by tokens in one call and its text is written on the subscription; validators answer by tokens one
  call each; every token call is booked with its route, model, cost and task (`scripts/spend.py`, with the
  development-mode ceiling warning). It also ships the project brain's minimum (`scripts/brain.py recall`: up to ten
  lines from this project's own memory before a task, read-only) and the lesson index fix (B-163).
- The CLI golden and the ctx-04.06 receipt follow the pin.

## v1.92.2 (2026-11-23): task-pipeline 1.113.1 pinned (the consilium, the default judge)

- **task-pipeline 1.113.1 pinned** (npm `task-pipeline-skill@1.113.1`, PRs ssheleg/task-pipeline#186 and #187): every
  evaluation and decision from size M up goes to a council of models of different vendors, judged blind, and the
  strongest model of the host's map rules last (`scripts/consilium.py`, `references/consilium.md`). The owner's order of
  2026-11-23 (requests 6f5b7054 and 62e0c402). It also carries 1.112.x (the novice walk in the design review), which
  never reached npm on its own.
- The CLI golden and the ctx-04.06 receipt follow the pin.

## v1.92.1 (2026-11-23): agent-stack 0.33.4 pinned; «аудит агента» routes by its two phrases

- **agent-stack 0.33.4 pinned** (npm `@ssheleg/agent-stack@0.33.4`, agent-stack PR #76, B-162): the agent-harness
  description advertises «аудит промпта и инструментов агента» and «аудит системного промпта агента» in place of the
  bare «аудит агента», which names two jobs (agent-harness and fabric-agents:assessing-agents).
- **Routing follows the pin** (B-346, #354): the two phrases route to agent-stack without a `PENDING` excuse, and the
  bare «аудит агента» no longer does.
- **The family description total rises from 11446 to 11469 characters** with the swap; the rise is recorded in
  `docs/DOCMAP.md` and B-374 wins it back at the member's next release.

## v1.92.0 (2026-11-22): task-pipeline 1.111.0 pinned (the spec's author, the spec loop, the task prompt check); flags each command reads; the nightly job's node and daemon

- **Each command accepts only the flags it reads** (B-331, #339 and #340): an unknown or foreign flag is refused with
  `unknown flag for <command>: <flag>`, that command's usage lines and exit 2, before any child process or write.
- **The nightly job prefers a node path that names no version** (B-358, #341); a versioned one is kept and named.
- **`schedule --daemon`** prints the nightly job as a LaunchDaemon for an account with no graphical login (B-334,
  #343); it writes nothing and runs no sudo.
- **`visibility` counts the plugins the account syncs from claude.ai** (B-365, #344 and #346): their model-invocable
  skills enter the listing estimate and the preview names them as the account's to disable.

- **task-pipeline 1.111.0 pinned** (submodule `2882775`, npm `task-pipeline-skill@1.111.0`), which carries 1.110.0:
  - **1.110.0, who writes the spec** (task-pipeline PR #181, the owner's order of 2026-11-22, board request
    94a61249): stages 2 to 4 are written by the session's own model, a paid call to another model to write the
    spec only on the operator's recorded request; `spec_protocol.py loop` prints the five steps of the spec loop
    with who does each.
  - **1.111.0, the task prompt check** (task-pipeline PR #182, the owner's order of 2026-11-22, board request
    bd16f215): `scripts/task_prompt.py` reads a task for an executor (end result, finish criterion, a closing pass
    for what was missed, no stop for approval); the plugin hook `task-prompt-nudge.sh` runs it before every
    subagent dispatch, in every project, as a note that never blocks. Measured on 2,410 tasks of three days.

## v1.91.1 (2026-11-21): task-pipeline 1.109.0 pinned (the spec protocol's family rule, measured)

- **task-pipeline 1.109.0 pinned** (submodule `bd3f50f`, npm `task-pipeline-skill@1.109.0`, task-pipeline
  PR #178): `research validate` records a validator of the author's own model family with a warning and
  `research check` never counts it toward the tier minimum. Two measurements with their decision rules
  committed before each run (B-175, B-176) found the author's family caught the most planted errors and
  judged its own family's text the hardest; one other family preferred its own text, so diversity stays.

## v1.91.0 (2026-11-21): task-pipeline 1.108.0 pinned (the documentation graph, the spec protocol, the validator call); docs and data rooms are graphs from day one

- **task-pipeline 1.108.0 pinned** (submodule `b707dde`, npm `task-pipeline-skill@1.108.0`), which carries 1.106.0
  and 1.107.0:
  - **1.106.0, the documentation graph** (task-pipeline PR #174): `docgraph.py`, a starter pack installed with one
    command (`npx task-pipeline-skill doc-graph init`), cited search, basic self-healing and cleanup, and the hidden
    refactoring that converts documentation no agent can use yet; SD-TPL-01 of the 2026-11-21 system plan.
  - **1.107.0, the spec protocol** (task-pipeline PR #176): the spec sized by complexity, a classed question ledger
    in which only strategy and a researched unknown reach the owner, research by scouts and validators of another
    model family, spec then board then build (the owner's order of 2026-11-21, OT-07 of amendment A-2).
  - **1.108.0, the validator call** (task-pipeline PR #177): `spec_protocol.py research validate` sends the blind
    dossier to a model of another family over any OpenAI-compatible route, the key read from a named variable, and
    records nothing when the call fails.
- **The wait rule `wait-v4`** carries the five operator rules relayed on the board (B-338, #329); `wait-v3`
  upgrades in place. No separate 1.90.7: this release ships it.
- **The family rule.** The evidence-docs router says docs and data rooms are graphs from day one and that a task
  converts the documentation it meets; it stays under the routing block's 15 500-character budget.

## v1.90.6 (2026-11-19): agent-stack 0.33.3 pinned, the site names the two-door rule, the run's retro

- **agent-stack 0.33.3 pinned** (submodule `01e180c`, npm `@ssheleg/agent-stack@0.33.3`, agent-stack PR #80, release
  run 44464120993): the member's own gate refuses a tree whose verification ledger does not name the version it ships
  (the class that cost 0.33.1), and `mcp-two-doors.md` records what the Fabric contract accepts from
  `v0.1.0+2026-11-19` (DEC-0182: a capability missing from a compact `tools/list` is read from the `search`
  catalogue).
- **The site and README name the rule.** agent-stack's description in `skills.json` and README now says every MCP
  server we build lists two tools, `search` and `execute`; the pages workflow rebuilds skills.sshlg.me from it.
- **`npm test` names a checkout without its members.** A fresh worktree without `git submodule update --init` failed
  seven suites on 2026-11-18 and read like a broken change; `test/run.js` now prints a `NOTE:` naming the missing
  members on its first and last line (`test/members_present.js`, four cases).
- **Retro.** The run's divergences (two releases spent, a canon that contradicted the agents base, the runner note
  above) are in `docs/evidence/retro/2026-Q4.md`, section "2026-11-19 · MCP two doors"; one stamp rotated.

## v1.90.5 (2026-11-18): an uncertain Claude pin transaction no longer wedges `update`

- **B-361.** A native Claude command cut off by a signal or timeout left its journal `uncertain`, and every later
  `update` refused it with no recovery command (studio-agent's board finding 3eee0210, the Mac Studio's headless
  `nicegram` space). Such a journal now goes through B-326's check: when the settings keys it owns equal its copy
  taken before it ran, the next run marks it restored and re-pins every member with payload readback; otherwise the
  refusal names the recovery command. A held lock or a `running` journal still refuses. Rollback:
  `npm dist-tag add sshlg-skills@1.90.4 latest`.

## v1.90.4 (2026-11-18): agent-stack 0.33.2 pinned, old MCP tool names stay callable

- **agent-stack 0.33.2 pinned** (submodule `2bfb472`, npm `@ssheleg/agent-stack@0.33.2`, agent-stack PR #79, release
  run 44382448756). `mcp-two-doors.md` follows the agents database's decision on its R28 (board thread 1c1524e4): an
  old tool name leaves `tools/list` as `retired` with its date and stays callable as a deprecated alias, instead of
  being removed after one release. A new trap: `execute` forwarding its own `Mcp-Name` header is refused 400 by an MCP
  `2026-07-28` transport check (seo-content-agent TRAP-587). Release impact: as v1.90.3
  ([`docs/evidence/specs/2026-11-18-v1903-release-impact.md`](docs/evidence/specs/2026-11-18-v1903-release-impact.md));
  rollback `npm dist-tag add sshlg-skills@1.90.3 latest`.

## v1.90.3 (2026-11-18): agent-stack 0.33.1 pinned, every MCP server we build has two doors

- **agent-stack 0.33.1 pinned** (submodule `26b1f72`, npm `@ssheleg/agent-stack@0.33.1`). 0.33.0 is agent-stack PR #77
  (release run 44356954501); 0.33.1 (PR #78) records the shipped version in its ledger, which this validator's
  member-ledger ratchet requires. The operator's rule of 2026-11-18: an MCP server we build or run lists only `search` and
  `execute`. agent-interop gains `references/mcp-two-doors.md` (the operation catalogue, the one gated path, at most
  three measured exceptions, one release of aliases for old tool names, the snapshot, conformance tests) and "Rule
  one"; agent-harness `tools.md`, `mcp.md` and `agent-surface.md` point at it. The Fabric board was told: requests to
  fabric-agents-database (templates, R33, etalons, organization copies), fabric-agent-adapter (the service kit) and
  fabric-agent-contract (fold `fabric.job.get` and `fabric.job.cancel` into `execute`), and announcements to every
  project with an MCP server. Release impact:
  [`docs/evidence/specs/2026-11-18-v1903-release-impact.md`](docs/evidence/specs/2026-11-18-v1903-release-impact.md).
- **The nightly job's launchd plist is well-formed XML (B-360).** Its comment no longer holds `--`; board finding
  fd6cf23d from company-assessment-agent. The next `update` rewrites an installed plist.

## v1.90.2 (2026-11-18): sheleg-design 1.67.1 pinned, the `phosphor` pack

- **sheleg-design 1.67.1 pinned** (submodule `91e9b75`, npm `sheleg-design-skill@1.67.1`). 1.67.0 adds the fortieth
  style pack, `phosphor` (a green-black terminal field, one phosphor green, digital rain behind glass windows, comic
  story panels), measured off `assessment.passioncode.ai` (sheleg-design PR #65, release run 44280802407). 1.67.0
  shipped with its verification ledger still headed by 1.66.6, which this validator's member-ledger ratchet (0)
  refuses, so 1.67.1 (sheleg-design PR #66) records the shipped version and changes nothing else. Release impact:
  [`docs/evidence/specs/2026-11-18-v1902-release-impact.md`](docs/evidence/specs/2026-11-18-v1902-release-impact.md).

## v1.90.1 (2026-11-18): update runs from a copy the npx cache cannot take away

- **`install` and `update` no longer die when npm prunes the npx cache mid-run (B-359).** The 1.90.0 update on the
  operator machine failed after its skills CLI steps with `Cannot find module '../lib/quarantine.js'`: the
  `~/.npm/_npx/<hash>` folder it ran from had been removed under it (the disk was at 0.2 GB free). A run started from
  the npx cache now copies the package's shipped files to `~/.sshlg-skills/launcher/<version>-<digest>` once (reused,
  the two newest kept) and runs from there; a checkout or a global install runs where it is, and `--dry-run` never
  copies (`lib/selfcopy.js`, `test/selfcopy_test.js`).

## v1.90.0 (2026-11-17): the launcher cut into command modules; no write can lose the operator's data

The 2026-11-17 refactor waves ([plan](docs/evidence/plans/2026-11-17-hub-refactor.md)). Every command answers as
on 1.89.4 except where a fix below says otherwise.

- **The launcher is a dispatcher (B-357).** `bin/sshlg-skills.js` keeps the usage, the flag parser and `main()`
  (5211 lines to 315); each command's body lives in the `lib/cli-<area>.js` module of its area (15 modules: core,
  install, codex, rewire, schedule, info, hosts, routers, rules, config, visibility, domains, enroll, hooks,
  uninstall), moved verbatim by a parser-driven cut. Command modules reach each other through `core.lazy`, so none
  requires another at load. The proof is a new suite, `test/cli_surface_golden_test.js` (B-354): 61 cases of the
  launcher's output (the usage, each command's help, the version, an unknown command, and the read-only and
  dry-run answers of every command deterministic in an empty HOME), byte for byte, written before the cut and
  unchanged after it. The checks that read the launcher's text read `bin/` and `lib/cli-*.js` together.
- **The shadow prune quarantines under the root it deletes from (B-355).** With `CLAUDE_CONFIG_DIR` set (every
  Switchboard session sets it) the prune deleted under that profile while its quarantine read and wrote under
  `~/.claude`, so with both copies present the uncaptured one was removed. `lib/quarantine.js` `prune()` now
  captures under the root it is given, keeps a file's bytes (a binary file is no longer corrupted by a text read),
  verifies a directory by a tree digest, writes the manifest before any delete and deletes nothing when it cannot;
  a store whose run died before its manifest is archived rather than overwritten.
- **A damaged own-state file is kept before it is replaced (B-356).** `writeJson` merged into `{}` for a
  `config.json` or `state.json` it could not parse and renamed over it; it now copies a damaged file to
  `<file>.damaged-<ms>` first and refuses one it cannot read.
- **A foreign write to Claude's `settings.json` no longer wedges `update` (B-326).** The native transaction
  compares and writes only the keys it owns and splices them onto the current file, so another session changing
  `cleanupPeriodDays` mid-run no longer fails the run and every later one. A failed journal whose owned keys equal
  its pre-run copy is recovered by the next run, which records it; otherwise the refusal names the recovery.
- **The nightly job's edges (B-324).** `config set update.mode`, `config set update.auto` and
  `schedule --apply/--revert` take `update.lock` and exit 75 while an update runs; a job still loaded after its
  plist was deleted by hand is booted out; the job never boots itself out mid-run; the first Windows install is
  announced. What only a real host can show is B-358.
- **Router text for a domain member enabled only in a project (B-345).** Since 1.89.0 the Claude block carries a
  member's router only when its plugin is on at user scope, so telegram-dev, xr-dev and web3d-dev, which `domains`
  turns off there and on per project, had no router text in exactly the projects that load them. `domains` now
  writes it into `.claude/rules/sshlg-domains.md` in such a project (Claude Code 2.1.299 reads `.claude/rules/*.md`,
  measured), ignored through the clone's own `info/exclude`, your reworded router first; a file you wrote or edited
  is left alone, and `--disable`/`--revert` remove the one it wrote. `enroll` names the file where a domain route
  is listed.
- **Board:** B-323, B-325 and B-333 closed with readbacks (B-333 carried from PR #314); B-341 closed (this
  project's insight/1 folder); agent-stack told that the hub side of B-346 is live.

## v1.89.4 (2026-11-17): a home-directory project scope no longer blocks an update

- **`update` moves a member Claude also recorded in a project scope for the home directory (B-353).** On
  2026-11-17 at 00:48 UTC Claude Code wrote a `project` scope with `projectPath` the home directory for every
  installed plugin on the operator machine; that project's `.claude` is the profile itself, so the record writes
  the user scope's own `settings.json`. `lib/claude-pinned.js` admitted only user and local scopes, so the first
  member with a new version (task-pipeline 1.105.1) stayed at 1.104.1 and `update` ended PARTIAL. Such a record is
  now a target updated from that directory (`claude plugin update … --scope project`) and read back like the
  others; a project scope anywhere else still blocks its member (`test/claude_pinned_test.js`, two cases).
  Measured on the operator machine: both scopes of task-pipeline read 1.105.1 at `fa3d55e` after the run, and
  the installed `SKILL.md`, references and agents equal the tag byte for byte.

## v1.89.3 (2026-11-17): task-pipeline 1.105.1 pinned; hub tests isolated from the operator's files

- **task-pipeline 1.105.1 pinned** (submodule `fa3d55e`, npm `task-pipeline-skill@1.105.1`, release runs
  44021491647 for 1.105.0 and 44035689058 for 1.105.1). Its prompts follow Anthropic's current prompting
  practices: each run says when it is done, the stops it wants and the ones it does not, one list of outward acts
  that need a go, no history in instructions, pasted and fetched text read as data, a prompt lint with a ratchet in
  its gate. 1.105.1 restores two descriptions 1.105.0 lengthened, so the family's description total stays at the
  recorded ceiling (11446). Release impact:
  [`docs/evidence/specs/2026-11-17-v1893-release-impact.md`](docs/evidence/specs/2026-11-17-v1893-release-impact.md).

- **`update` no longer stops on its own marketplace declaration written under another profile hash (B-352).**
  A machine whose `~/.claude/settings.json` named the family's marketplaces under
  `~/.sshlg-skills/claude-pinned/bbb53774f9cebe01/` while this release hashes the same profile to another
  directory failed with `super-ux: conflicting marketplace declaration` (reported by the Appvillis team through
  ania-agent-appvillis, 2026-11-17). `lib/claude-pinned.js` `ownedSource` now takes any
  `claude-pinned/<16 hex>/<marketplace>` under the family's own root as ours; the transaction then points
  `extraKnownMarketplaces` and `known_marketplaces.json` (`claude plugin marketplace add`) at the current
  directory. Another marketplace name, a non-hex segment, a nested path or a root elsewhere still conflicts
  (`test/claude_pinned_test.js`, two cases).
- **Hub tests can no longer write into an operator's instruction file (B-350).** On 2026-11-14 three routers in the
  operator's real `~/.claude/CLAUDE.md` read fixture text ("Пакетный текст роутера task-pipeline.", "ux body",
  "copy body"). `test/apply_test.js` and `test/install_routers_test.js` called `apply({ home: tmp })` without
  `env`; `lib/apply.js` puts `CLAUDE_CONFIG_DIR` ahead of `home`; the suites ran from a Switchboard isolated session
  whose `CLAUDE.md` is a symlink to the real file, so the write went through the link, and the next `routers
  --update` recorded the fixture as authored wording (B-202). Now:
  - `test/tmproot.js` `HOST_ENV` names every variable that relocates a root the hub may write (15: the agent config
    homes, `XDG_CONFIG_HOME`, `XDG_DATA_HOME`, `XDG_STATE_HOME` (the skills CLI lock `uninstall` writes),
    `FLATPAK_XDG_CONFIG_HOME`, `CLAUDE_PROJECT_DIR`,
    `SSHLG_PROJECTS_ROOT`, `FABRIC_SERVICES_DIR` and the rest). The runner drops them for every suite, and every
    suite drops them from its own process at load (`isolate()` in each `test/*_test.js`, `test/hostenv.py` in each
    Python suite, which reads the list from `tmproot.js`), so `node test/<suite>.js` run directly is isolated too.
    The two suites that leaked also pass `env: {}` to every `apply()`.
  - Guard `test/host_env_leak_test.js` points every `HOST_ENV` variable at a Switchboard-shaped home (instruction
    files, `skills/` and `plugins/` symlinked into a sentinel tree), discovers the suites that spawn the CLI or a
    hook or call `apply()` (82 here: 65 Node, 17 Python), and runs each directly under its own trap, killing one
    (with its process group) that runs past 600 s and removing each trap as soon as it is judged; on Ctrl-C,
    a signal or its own failure it kills every running suite's group before removing its tree. `APPDATA` and `LOCALAPPDATA` stay out: the hub
    only reads them. It also checks that every suite
    isolates before its first import, that the Python helper reads the same list, and that every `*_HOME`, `*_DIR` or `*_ROOT` variable
    `lib/`, `bin/` and `hooks/` read is in `HOST_ENV`. Measured with `isolate()` and the runner's filter disabled:
    23 of 89 checks fail, and ten suites changed a trapped tree (four of them exiting 0). The first version of the
    guard (6 checks, two named suites) failed 5 of 6 with `tmproot.js`, `apply_test.js` and
    `install_routers_test.js` reverted; the earlier note here said 4 of 6, measured with `HOST_ENV` kept exported.
  - The operator's machine was recovered on 2026-11-16 with `npx sshlg-skills routers --update --adopt
    task-pipeline`, then `super-ux`, then `copywriting` (each fixture parked under `adopted:<name>`).
- **The task-pipeline router, the session note, the per-prompt route line and the map preamble are reworded (B-351,
  2026-11-16 prompting review).** The router says why a change goes through the pipeline (its plan, gates and
  evidence survive a lost session), drops the list that restated "substantial", and names one scope; every phrase
  `test/router_texts_test.js` checks is kept. The session note and the per-prompt route line both say "a
  substantial repository change", as the router's boundary does. The map's fully bold first line is a plain
  sentence ("Other skills' own start-up instructions do not replace these routes"). The old lines stay known to the
  hand-edit guard (`PREVIOUS_LINES['task-pipeline']`, now also the lines 1.54.6 to 1.62.2 rendered, and `MAP_1_89`
  in `lib/routers.js`), so a machine without a rendered record upgrades instead of freezing the section as an
  operator edit; three `routers --update` runs over a 1.89.2 block in a scratch HOME end on one hash. The protocol
  region is unchanged.

## v1.89.2 (2026-11-12): five family members published and pinned

- The five members tagged on 2026-11-11 reached npm once each got an npm trusted publisher (B-348): make-skill
  0.33.6 (one-command family updates, trusted publishing only), sheleg-design 1.66.6 (the short path first),
  sheleg-dev 0.16.4 (Stripe API `2026-10-28.endive`), seo-aeo-audit 0.32.5 (a standing indexing route is the
  approval), telegram-dev 0.5.5 (Bot API 10.4, Telethon 1.45.0). Pinned here with `scripts/sync-member-pins.js
  --write` and `scripts/sync-claude-pins.js --write` (11 pins match); `docs/evidence/acceptance/ctx-04.06.json`
  re-emitted.

## v1.89.1 (2026-11-11): a deleted project folder no longer blocks a member silently

- A Claude local install record under a folder that no longer exists blocked its member at every `update` with no
  remedy: on the operator's machine telegram-dev was held back since a bot folder was deleted, and figma kept two
  records under removed worktrees. `npx sshlg-skills hosts` now names such records with the same one-line backup and
  drop as B-243, and the block line names `hosts` as the remedy (B-349, `test/localrecords_test.js`,
  `test/claude_pinned_test.js`; the new checks fail on 1.89.0). On the operator's machine the three records were
  dropped (backup `installed_plugins.json.bak-orphans-2026-11-11`) and `update` verified all eleven members in Claude.

## v1.89.0 (2026-11-11): `visibility --measure`, an exact listing estimate, `schedule --json`

- **One entry per name (B-337).** Claude Code lists a plugin command and a plugin skill of one name once, with the
  command's description; the estimate counted five such pairs twice (1,606 characters on the operator's machine).
  Checked against the `skill_listing` attachment of a `claude -p` session from an empty folder: the estimate's 84
  entries are exactly Claude Code's 105 minus its 21 bundled and built-in plugin entries, which are not on disk.
- **`visibility --measure`** takes Claude Code's own count now: one `claude -p ok --no-session-persistence` call from
  a new empty folder, the two listing lines of its debug log, the folder removed, no transcript kept. It prints the
  entries and characters the estimate does not see (21 and 10,850 here). Without it the preview names the flag
  instead of a hand recipe. The preview also prints the entry count (`test/visibility_listing_test.js`).
- **`schedule --json` (B-340):** the nightly job's status in a stable form, `schedule-status/1` (`schema`,
  `updateMode`, `platform`, `job`, `registered`, `plan`), for fabric-dashboards and any other reader; fields are only
  added within the schema (`test/cli_config_test.js`).
- B-339 closed: agent-stack 0.32.1 (pinned in 1.88.0) already reads the host's model map. B-342 closed: the six
  board announcements for every agent answered with this hub's state.

## v1.88.1 (2026-11-11): a marketplace refresh no longer aborts an update

- `update` refused every run at xr-dev with *foreign Claude registry entries changed*, because Claude Code itself
  moves a marketplace's `lastUpdated` while it installs any plugin (`claude-plugins-official`, 07:15:52Z to
  07:16:16Z, during 1.88.0's update on the operator's machine). The foreign check now ignores a marketplace's refresh
  time; a changed source or install location still refuses (`test/claude_pin_transaction_test.js`, the new case
  fails on 1.88.0 with the machine's exact error).

## v1.88.0 (2026-11-11): family audit, legacy and friction removed

- **The audit.** The operator's order (2026-11-11): «пройди по всем и найди проблемы и где можем оптимизировать и
  убрать старые легаси неточности и что мешает работе, по всем скилам в семье». Seven read-only audits over the
  eleven members and the hub (file:line for every finding), then one fix PR and release per member.
- **Pins (on npm):** agent-sync 1.23.6 (a lease on a file its board cites no longer refuses to guess; the scaffold
  names commands that exist; delegated hosts decide and record; the commands table moved out of the body),
  task-pipeline 1.104.1 (preflight is a notice, not a stop; the short-path check runs first; stage 10 closes with a
  statement; stage 0 is a gap check; the host's finish line and standing PR grant win; dead `ssheleg/sheleg-design`
  marketplace command fixed; em dashes out of printed text), super-ux 0.67.1 (a delegated mode replaces non-gate
  questions; fix plans go to task-pipeline; Lazyweb and the superpowers branch gone; scenario contract read by section;
  copy-check tool used when present; four command twins no longer hide their skills' descriptions), agent-stack
  0.32.1 (the host's model map and per-agent budget read before choosing a model, closing board request `f7155442`;
  interop specs re-read 2026-11-11, agentgateway 1.7), xr-dev 0.4.7 (the decommissioned gateway route removed; Quest
  manifest facts re-checked), web3d-dev 0.2.8 (three r187, every code block and source citation re-checked; asset
  profiles registered by the agent).
- **Released, waiting on npm trusted publishing (B-348):** make-skill 0.33.6, sheleg-design 1.66.6, sheleg-dev
  0.16.4, seo-aeo-audit 0.32.5, telegram-dev 0.5.5 are merged and tagged; their publish jobs stop at `ENEEDAUTH`
  because those packages have no trusted publisher yet. Their pins move when npm serves them.
- **Hub fixes (PR #308, `2561c17f`):** the secret guard matches whole name parts (`echo $PATH` works), closes a
  nested-substitution fail-open, and gains a value-free `settings get <key>` door; routers only for members whose
  Claude plugin is enabled (13,112 bytes from 16,189 on this machine); a typo or rename no longer names the pipeline;
  `pack design` retires Lazyweb; HANDOFF archived (44 KB to 4 KB); agent-sync guards only the three registries.
- `docs/evidence/acceptance/ctx-04.06.json` regenerated for the new set.

## v1.87.0 (2026-11-09): AI-native products across the family

- **The design.** The operator's order (2026-11-09): products are used by agents as people use
  them, every function is reachable by agents, and people get interfaces only where a person is
  needed. [Brief](docs/evidence/briefs/2026-11-09-ai-native.md),
  [design v2](docs/evidence/specs/2026-11-09-ai-native-pipeline.md) (the canon AN-1 to AN-10 with
  one owner per rule, super-ux contract v5, the pipeline's order inside stages 2-4, thirty tasks
  walked through it, 35 bottlenecks, an adversarial review's 4 blockers and 12 major findings
  dispositioned), [plan](docs/evidence/plans/2026-11-09-ai-native.md). Board rows B-329 to B-333.
- **Routing words for a product's agent surface.** `agent-stack/agent-interop` now routes on
  "agent surface", «агентная поверхность», "AI-native" and «API для агентов», the four words
  agent-stack 0.32.0 advertises (ssheleg/agent-stack#73); each is a `PENDING` excuse until the pin
  moves. A refactor prompt and «запусти агента в нашем продукте» still do not route there
  (measured with `triggers.match`). The routing block's text is unchanged; its rewording is B-330,
  after the pilot (B-329).
- **Pins.** agent-stack 0.32.0 (a product's agent surface, operability evals; ssheleg/agent-stack#73),
  super-ux 0.67.0 (contract v5, opt-in: actors, capabilities, channels, why a person is needed;
  U087 to U095; ssheleg/super-ux#65), task-pipeline 1.104.0 (the actor branch, capabilities and the
  contract before screens, the `agent` certification reading, agent-tester;
  ssheleg/task-pipeline#165). The four `PENDING` routing words are now advertised by the pin and the
  excuses are gone. `claude-plugin-pins.json` regenerated (`node scripts/sync-claude-pins.js --write`).
- **The routing block, reworded (B-330).** super-ux: "ALL product work goes through its chain,
  capabilities and scenarios first … any user, agent and path"; cells "what the product must do" and
  "a user or agent uses it". agent-stack: "an agent SYSTEM or a product's agent surface goes through
  it"; cell "the thing being built is an agent, or what agents call". The routing-text total falls
  11,750 to 11,745. Earlier lines and table rows stay recognisable (`PREVIOUS_LINES`; `PREVIOUS_CELLS`
  now takes a list of rows), so a host's packaged block is reworded, not read as the operator's edit.
  A paired evaluation (four fresh judges, 21 probes) moved +1 in both pairs, all on the AI-native
  probes, with no regression ([pilot report](docs/runs/2026-11-09-ai-native-pilot.md)).
- **The first executed AI-native run, on the launcher itself (B-329, pilot 1).** `docs/ux` moves to
  contract v5: `foundation.md` (personas, actors), `capabilities.md` (CAP-01 to CAP-04) and three
  agent-channel scenarios; the v5 rules were planted and fired on the real tree.
- **Fix: `context --json` threw a TypeError** on a machine with a host read through its fallback
  (`file: null` reached `path.resolve`). Found by the pilot; `test/context_test.js`.
- **Fix: `backup` exited 1 when there was nothing to archive** (passioncode board request
  `c33f4d8b`, B-335). Nothing to archive is a state and exits 0; `wipe` with nothing exits 0; a tar or
  readback failure still exits 1. `test/skillstore_test.js`.
- **`list --json` and `toolkit --find … --json` print data** (B-331, found by the pilot): both
  accepted `--json`, ignored it and printed prose with exit 0. `list --json` is `sshlg-list/1` (the
  versions this package pins, not a reading of a host); `toolkit --find --json` is
  `sshlg-toolkit-find/1` (each row's id, SKILL.md path, score and hits). `test/toolkit_test.js`.
- Board: B-334 (`schedule` in an account with no graphical login), B-335 closed, B-330 closed.

## v1.86.1 (2026-11-07): task-pipeline 1.103.1, the intake split

- **Pin task-pipeline 1.103.1** (from 1.102.4). Stage 0 gains phase 1a (`references/intake-split.md`).
  A prompt that carries several asks is listed as `ASK-n` and triaged one by one. Past the threshold
  the asks are cut into modules, researched by at most six read-only researchers in parallel, merged
  into one plan, read once more by a fresh reader, and ranked. The top item runs; every other item is
  filed on the project's own board before stage 1. A single ask runs exactly as before.
  `scripts/backlog_sources.py --discover` finds that board first (a manifest, a board the instruction
  files name, an agent-sync register, a known path or a stated tracker), and seeds
  `<artifacts>/backlog.md` only when there is none, never over a path already taken. task-pipeline's
  `v1.103.0` tag is dead (its release round stopped before publishing); 1.103.1 carries the payload.
  `claude-plugin-pins.json` regenerated (`node scripts/sync-claude-pins.js --write`: 11 pins match).

## v1.86.0 (2026-11-06): the set installs itself nightly, not only when a session goes idle

- **A nightly update job, on by default** (B-323, Fabric board request `36d586e2`, item 5).
  Until now the only unattended path was the idle hook, so a machine whose agents run headless,
  or whose Claude Code sessions never sit idle, stayed on its set until somebody typed `update`.
  `install` and `update` now register a job (`lib/updatesched.js`): a LaunchAgent
  `~/Library/LaunchAgents/me.sshlg.skills.update.plist` on macOS, a user timer
  `~/.config/systemd/user/sshlg-skills-update.{service,timer}` with `Persistent=true` on Linux,
  a daily `schtasks` task on Windows, at 04:MM local with the minute fixed per account. It runs
  `node ~/.sshlg-skills/scheduler/lib/updaterun.js --scheduled` (absolute node path; a copy of
  `lib/` that `update` refreshes the way it refreshes the hook runtime), which asks the registry
  and runs `update` only when a newer set is out and no unattended run started in the last 20 hours;
  `update.lock` keeps it apart from the idle run and the operator's. The job files carry an
  ownership line and go through `apply.protectedWrite`; a same-named file without that line is
  reported and left alone. The OS scheduler is touched only when `HOME` is the account's own
  home, so tests and sandboxes get files and no job; with no user scheduler reachable (a
  container, WSL without systemd, no GUI login) the step says so and `update` keeps its exit
  code. The job runs the `node` on PATH that resolves to the running one (Homebrew's
  `/opt/homebrew/bin/node`, not the versioned Cellar keg `brew cleanup` deletes), its PATH
  includes `~/.local/bin`, and an `update` the job itself started writes a changed definition
  without booting the job out from under itself. The plist does not ask for `ProcessType
  Background`: under that throttling `npm view` took 38 s and answered nothing. On Windows the
  runner starts `npm` and `npx` through a shell, which `.cmd` files need. A definition the job
  wrote for itself is registered by the next interactive run (`schedule.json` records what the
  OS was given). `config` now lists `update.mode` where it listed `update.auto`; the closing
  notice of `install` and `update` names the mode. An `update` whose hook runtime refresh failed
  leaves the job as it is.
- **`update.mode auto | notify | off`** replaces `update.auto on|off` as the switch, which still
  works (`off` reads as `notify`; the last key set wins; `notify` and `off` also write
  `update.auto: off`, so a 1.85 hook runtime does not run the idle update the operator turned off). `notify` removes the job and keeps the
  session-start line that a set is out; `off` also stops that line and the registry probe.
  `config set update.mode`, and `config set update.auto` too, apply the job at once (a job
  section in the output, exit 1 on the same refusals as `update`). `npx sshlg-skills schedule` shows the job,
  `--apply` brings it level with `update.mode` (written on auto), `--revert` removes it and sets `notify` so the next `update` does not put it
  back. `uninstall` removes it.
- **A Codex that holds its plugins is no longer reported as FAILED.** `update` exits 1 while
  Codex defers its native plugins (generation safety), and the unattended runner recorded every
  such run as a failure: on this machine `state.json` held `ok: false` from 2026-10-22. `update`
  now writes how it ended to the file the runner names (`SSHLG_SKILLS_OUTCOME`); when Codex was
  the only thing held back, the record is `ok: true, deferred: true` and the next session says
  the set updated and Codex is waiting. The `update` exit code itself is unchanged.
- Tests: `test/updatesched_test.js` (new, 31 cases: plans per platform, `plutil -lint` on the
  plist, three applies leaving the same bytes and one registration, removal with copies, a
  foreign file kept, the node path, the HOME gate, the job guarding itself, an unreachable
  scheduler, the copy before unregistering, the job never registering itself on any platform,
  an older ownership line, the legacy `update.auto` key, an unwritable job directory named and
  not fatal, the outcome rule, the runner end to end with stub
  `npm` and `npx`); `test/updatecheck_test.js` 27 cases (the modes, the deferred line);
  `test/cli_config_test.js` runs a real partial `update` in a fixture HOME with logging shims
  for `launchctl`, `systemctl` and `schtasks` and asserts none was called, the outcome file
  says not only Codex, and the job runs the PATH node, and switches modes with `config set` in a
  fixture HOME; `test/codex_native_e2e_test.js` asserts a real `update` with Codex held back
  writes `codexDeferredOnly: true`, and `false` when the schedule step fails beside it;
  `test/updatemodel_test.js` the three modes' notices.

## v1.85.0 (2026-11-02): Hermes gets the routing map; members' CI checks their triggers against the hub

1.84.2 was merged but never published (npm publishing waits on B-318); its changes, below,
ship in this release.

- **Hermes gets the routing map** (B-284). Hermes has no global instruction file (`SOUL.md`
  is its persona), so the compact block goes into the hub's own plugin,
  `~/.hermes/plugins/sshlg-routing/` (`lib/hermes-plugin.js`): `routing.md` is written like
  Windsurf's capped file (consent, opt-out line, backup, hand-edit guard), and the plugin
  registers it as two system-prompt sections split before the router table. Hermes Agent
  0.22.2 takes 4,000 characters a section and 8,000 for every plugin together
  (`hermes_cli/plugins_dispatch.py:72-74`); the block is 4,606, so one section could not
  hold it, and the hub's old figure of 8,000 for one section was the total. The hub backs
  up `config.yaml` and runs `hermes plugins enable sshlg-routing`; `hermes plugins validate`
  and `hermes plugins doctor` pass on Hermes 0.22.2. The plugin reads the file at each new
  session, so an opt-out line or `uninstall` silences it without a restart.
- **Members' CI checks their routed triggers against the hub** (B-304). In a member's own
  CI the B-295 check only disclosed "no sshlg-skills umbrella above this checkout"; all
  eleven members now clone the hub and point `SSHLG_HUB_ROOT` at it (merged on each
  member's main, no member release). `test/advertised_check.js` says so.
- **The Hermes row no longer installs Hermes into a home that has none** (B-319). With a
  `hermes` on PATH and no `~/.hermes`, the merged B-284 code created
  `~/.hermes/plugins/sshlg-routing/` and ran `hermes config get`, and Hermes installed itself
  into that empty home (about 600 MB). `npm test` does this once per test home, so a gate run
  on a machine with Hermes left tens of gigabytes in the temp directory (43 GB measured on
  2026-11-02, the disk at 135 MB free). Now the row writes nothing and runs nothing until the
  Hermes home exists, and the CLI gets `HERMES_HOME` set to the home the files went to
  (`test/hermes_plugin_test.js`, 2 new checks, both red on the merged code).
- **The family guard runs on five more hosts** (B-280): Gemini CLI, Kimi Code CLI, Hermes
  Agent, Pi and OpenCode, opt-in through `hooks install --gemini --kimi --hermes --pi
  --opencode`. `lib/hostgate.js` turns each host's call into Claude's, the unchanged
  `hooks/pre-tool-use.js` judges it, and a refusal is spelled the host's way; anything else,
  a crash or a timeout included, passes the call. Each host's failure rule was read from
  its installed source and handled: Gemini blocks on a loud hook failure (stderr dropped,
  exit forced to 0), Pi and OpenCode block on a throw (their plugins catch everything and
  OpenCode's throws only to refuse), Hermes blocks a hook that outlasts 30 s (the guard
  stops at 8 s). Writes go through `apply.protectedWrite`; other tools' hooks in the same
  files are kept; `hooks remove` gives the files back byte for byte; `update` refreshes a
  wired gate and never adds one (`lib/hostgate-install.js`, `test/hostgate_test.js`).
- **Runtime recovery works on Windows** (B-316). `hooks recovery inspect` there threw on
  `process.getuid` and a lock left by a crashed writer could not be retired. A Windows
  writer now holds `.sync.lock` open with share mode 0 until it releases it; Windows
  closes a dead process's handles, so a lock nobody holds reads `DEAD` and `recover`
  retires it and rolls back through the journal (`lib/runtime-recovery.js`,
  `test/runtime_recovery_windows_test.js` on `windows-latest`). POSIX is unchanged.
- **agent-sync 1.23.5 is pinned** (B-311, B-318). Its post-tool-call renew bounds itself at
  10 s with a timer inside `agent_sync.py` instead of the bash watchdog that started a
  `sleep` every 100 ms on a stock macOS. It is the first family package published through
  npm trusted publishing: all ten npm packages now name their repository's `release.yml` as
  trusted publisher, and the publish job (already granted `id-token: write`) authenticates
  through OIDC (agent-sync release run 40868769971, attempt 4). The rejected `NPM_TOKEN`
  secrets are still stored in the ten repositories (B-322).
- **`npm test` removes what its suites leave in the temp directory** (B-321). Many suites
  make fixture homes with `fs.mkdtempSync` and never remove them: on 2026-11-02 they had
  left 1,928 `sshlg-*` trees (about 46 GB) in the operator's TMPDIR. The runner now points
  `TMPDIR`, `TMP` and `TEMP` of every suite at one directory of its own, removes it at exit,
  and removes a directory left by a killed run whose runner is gone (`test/tmproot.js`,
  `test/tmproot_test.js`, 6 checks). A full gate run left no new trees. The trees already
  there are not removed by this change.
- **Board:** B-307 and B-308 filed to their owners on the Fabric board (finding `c6f495c4`).

## v1.84.2 (2026-10-30, not published; ships in 1.85.0): members' hooks start fewer processes; Codex is read in a second

- **Codex is read one family marketplace at a time** (B-317). The unscoped `codex plugin list
  --json` also asks Codex's remote catalog and took 105 s on 2026-10-29 (Codex 0.165.0), past
  the 120 s read limit under load; `--json -m <marketplace>` took 0.3 s. `update` and the deferred
  receipt watcher now read each family marketplace scoped and merge; a whole `update` Codex pass
  over nine installed plugins took 0.98 s on this machine. A Codex without `-m` falls back to the
  unscoped list; any other failed scoped read is `not read`, never an empty list.
- **Windows in CI** (B-314): a `windows` job in `validate.yml` runs the suites behind the
  Windows install report (`posix_perms`, `consent`, `consent_cli`) and the launcher on
  `windows-latest`, nightly and on ready_for_review, outside the release gate.
- **B-315 closed without a change:** the `claude-plugins-official` entry a failed Windows install
  left behind was not written by the hub; it never adds that marketplace, and the Windows failure
  came before the first native Claude command.

- **Members:** task-pipeline 1.102.4 (its Bash hooks start 3 processes per Bash call in a project
  with no run, was 18; B-310). agent-sync 1.23.5 (B-311: renew's 10 s bound lives in the script,
  4 processes per tool call, was 7 to 10) is tagged and released on GitHub but not on npm (B-318),
  so the hub keeps agent-sync 1.23.4 until it is published; the pin gate refuses an unpublished one.
- **Stage 8:** the 1.81.0, 1.82.0, 1.83.0, 1.84.0 and 1.84.1 release cards read held after their
  windows (Outcome sections in `docs/evidence/specs/`).
- **Filed:** B-317 (`codex plugin list` can wait past the 120 s read limit on a remote catalog) and
  B-318 (npm publishing fails for ten family packages; the fix is npm trusted publishing, a sign-in
  on npmjs.com).

## v1.84.1 (2026-10-28): install works on Windows, and a run without a terminal decides nothing

Reported from a Windows install of 1.84.0 (2026-10-28).

- **Windows: the Claude step no longer fails on the backup** (B-312). Node reports `0o666` for
  every file on Windows and has no `process.getuid`, so the POSIX privacy check on the backup
  retention store could never pass and every write behind a backup refused ("backup retention
  storage is not private and owned"). `lib/posix-perms.js` skips those checks on Windows, where
  the profile ACL is the access control, and finds executables by `PATHEXT`; the backup store,
  deferred Codex receipts and the block writer use it.
- **A run without a terminal decides nothing** (B-313). It used to record "no" and write
  `SSHLG:ROUTERS:OPTOUT` markers into Codex and Gemini files, so an agent's install decided for the
  person and the next install never asked. Now nothing is written or recorded and the run names
  the next step; `install --routers yes|no` carries the person's answer and replaces an earlier
  record. A machine that got the markers: run `npx --yes sshlg-skills@latest install --routers
  yes`, and delete the `<!-- SSHLG:ROUTERS:OPTOUT -->` line in each file it reports as
  `opted-out`.
- Release impact card: `docs/evidence/specs/2026-10-28-v1841-release-impact.md`.

## v1.84.0 (2026-10-28): every member's gate asks about its triggers, the address gate covers the hub's own packs

The operator, 2026-10-28: «доделай все сам», «до конца». Fourth pass over the board: B-261,
B-268, B-286, B-302, B-303, B-305, B-306 and B-309 closed; 15 stay open, each with its owner or
gate in `docs/evidence/backlog.md`.

- **Every member's own gate asks the hub about routed triggers** (B-305): xr-dev 0.4.6 and
  web3d-dev 0.2.7 now call `test/advertised_check.js` like the other nine, so a dropped trigger or
  an unrouted new phrase fails in the member before it releases.
- **The address gate covers the hub's own UX and brand pack and every working rule** (B-302,
  B-303); a link resolves from its own document's folder; three dead references fixed.
- **The guards read a here-string** as stdin, and as a script when it feeds a shell (B-306).
- **`hosts` reports the third-party skills Hermes reads through a shared link**, with the copy
  command per source (B-286).
- **The skills CLI lock is read where skills@1.7.2 keeps it**, `$XDG_STATE_HOME` included (B-309).
- **`node scripts/hook-bench.js 20 --census`** counts the processes one Bash call starts across
  every installed hook; the hub is at one per event, held by a test (B-268). Members' hook costs
  are B-310 and B-311.
- B-261 did not reproduce in 64 Linux runs under load and is closed with the command.
- Release impact card: `docs/evidence/specs/2026-10-28-v1840-release-impact.md`.

## v1.83.0 (2026-10-28): the code graph refreshed, guard and routing precision

The operator, 2026-10-28: «доделай все сам», «до конца». Third pass over the board: eight
rows closed (B-200, B-291, B-292, B-293, B-295, B-296, B-297, B-298); 18 stay open, each with
its owner or gate in `docs/evidence/backlog.md`.

- **The static code graph is current again** (B-200): the unchanged builder over 1.82.0
  (`raw/final-336afb5`: 3955 nodes, 6081 edges, provider calls 0), both reconciliation checks
  PASS_BOUNDED against the baseline.
- **The discard guard reads fewer false paths** (B-291): a redirect target (`> out.txt`,
  `2>err`) is no longer a pathspec, and `git clean -e` exclusions count the way git does.
- **The address check covers the seven reader documents** (B-292); five dead addresses in
  `docs/CLAUDE-CONTINUE.md` now resolve.
- **`hosts` shows Pi's undecided trust in its numbers** (B-293).
- **A member's own gate fails on an advertised phrase no route reaches** (B-295), through
  `test/advertised_phrases.js`, shared with the hub's fixture.
- **Routing precision** (B-296, B-297, B-298): "A-Frame" routes to xr-dev and "render a frame"
  does not; "the model is too heavy to deploy on the GPU" no longer names web3d-dev, while "the 3D
  model is too heavy" does; Quest-named store and tooling phrases route, phone words stay silent.
- **Members:** web3d-dev 0.2.6 (0.2.5's qualified phrase, then 4 characters back so the family
  description total keeps falling), xr-dev 0.4.5.
- Release impact card: `docs/evidence/specs/2026-10-28-v1830-release-impact.md`.

## v1.82.0 (2026-10-28): the board's second pass, routing completeness and six member releases

The operator, 2026-10-27/28: «доделай все сам», «до конца». The second pass over the board
closed 17 more rows (two of them filed during it); 21 stay open, each with its owner or gate in `docs/evidence/backlog.md`.

- **Routing reaches what the skills advertise** (B-265, B-266, B-267, B-84 follow-up): the
  completeness fixture reads every family SKILL.md's description and `## Triggers` body; 222
  advertised phrases that reached nothing now route (168 added, 64 allow-listed with reasons),
  and the adjective ending of a trigger now inflects («сделай реферальную программу»).
  `node test/route_coverage.js`: 156 of 158, 0 false positives.
- **Live documents carry no em dash** (B-289, B-290): README, CLAUDE.md, DOCMAP, the working
  rules, seven reader documents and the site builders' own strings, held by
  `test/live_docs_text_test.js` and `test/person_text_test.js`.
- **Hooks**: the discard guard counts ignored files for `git clean -x`, reads `git switch -f`
  and `xargs git` (B-270); Cursor's session and post-tool notes reach the turn and a default
  Cursor Grep of a credential file is refused (B-274, B-275); the runtime refresh follows Codex
  when only Codex runs the hooks (B-277); the guard protects `sshlg-wait.mdc` and names each
  file's kind (B-287, B-288).
- **Hosts**: an acknowledged extra-host folder prints one line until it changes
  (`config set extraRoots.<id> ack`, B-262); Pi project trust is read (B-263); worktree and
  subdirectory Claude local records are reported with their remedy (B-264).
- **Members**: super-ux 0.66.3, sheleg-design 1.66.5, sheleg-dev 0.16.3 (B-267 phrases);
  make-skill 0.33.5, agent-stack 0.31.4 (B-285 description heads within Hermes' 57 characters);
  agent-sync 1.23.4 (the guard fails silent on a wrong-shaped payload, the generated
  `AGENT_SYNC.md` carries no em dash).
- **A Codex whose `--version` times out or crashes is no longer reported as absent** (B-301):
  only a missing binary is "not on PATH" and a skipped step; any other failure is `unread`, not
  green. Found when the gate ran under load and a slow `--version` read as a green skip.
- Release impact card: `docs/evidence/specs/2026-10-28-v1820-release-impact.md`.

## v1.81.0 (2026-10-27): the hub board closed in waves

The operator, 2026-10-27: «до конца сам делай все». Thirty-one open rows were taken in five
waves; 31 closed, one waits on its owner (B-231), and the findings became new rows B-259 to
B-290, nine of them closed in the same release. Plan: `docs/evidence/specs/2026-10-27-board-waves.md`.

- **Your routing block is reworded on the next `update`** (B-226). The router sections, table,
  heading (now `## Work routing: the ssheleg family`), opening comment, Cursor rule and wait rule
  (`wait-v3`) carry no em dash; only punctuation changed. The 1.80.0 wording is known to the
  hand-edit guard, so nothing is mistaken for your edit; a section you edited by hand is kept,
  named by `file:line` and reported as drift. Launcher and hook output carry no em dash either
  (B-278); the report header reads `ssheleg skills: ...`.
- **More hosts get the routing block, only where installed** (B-206): `~/.agents/AGENTS.md` (a
  regular file only), ZCode, Qwen, Kiro steering, and a compact block in Windsurf's 6,000-character
  `global_rules.md`. On the operator machine only `~/.zcode/AGENTS.md` is new. `hosts` and
  `context` name the hosts the hub does not write for, and why.
- **Every write to an operator file is atomic** (B-260): temp file, flush, rename, mode kept, a
  symlink written through; a crash leaves the old file.
- **Hooks.** A git command that would throw away uncommitted work is refused with the paths and
  the remedy; `SSHLG_DISCARD_OK=1` overrides one command (B-240). Cursor gets answers it accepts
  and `hooks install --codex` wires the guard into Codex (B-209). The matcher is anchored, settings
  writes compare before replace and follow `CLAUDE_CONFIG_DIR` (B-218, B-272). Modules load on
  demand, and a Read no longer takes a backup (B-236). The guard covers Codex `hooks.json` and the
  new instruction files (B-273, B-281).
- **Routing.** A status question or a look no longer names delivery (B-241); new trigger phrases
  from task-pipeline, seo-aeo-audit and make-skill route (B-84): coverage 135 of 144, 0 false
  positives.
- **CLI.** Every command answers `--help`; `--version` (B-198). A plain install or update no longer
  creates the home of an absent host (B-218).
- **Hosts and visibility.** Gemini, OpenCode and Kimi visibility holes (B-214); Pi precedence
  (B-221); extra host skill folders refreshed or reported (B-216); old-path install records
  reported with a remedy (B-243); Hermes gets its own skill copy (B-217).
- **State.** A real lost write in the settings store is fixed (B-227); old Claude pin
  transactions and Codex receipts are retired (B-224, about 43 directories on the first run);
  a backup an open managed-blocks operation names is pinned (B-199); `enroll --prune` (B-229);
  runtime modules older than the ownership record retire by history (B-259).
- **Member tags** go out through `node scripts/release-member.js`, which runs the member's suite
  with the tag present before pushing it (B-222).
- **Members:** task-pipeline 1.102.3, agent-sync 1.23.3, make-skill 0.33.4, seo-aeo-audit 0.32.4.
- Release impact card: `docs/evidence/specs/2026-10-27-v1810-release-impact.md`.

## v1.80.0 (2026-10-26): `context` measures the caps hosts actually apply

- **`context` (B-212).** Codex 0.163 reads the global `AGENTS.md` in full; `project_doc_max_bytes`
  caps only the project chain, combined, from the nearest `.git` to cwd, and cuts the file that
  crosses it without a warning. `context` no longer reports the global file against that cap; it
  measures the project files a session started in the current directory loads (Codex's chain and
  every ancestor's `CLAUDE.md`, `.claude/CLAUDE.md`, `CLAUDE.local.md`), exits 1 when the Codex
  chain passes the cap, and notes a Claude memory file above 40,000 characters.
- **`visibility` names Goose (B-205).** Goose 1.44.0 has no per-skill switch (only the whole
  `skills` extension), and the preview now says `cannot hide on goose` instead of skipping it.
- **Board.** B-205, B-212, B-234 and B-235 closed; the last two were machine configuration
  (`warp` plugin disabled with Warp not installed; duplicate `copylot-cloud` removed).
- Release impact card: `docs/evidence/specs/2026-10-26-v1800-release-impact.md`.

## v1.79.1 (2026-10-26): make-skill's description target is 300 characters

- **make-skill 0.33.2 to 0.33.3** (B-257): the canon new members and retrofits read said
  "Target ≤400 chars" after the family moved to 300 in 1.79.0, so a skill written to it would
  raise the family total the description ratchet holds. Every live statement of the target now
  says 300; the soft cap (500, WARN) and spec cap (1024, FAIL) are unchanged.
- The duplicate `copylot-cloud` MCP registration on the operator's machine was removed by the
  operator's decision; the local `copylot` is the cloud's edge and stays (machine configuration,
  nothing in this repository changed for it).
- Release impact card: `docs/evidence/specs/2026-10-26-v1791-release-impact.md`.

## v1.79.0 (2026-10-26): every family description within 300 characters

- **B-255 closed (operator, 2026-10-25):** all 39 family skill descriptions are within a
  300-character budget; the family total falls from 16,102 to 11,470 characters (`description-total`
  in DOCMAP), and no skill is within 60 characters of the 500 cap (reserve ratchet 14 to 0). Every
  phrase a description dropped moved to that skill's `## Triggers` section, which the trigger
  checks read. Guards before and after: `test/route_coverage.js` 125 of 140 prompts reach the
  expected route with the same 15 misses and 0 false routes; `test/triggers_test.js` 70 checks.
  Pins: super-ux 0.66.2, task-pipeline 1.102.2 (v1.102.1 was tagged and not published: its
  release run refused an undeclared stamp), agent-sync 1.23.2, make-skill 0.33.2, sheleg-design
  1.66.4, seo-aeo-audit 0.32.3, sheleg-dev 0.16.2, agent-stack 0.31.3, telegram-dev 0.5.4, xr-dev
  0.4.4, web3d-dev 0.2.4.
- **Family briefs:** the shorter descriptions carry a `RU:` sentence and a refusal clause, and
  `capabilityBrief()` (`lib/brief.js`) left husks of them in seven rendered briefs (`RU:.`,
  `Refusal / «».`, `repo: / «».`). Both now go whole before quotes and Cyrillic are stripped;
  `test/brief_test.js` 9 to 13 checks, and all 39 family briefs render without a husk.
- **B-256 closed (operator, 2026-10-25):** the routing block stays as it is. A candidate that kept
  every rule, boundary, refusal phrase and neighbour saved 530 of 10,493 characters (5.1%), too
  little to change the operator's wording.
- **Codex:** the nine deferred family plugins moved to their pins on 2026-10-25 once no Codex
  process ran (config backed up first).
- Release impact card: `docs/evidence/specs/2026-10-26-v1790-release-impact.md`.

## v1.78.0 (2026-10-24): quiet core skills listed by name only

- **B-254:** `visibility` lists quiet core skills by name only on Claude Code. Measured
  2026-10-24 on Claude Code 2.1.299: `Skill listing over budget: 132 skills, 61725 chars > 30000
  budget`; over budget the host keeps bundled skills whole, gives the rest their description
  most-used first and lists the remainder by name. A personal skill in the core that was not
  used within 14 days and is not named in `~/.claude/CLAUDE.md` now gets
  `skillOverrides: "name-only"` (on this machine 22 skills, the launcher's estimate 46,402 to
  35,853 characters). `--full-days N|off`; ownership of each value is recorded
  (`claudeNameOnly`), `--revert` removes only values still as written, and `update` re-applies
  the tier only after an `--apply` that recorded `fullDays`. The listing estimate now counts
  Claude's `- name: description` form, and the preview prints Claude Code's own last count
  from its debug logs. `test/visibility_test.js` 22 to 29 checks,
  `test/visibility_e2e_test.js` 11 to 15. Release impact card:
  `docs/evidence/specs/2026-10-24-v1780-release-impact.md`.
- **Context audit, the same request:** B-255 (the listing still over budget: family and foreign
  plugin descriptions) and B-256 (the 15,410-character routing block in every host file) are
  open rows with their measurements; oversized project instruction files are tracked in the
  HANDOFF entry.

## v1.77.0 (2026-10-24): every release with users carries its impact card

- **Pins:** task-pipeline 1.102.0, the release impact card (operator, 2026-10-24): a release in a
  project with users owes, before its tag, publish or deploy, a card naming who is affected and
  how, the tracking that shows it going well with a watch window, the alert that fires when it
  does not, and the rollback or hotfix with its decision trigger; stage 8 watches it
  (`scripts/release_impact.py`, 47 cases); its own release carries the first card. Also B-155.
  Member releases of what merged since their last tags (the family member gate and docs):
  super-ux 0.66.1, sheleg-design 1.66.3, sheleg-dev 0.16.1, agent-sync 1.23.1, make-skill 0.33.1,
  web3d-dev 0.2.3, xr-dev 0.4.3.

- **#267 closed:** `update` rolled telegram-dev back because one of its local scopes is a
  subdirectory of a git repository (`sshlg-personal-os/apps/adops-bot`). Measured in a scratch
  HOME on Claude Code 2.1.299: a local-scope update run in a repository's subdirectory moves the
  repository root's record and leaves the subdirectory's unchanged, the B-251 worktree case
  widened. The planner now resolves the address Claude uses (`claudeAddress()`: the repository
  root, a worktree's main tree, or the directory itself outside a repository) and leaves a record
  whose path differs from its address as recorded beside a recorded root, or blocks the member by
  name without one. `test/claude_pinned_test.js` 37 to 40 cases.
- **B-253 closed:** the hygiene guard's `executablePart()` no longer drops text the shell would
  still run: the `$(...)` and backtick substitutions in an unquoted-delimiter heredoc body fed to
  a non-shell stay executable, and a `#` line inside a quote left open from an earlier line is
  not a comment. `lib/guard.js` and `lib/repogate.js`, which reuse it, inherit the fix.

## v1.76.4 (2026-10-24): seo-aeo-audit pinned to 0.32.2

- **seo-aeo-audit 0.32.2** (was 0.32.0), commit `08a57df`: `references/playbooks.md` grows. PB5
  gains the hub-showcase step (every item, in stock first, the rest marked "check availability" as
  a live check); PB11 reads page speed per template from a keyed PageSpeed Insights call; PB12 adds
  a network's hosts to Bing Webmaster through the API and keeps adding apart from verifying. 0.32.1
  carries the same content under a lightweight tag its release refused, so 0.32.2 is the published
  one.

## v1.76.3 (2026-10-24): telegram-dev pinned to 0.5.3

- **Pin:** telegram-dev 0.5.3 (`telegram-bots/references/high-load.md`, a bot under load: the
  poll loop that awaits a whole batch, a queue per chat under one ceiling, payments outside it,
  flood guards measured from arrival rather than from the start of handling, the waiting
  callback answered at once, a bounded shutdown, and what to measure; with
  `fixtures/update_pump.py`, a discrete-event simulation on a virtual clock whose nine
  invariants each go red when their rule is removed). The content shipped in 0.5.1; 0.5.2 and
  0.5.3 add the member's verification ledger section for it (`test/validate.py` refuses a
  ledger older than the shipped version). `v0.5.0` and `v0.5.2` name no release: the first sits
  on a commit before the change, the second was a lightweight tag the release workflow refused,
  and the member's rules keep tags.

## v1.76.2 (2026-10-24): seo-aeo-audit pinned to 0.32.0

- **seo-aeo-audit 0.32.0** (was 0.31.3), commit `51dba19`: `references/playbooks.md`, ten
  procedures run on a live property (an indexing push with a held-out control, IndexNow on every
  verified release, Baidu for Chinese pages, Request indexing, a full showcase over a dynamic
  catalog, problem-intent pages, an unmeasured-claims sweep, localizing for a non-Google engine,
  grammatical case in templates, a network of satellite sites), each with when to use it, the
  steps, how to verify the result, what to measure next and the traps a run hit. `skills.json` and
  `claude-plugin-pins.json` regenerated by `scripts/sync-member-pins.js --write` and
  `scripts/sync-claude-pins.js --write` from the staged gitlink; README table updated; the
  ctx-04.06 acceptance receipt re-emitted because the pins moved under it.

## v1.76.1 (2026-10-23): two issues closed in the members

- **Pins:** agent-stack 0.31.2 (0.31.0 closed issue agent-stack#56: `agent-evals/references/support-quality.md`,
  a product-neutral support quality standard for agents that answer people, routed from
  `agent-evals` and `agent-orchestrator`); seo-aeo-audit 0.31.3 (0.31.1 closed issue seo-aeo-audit#56:
  `url_inspection.py` re-mints its ADC token before 50 minutes and once on HTTP 401, so a long
  run no longer answers 401 after an hour). Both patches carry `test/family_gate.py` with
  `# shared-mechanism: family-gate` and `# diverges: none`, the two lines this repository's
  cross-repository check requires of every copy; the canonical `member-gate/family_gate.py` carries it too, and all
  eleven members' copies were refreshed.

## v1.76.0 (2026-10-23): M3 waves 2 and 3, the operator's decisions and one member gate

- **Pin:** task-pipeline 1.101.1 (B-153: the release gate's python3-failure fallback reads
  command shapes, not words).

- **B-180 closed:** the routing block's star line is opt-in, off by default
  (`npx sshlg-skills config set rules.star on`). An installed block that carries it is the
  pack's own text and is refreshed. Shown in `config list`.
- **B-248 closed:** the public site no longer announces the private asset agent: the Harness
  section, its table row, the llms line, the harness README paragraph and the brand rows are gone;
  SCN-004 retired.
- **B-249 closed:** `scripts/host-compat/mcp_schema_bridge.py`, an opt-in stdio MCP wrapper that
  rewrites boolean JSON Schemas (`true` to `{}`) in `tools/list` output schemas for clients that
  reject them, with its test.
- **B-108, B-109:** `member-gate/family_gate.py`, the canonical member gate (the board parses;
  `release.yml` keeps the tag-ancestry check), copied byte for byte into each member's
  `test/family_gate.py` and run in its gate with `--self-test`; `test/member_gate_copies_test.py`
  compares the pinned copies with the canonical file.

## v1.75.1 (2026-10-23): seo-aeo-audit pinned to 0.31.0

- **seo-aeo-audit 0.31.0** (was 0.30.0), commit `1cbb361`: the property instrument registry, the
  checkup by occasion with an indexing push run as an experiment, UI-only steps and how an agent
  takes one, paid indexers and index checkers with provider sheets and the push ledger.
  `skills.json` and `claude-plugin-pins.json` regenerated by `scripts/sync-member-pins.js --write`
  and `scripts/sync-claude-pins.js --write` from the staged gitlink; README table updated.

## v1.75.0 (2026-10-23): milestone M3 wave 1, two guards that let defects through

- **B-223 closed:** on 2026-10-17 a review agent's backticked `pi update` inside a double-quoted
  argument ran an in-place `npm install -g` that hit ENOSPC and removed the `pi` link. The
  `PreToolUse` hook now refuses a host self-update (`pi update`, `codex update`, `brew upgrade
  <host>`, `npm i -g <host>` and the bare global upgrades) found inside `$(…)` or backticks: at
  top level, in double quotes, nested, in an unquoted heredoc body and in a `bash -c` script. The
  refusal names the remedy (single quotes, escaped backticks, `-F`/`--body-file`, or the update on
  its own line). Single-quoted text, escaped substitutions and quoted-delimiter heredocs run
  nothing and pass; a top-level `pi update` stays the operator's call. `hostSelfUpdate()` in
  `lib/hygiene.js`; `test/hygiene_test.js` three new cases and `test/hooks_e2e_test.js` one, all
  red on 1.74.2.
- **B-250 closed:** the labelled-secret detector no longer drops a long token that happens to
  spell a placeholder word. From 100 characters a word (`dummy`, `fake`, `xxxx`, ...) counts only
  with a boundary on both sides, and an ascending run must reach 10; shorter values keep the old
  rules. 36 of 20,000 random 600-character JWTs were missed before, 0 of 130,000 after.
- **Plan:** `docs/runs/2026-10-23-milestone-m3.md`, gates that cannot lie, with the operator's
  decisions of 2026-10-22 (B-247 closed by decision; B-248, B-180, B-249 scheduled).
- **Board:** B-253, `executablePart()` drops an unquoted heredoc body and in-string `#` lines
  the shell would still run.

## v1.74.2 (2026-10-22): an unread Codex is not a green step

- **B-252 closed:** the 1.74.1 `update` printed "11 of 11 steps, all green" beside "not read:
  codex plugin list failed — spawnSync codex ETIMEDOUT", and Codex stayed at older pins. The
  read took 31.5 s at a load average near 60 against a 30 s limit. A Codex read now has 120 s
  (`SSHLG_CODEX_READ_TIMEOUT_MS` overrides, never below one second), and a Codex that cannot be
  read makes the run PARTIAL instead of green. `test/codex_unread_test.js` (4 cases, red on
  1.74.1).

## v1.74.1 (2026-10-22): a git worktree's local scope no longer fails the Claude update

- **B-251 closed:** the 1.74.0 `update` on the operator machine failed xr-dev (and rolled it
  back) because one of its local scopes was a linked git worktree. Claude Code 2.1.299 runs a
  local-scope `update` from a worktree against its main repository's record and exits 0
  (measured in a scratch HOME: "updated ... for scope local (<repo>)", the worktree's record
  unchanged), so the transaction's readback saw the wrong record move. The planner
  (`lib/claude-pinned.js`) now leaves a worktree's record as recorded beside a recorded main
  repository, disclosed as `left as recorded: <worktree> (alias of <main>)`, and blocks the member
  by name when the main repository has no record. A submodule checkout is unaffected.
  `test/claude_pinned_test.js` 34 to 37 cases.

## v1.74.0 (2026-10-22): the design-review gate, subscription growth, milestones M1 and M2

- **Pins:** task-pipeline 1.101.0 (1.100.0's design-review gate: the `design-tester` agent, a
  ten-portrait test panel walked over Figma or mockups and then the build, the tester's browser,
  the machine-load guard, `run.finish.maxAgents`; 1.101.0's cancel parity on subscription
  surfaces, locals and tourists on the panel, one retro rotation line per archive), super-ux
  0.66.0 (0.64.0's test panel; 0.65.0 and 0.66.0: subscription economics with investor bands,
  cohorts, BP-242 to BP-247, creator programs, LLM referrals as a channel, all from GP
  Bullhound's *Consumer Subscription Software*, cited by page), sheleg-dev 0.16.0 (a pause in
  place of cancellation, `pause_collection` against Stripe's Pause endpoint).
- **B-245 closed:** `update` no longer stops on a Claude lease-marker temp file a dead process
  left behind (`lib/claude-plugin-source.js`); a live writer's file still refuses, by pid.
- **Plans:** `docs/runs/2026-10-22-milestone-m1.md` (a clean family baseline, with its exit
  checks as the limiter) and `docs/runs/2026-10-22-m2-subscription-growth-plan.md`.
- **Board:** B-225 closed (the 10-13 branches compared and superseded); B-249 keeps
  `codex/harness-acceptance-20261017`, the one branch with work main lacks; private project names
  neutralised in open rows. B-250: the labelled-secret detector drops a long token that happens to spell a
  placeholder word (0.18% of random 600-character JWTs). The 2026-10-22 cleanup deleted 166 decided remote branches across the
  family after a ref bundle backup.

## v1.73.2 (2026-10-22): no private project names in shipped skills

- **Pins:** sheleg-dev 0.15.1, xr-dev 0.4.2, sheleg-design 1.66.2, agent-stack 0.30.2 and
  web3d-dev 0.2.2 (the second patch of each records its version in its verification ledger;
  web3d-dev's also trims a description the generic wording had lengthened). Each removes the name of one of the operator's private projects, products or
  repositories from a shipped skill: an example brand, a lock-file anecdote, a design origin
  note, citations into a private repository, and a private asset service, which web3d-dev now
  describes generically while still detecting it by its `foundry_*` tools.
- **This repository:** the label vocabulary in `lib/labelledsecrets.js` no longer lists private
  project names; tests use neutral paths and labels; `README.md` and the cross-repo handoff
  rule no longer point into a private repository; `skills.json` and the README describe the
  asset service generically.
- **Ratchet:** family description total 16,103 to 16,102 characters.
- **Board:** B-247, dated records and git history still carry private names; B-248, the
  site's public Asset Foundry section is a recorded product decision, kept until the operator
  says otherwise.

## v1.73.1 (2026-10-22): task-pipeline 1.99.1, the retro floor reads this repository's format

- **Pin: task-pipeline 1.99.1** (`5974fb4`). `retro_budget.py` now measures a retro whose
  standing instructions are a numbered list and whose run stamps are `- **date: title**` items
  (it read this repository's 103,737-byte floor as `standing 0/10` and `migrate` moved nothing),
  rotates stamps past the cap by date, keeps a long rule and its retire trigger, and moves loose
  Run stamps prose only over budget (task-pipeline B-149).
- **This repository's retro floor migrated** with that script: 103,737 to 6,446 bytes before
  this run's stamp, 6,621 after it; every moved byte is verbatim in
  `docs/evidence/retro/2026-Q4.md` behind a `sha256:` pointer that `retro_budget.py verify`
  proves; no floor line lost, text outside the floor unchanged.
- **Board:** B-244 closed; B-246, each rotation adds one pointer line to the floor.

## v1.73.0 (2026-10-21): task-pipeline 1.99.0, the lesson index fixes

- **Pin: task-pipeline 1.99.0** (`a33e00b`). Release iteration 1, fix cycles 6 to 18 of its
  PR #125: a lesson rebuild never removes or moves an origin on its own (`--prune-carried` is
  the only way out), the project key is the repository, an index written by v1.95.0 is
  re-keyed on positive evidence, and one memory id belongs to one project. Descriptions are
  unchanged.
- **Board:** B-245, an orphaned Claude lease-marker temp file stops `update`.

## v1.72.1 (2026-10-21): a member in user plus local scopes is upgraded (B-242)

- **The Claude immutable repair moves every scope of a member in one transaction**
  (`lib/claude-pinned.js`, `lib/claude-pin-transaction.js`). A member installed in the user
  scope and in local (per-project) scopes was blocked with "supports one user-scope install
  only" on every version bump; on the operator machine telegram-dev, xr-dev and web3d-dev
  stayed at 0.3.0, 0.3.4 and 0.1.4 after 1.71.0 pinned 0.4.0, 0.4.0 and 0.2.0. Each local
  scope now runs `claude plugin update --scope local` inside its own project, and each step
  is read back record by record: the target moved to the pin, every other record unchanged.
  Measured on Claude Code 2.1.299 in a scratch HOME: a cwd that matches no record moves a
  DIFFERENT local scope and still exits 0, so the exit code is not trusted. A failure rolls
  every moved scope back to the prior install by a native update to the prior catalog.
- **A local path recorded under a symlink** whose target is another recorded scope of the
  same plugin (a renamed project) is left as recorded and read back unchanged; Claude
  addresses local scopes by the physical path, so it never matches that record. A symlinked
  or missing path with no such twin blocks the member and names the path.
- **Still blocked, by name:** project and managed scopes, a same-version repair across
  several scopes, and scopes that hold different prior installs.
- **`update` no longer ends on "all green" when its result is partial.** The summary counted
  only subprocesses; a blocked Claude member or a deferred Codex plugin left `ok` false
  under a green line. It now prints `result PARTIAL` (`test/cli_config_test.js`).
- **The plan line names the scopes** a job moves and any alias it leaves.
- **Proved on the real CLI** (`test/claude_pin_native_probe.py`, opt-in): a user plus two
  local scopes move to a new pin with both projects' `settings.local.json` untouched. That
  probe found two things the simulator had not: Claude spells one payload directory as
  `/var` and `/private/var` in different records, and it rewrites a neighbouring record's
  key order when it saves. Installs compare by physical path and records by value.
- **Board:** B-242 closed; B-243, the dead alias record Claude cannot address; B-244,
  task-pipeline's retro migration reads no standing rows in this repository's retro.

## v1.72.0 (2026-10-20): task-pipeline 1.98.0, the proportional run

- **Pin: task-pipeline 1.98.0.** A small change takes the short path by itself
  (`scripts/short_path.py`); a run reads `SKILL.md` at entry and each reference on its
  trigger (reading floor 236 KB to 35 KB on the short path); an R1 node certifies with one
  verifier tier, a repeat round on an unchanged tree is refused and the ceiling parks the
  node; the retro floor has a 12 KB budget (`scripts/retro_budget.py`), entries name a Class
  and a Cost, and `learned.md` gains rules 33 to 39 from the 2026-10-20 survey of 54
  retrospectives. Its three descriptions fell to 386-399 characters (B-154 closed).
- **Ratchets:** family description total 17,601 to 16,103; the 500 reserve's tight count 17 to 14.
- **Board:** B-242, a member installed in user plus local scopes is never upgraded.

## v1.71.0 (2026-10-20): ten members re-trimmed, the listing fits again

- **Pins:** make-skill 0.33.0 (a description is a router: target 400, warning above 500,
  failure only above 1024), agent-sync 1.23.0 (SessionStart prints one line or nothing; the
  guard waits at most 1.5 s for the lease remote), and the description trims of sheleg-dev
  0.15.0, telegram-dev 0.4.0, xr-dev 0.4.0, web3d-dev 0.2.0, super-ux 0.63.0, sheleg-design
  1.66.0, seo-aeo-audit 0.30.0 and agent-stack 0.30.0. Each moved the trigger phrases it cut
  from a description, verbatim, into a "Triggers" section of the same SKILL.md.
- **Family description total 32,495 to 17,601 characters** over 39 skills
  (`description-total`). On the operator machine the skill listing had hit its 30,000 budget
  and shown 81 of 134 skills as a bare name.
- **The routing hook's words are checked against the whole SKILL.md**, not the description
  (`test/triggers_test.js`, `test/advertised_check.js`): every one of the 11 members still
  carries every routed trigger.
- **The description reserve is measured against 500**, make-skill's new soft cap
  (`test/validate.py`, `test/route_coverage.js`, `test/audit_bundle.py`); the ratchet stands
  at 17 until task-pipeline's own trim lands.

## v1.70.1 (2026-10-20): context diet, quieter hooks, one source for operator rules

**v1.70.0 is a burned tag and published nothing.** It was pushed onto `cb82183` (the 1.69.0
tree) while the merge it was meant for was still blocked by the required `validate` check;
its release run 39370618429 was cancelled before publishing, tags here cannot be deleted, so
the release is 1.70.1. Cause: the tag was cut from `origin/main` without first confirming that
main had moved to the merge commit.

Measured on the operator machine before the change: the global `CLAUDE.md` was 50.6 KB
(~12.4k tokens, 741 lines), the skill listing hit its 30k budget with 81 of 134 skills shown
without a description, and a real session start injected about 2.4k characters of hook text.

- **Routing block, smaller.** The map region no longer carries the member roster table: its
  "what it closes" column repeated the router table's "answers" cell, and entry points are
  reached through the catalogue search the protocol mandates. The protocol keeps every rule
  (search first, print the plan, list skills used, signature, star, refusal semantics,
  boundary, the no-em-dash rule) in about half the text. The Fabric router lost its Linux and
  Windows paths (routing-registry-total 11902 to 11750). The whole block measures 16,116
  characters, down from 18,395; its budget in `test/router_compaction_test.js` drops to 16,200. Machines with no rendered record
  refresh the 1.69.0 wording instead of keeping it as a hand edit (`PROTOCOL_1_69`,
  `MAP_1_69`; two fixtures in `test/protocol_test.js`).
- **Hooks say less, and less often.** The SessionStart pointer is one sentence shorter by half
  (442 to about 230 characters) and is skipped on `compact` and `resume`, where the global
  instructions are reloaded anyway. The delivery route is no longer named for a reaction
  («спасибо, отличная фича»), a question with an advice marker («внедрить или нет? дай
  совет») or an audit that forbids edits («сделай аудит хуков, ничего не меняй»): seven
  prompts from the hook audit are silence fixtures in `test/route_coverage.js`.
- **A gate read through a pipe is refused.** `npm test | tail -5 && git push` pushes on a red
  suite because a pipeline's status is its last command's; the operators' retrospectives
  record this class in at least 26 repositories. `hygiene.maskedGate` decides, the
  PreToolUse hook refuses with the remedy (`set -o pipefail;` or read the gate's own exit
  code); 12 fixtures in `test/hygiene_test.js`.
- **One source for operator rules (B-207).** `blocks install|uninstall --agent all` runs one
  operation per installed host (own backup and journal line each), skips absent hosts, and
  its preview is the drift report. `SSHLG:REPOSITORY-HANDOFF` is retired (B-174, decided):
  its rule lives in the operator's own rules block and the hub only removes the old copy.
- **This repository's entry reads less.** `CLAUDE.md` asks for the retrospective's standing
  section only (about 12 KB), not the 101 KB file; `docs/HANDOFF.md` keeps the current entry
  and an index, older entries moved to `docs/HANDOFF-2026-10-archive.md`.
- **Board:** B-174 and B-207 closed; B-234 to B-241 record what the audits found outside this
  repository's reach (personal skills, duplicate plugins, per-call hook cost, retro floors in
  other repositories, the empty lesson index, stale clones, the dirty-checkout guard, the
  classifier's status questions).

## v1.69.0 (2026-10-19): seo-aeo-audit 0.29.0

- **Pin: seo-aeo-audit 0.29.0.** `scripts/ai_panel.py` scores captured AI answers per
  engine, mode, account state, locale and date and refuses a single-run verdict;
  `scripts/bwt_pull.py` and a `preflight.py --bing-site` probe read Bing Webmaster data;
  `page_audit.py` gains a cache-parity probe and a JSON-LD round-trip check; the update
  timeline gains dated, tiered rows and a release-time staleness warning.
- **Handoff:** the 2026-10-19 feed-review run closes (`docs/HANDOFF.md`), its retrospective
  is the newest run stamp in `docs/evidence/retro.md`.

## v1.68.1 (2026-10-19): enroll on real repositories

- **A `<!--` inside inline code opens no comment** (`lib/blocks.js`, CommonMark code-span
  rule). Two repositories whose AGENTS.md quotes `<!--` in backticks were refused by
  `enroll` with `RESULT_WOULD_NOT_PARSE`; an unterminated comment outside code still
  swallows what follows, as before. Four fixtures in `test/blocks_test.js`.
- **`enroll` recognises more Telegram stacks:** telethon, pyrogram, pyTelegramBotAPI,
  gramjs (`telegram`) and node-telegram-bot-api now class a repository as `app-text`
  (a telethon bot had been classed `internal`). Five fixtures in `test/enroll_test.js`.

## v1.68.0 (2026-10-19): supply-chain checks, agent incidents, Telegram session risks

- **Pins: make-skill 0.32.0, agent-stack 0.29.0, telegram-dev 0.3.0.** make-skill adds five
  supply-chain checks to its install-safety doctrine (an opt-in `--supply-chain` scanner
  mode), corrects the `claude plugin eval` note against Claude Code 2.1.299 and states
  Codex's `AGENTS.md` byte budget. agent-stack adds a sourced agent-incident checklist and
  the rule that an eval task needs a reference solution before it scores an agent.
  telegram-dev adds what Log Out and session termination revoke, login-token links, the
  Mini App host threat model and the official Markdown Bot API copy.

## v1.67.0 (2026-10-19): enroll a project; SEO/AEO briefed before build

- **Pins: seo-aeo-audit 0.28.0 and super-ux 0.62.0.** seo-aeo-audit gains a `brief` mode
  (`references/build-time.md`, 19 rows each linked to the audit check that verifies it),
  a poisoned rank-tracker guard, a GSC freshness check and per-URL sitemap checks.
  super-ux judges only retrieval crawlers in B050, points its SEO floor at the brief,
  adds landing rows LP-21..LP-24 and calls `copylot.check` from copywriting when present.
- **seo-llmo has a backing doctrine.** The router text names `/seo-aeo-audit brief` before
  build and `/seo-aeo-audit` after; the route gains the member's new phrases
  ("SEO brief before launch" / «SEO-бриф до запуска сайта»). Backlog B-08 closes.

- **`npx sshlg-skills enroll`: the routes that apply to one repository** (spec
  `docs/evidence/specs/2026-10-19-enroll.md`, plan wave 5, R10). It reads the tree Git
  lists, classes the surface as `public-web`, `app-text` or `internal` from named signals
  (a web framework, a sitemap, store metadata, a Telegram dependency, a mobile project, a
  string catalogue), adds `web3d-dev`, `telegram-dev`, `sheleg-dev` and `xr-dev` by their
  own signals, and plans the routers for that class from `lib/routers-registry.js` (a name
  the registry lacks is refused). It writes two things: one `SSHLG:PROJECT` block in the
  project's `CLAUDE.md` and `AGENTS.md` (or a new `CLAUDE.md`), and `.claude/routers.json`
  entries only for material that exists, so `materialised` reports them true. Existing
  entries and every byte outside the block are kept; an opt-out, a malformed file, a
  symlink and a root outside Git are refused; `--dry-run` writes nothing and prints the
  diff. `--surface` overrides the class and says so. Exit 0 written or unchanged, 1
  refused, 2 usage. `test/enroll_test.js` (65 checks); 13 planted defects each turned it red.
- **`SSHLG:PROJECT` is a registered, dedicated block** (`lib/blocks.js` `REGISTRY`, the
  managed-blocks page), so `blocks install` refuses it.

## v1.66.0 (2026-10-18): no em dash in text for people, on every host

- **An always-on writing rule in the routing block.** The operator's decision of
  2026-10-18 (no em dash, U+2014, in any text a person reads, in any language; no
  substitute such as `--` or a spaced hyphen; the grammatical Russian dash only where no
  rewrite reads naturally) now ends the PROTOCOL region, so Claude Code, Codex, Gemini,
  Pi and Cursor all receive it from `install`/`update`. It names a draft check
  (`grep -n "$(printf '\342\200\224')" <file>` prints nothing) and states that the
  protocol's boundary and refusal phrase do not lift it.
- **The protocol region itself carries no em dash.** Three of its lines were reworded.
  The 1.65.0 lines are passed to the hand-edit guard (B-202) as the pack's own known
  lines, so a machine without a rendered record refreshes the region instead of
  refusing it as an operator edit (`test/protocol_test.js`, watched failing without them).
- **Block budget 17,600 to 18,400 characters** (`test/router_compaction_test.js`):
  17,551 measured before, 18,395 after. Recorded here, not absorbed.
- **super-ux 0.61.0:** `ai-tells.md` AT-06 is a hard ban with two layers (the glyph,
  the role); new lint code `B067` (an em dash joining a range or opening a line in a
  locale without a dialogue dash errors; a lone dash in Russian warns); `copywriting`
  Non-negotiable; `brand-voice` seeds the invariant.
- Router sections, the map, the heading and the wait rule still carry em dashes; that
  rewrite needs the same known-lines path per section and is board row B-226.

## v1.65.0 — foreign text no longer stops an update; WebKit-first members; OpenClaw opt-in

From the 2026-10-16 host validation ([report](docs/reports/2026-10-16-coding-agent-compatibility/README.md),
brief `docs/evidence/briefs/2026-10-16-host-validation-release.md`).

- **Members — WebKit (Safari) first in every browser check.** task-pipeline 1.97.1 (`references/browser.md`
  § Engine order, `companion-skills.md`, DEC-0007), sheleg-design 1.65.0 (visual review, capture record `engine`),
  seo-aeo-audit 0.27.0 (Lighthouse/PSI/CrUX stated as Chrome-only measurement; its validator reads number words
  past forty), sheleg-dev 0.14.0 (frontend-performance), super-ux 0.60.0 (ux-audit `references/browser-engine.md`).
  Chromium stays a stated exception; an own Chrome runs on a temporary profile and is closed when done.
- **Operator text inside a managed block no longer stops the whole run (B-201).** Text placed inside
  the `wait-is-not-a-stop` block made `update`/`install` exit 2 on every host and name no file.
  Now that one host is refused, its file is left untouched, the message names `file:line` and the
  remedy (move the text outside the markers), every other step runs, and the run exits 1 (partial).
  `blocks` reports `FOREIGN_TEXT_INSIDE <marker> lines a-b` without printing the text.
- **A router section you edited is kept, never silently deleted (B-202).** `routers` records what it
  wrote (`~/.sshlg-skills/routers-rendered.json`); a section that matches neither that record nor the
  new text is kept and recorded as `authored` (`--diff`, `--adopt` work on it); an edited
  MAP/PROTOCOL/TABLE region is refused with `file:line` until the lines move out.
- **The wait rule names a host it has not reached (B-208).** With `rules.wait=on`, `update` prints the
  instruction file and the exact `rules --apply --agent <host>` command for a supported host without a
  receipt, instead of staying silent; consent is not widened automatically.
- **Claude Code 2.2 and later no longer stop plugin updates (B-203)**: the pin transaction accepts any
  version from 2.1.296 on by numeric comparison. **No stray `~/.claude/.claude.json` (B-220)**:
  `CLAUDE_CONFIG_DIR` is passed to `claude plugin` only for a non-default profile.
- **Gemini relocation follows `GEMINI_CLI_HOME` (B-204)**, a HOME replacement (`<home>/.gemini`,
  `<home>/.agents/skills`); the non-existent `GEMINI_CONFIG_DIR` is no longer read.
- **OpenClaw is opt-in (B-219):** out of `defaultAgents` (the skills CLI detects it by folder only, and
  its prompt caps — 150 skills, 18,000 characters — would hide most of the family); `--agent openclaw`
  still works.
- **Continue copies only when Continue is there (B-213):** `update` adds the `--agent continue --copy`
  pass only when Continue is installed and in the requested scope.
- **README corrections (B-215):** which hosts read which instruction file, that Cursor and the
  Continue CLI can import the Claude hooks, Cursor rules load by ancestor walk, universal adapters
  install into `~/.agents/skills` only, `skillOverrides` does not hide plugin skills, Codex invokes
  skills as `$name`.

- **A credential printed under its label is named in the same turn (I-6 remainder, OPS-002).**
  `secrets.scan` knew vendor prefixes only, so a key with none — a 40-character hex token, a
  webhook secret, a JWT — printed as `x-api-key: …`, `FOO_API_KEY=…`, `"apiKey": "…"` or
  `Authorization: Bearer …` went unreported. `lib/labelledsecrets.js` reads the label and the
  value's shape: the label's noun must name a credential (token, secret, password, or `key`
  with a credential qualifier such as api, client or an `x-` header), and the value must look
  generated (16–4,096 characters, a letter and a digit, at least 3 bits of entropy per
  character, not a placeholder, path, URL, number, timestamp, snake_case name, sequential
  example or code). The `PostToolUse` note names the label, the tool and the file or program —
  never the value or any slice of it — and the remedy: rotate through the owner's door
  (Observatory), and the step for a machine without Observatory.
- `PostToolUse` now runs on `Read` and `Grep` as well as `Bash`, so a config file read whole
  is scanned like `cat`. MCP results are not matched (every MCP call would pay a spawn);
  `update` refreshes the matcher on a machine that already has the hook.
- Also read: escaped-quote JSON in a string (an `aws secretsmanager` SecretString),
  `.netrc`, URL userinfo (`scheme://user:PASSWORD@host`, `DATABASE_URL=…`), labels starting
  with `_` (`.npmrc` `:_authToken=`), base64 values starting with `/`, and Laravel's
  `APP_KEY=base64:…`. Left out on purpose: a short password with symbols under a label (the
  token alphabet stops at a symbol; widening it reads prose and code as values).
- **A local proxy's token is not a vendor key.** Switchboard's managed sessions (SB-118) put
  `ANTHROPIC_AUTH_TOKEN` beside `ANTHROPIC_BASE_URL=http://127.0.0.1:…` in every project's
  `.claude/settings.local.json` (93 of the 150 such files under the operator's projects). A
  `<P>_AUTH_TOKEN` or `<P>_API_KEY` on an active line is not reported only when, in the same
  file (a Grep `path:line:` prefix, a `grep --heading` path line, a `==> path <==` header or a
  heredoc body starts another), an active line within 20 lines sets `<P>_BASE_URL` to 127.x,
  `localhost` or `[::1]` with an optional port and a path free of `@`, `\`, quotes, `,` and
  `}` (a quoted URL ends at its quote, and what follows the quote must close the value), no
  other `<P>_BASE_URL` of that prefix appears at all, and there are no more such key lines,
  commented ones included, than loopback base URLs. A commented key always reports. A
  commented loopback, an override, concatenated `.env` files, Grep lines from two files, a
  key 30 lines away, a heredoc then an export, and `@`-, quote- and brace-tailed hosts all
  report (rounds 2 and 3: they hid legacy `sk-`, DeepSeek, Groq and Stripe keys that
  `secrets.scan` has no literal for). Disclosed limit: output that concatenates files with no
  marker between them is one file to this rule; the count and distance rules keep a second
  file's key reported there.
- Round 2 also: the one-identifier skip needs a real case transition (`nM` in
  `AuthenticationMD5Password`), so base32, lower-case alphanumerics and word-digit-word
  passwords are never skipped, and a quoted flag value is never skipped. Helm/Kubernetes
  object names (`s3-backup-credentials-prod`) are names. A URL password is reported under
  the assignment's name only when it names a credential or a connection (`*_URL`, `*_URI`,
  `*_DSN`), else as `<scheme>-url-password`. A long key with no digit (about one Stripe key in
  70) is read when it breaks into short case runs. Labels are captured atomically: `-a-a…`
  filler 174 → 60 ms a MiB. A push registration token (`deviceToken`) is not reported; a
  session's `resumeToken` is; a URL password under 12 characters (`p4ssw0rd` in docs) is not.
  The PARTIAL note names its cause: a field over 1 MiB, or the 4 MiB budget across fields.
- Measured before shipping on 29,827 files, 440 MB (this repository with its members,
  Observatory's docs and tools, and eight other repositories on the operator's machine),
  scanned in 17 s. The false-positive classes found are fixtures now: a registry's
  `credential:<name>` ids, a vault slot name `project/env/NAME`, a publishable `pk_` key in
  an image URL, a function name or a one-identifier value (`AuthenticationMD5Password`) as a
  value, a URL whose user and host say it is fake, a k8s object name. 13 files still report. One is a disclosed
  residual class: a git SHA under a name ending in `_token` cannot be told from a hex token by
  its shape. The other 12 hold a generated-looking value under a credential label: configs,
  documentation examples and test sentinels. The detector reads shape, not provenance, and
  its note says so.
- Round 3 also: values up to 4,096 characters (RS256 bearers and `id_token`s of 600–2,500,
  an 800-character `aws_session_token`); an `ENV_VAR_NAME_2` is a name; a label segment of
  eight or more characters is printed whole only when every word in it is known label
  vocabulary, otherwise as its first three characters and `*` (a label can be glued to its
  value), and a URL password's scheme only from a list of known schemes.
- The note leads with the step that needs no Observatory, as `test/remedies_test.js` holds
  every refusal to; that suite now reads this note through the real hook process too (B-195).
- **Bounded, and the vendor scan unchanged.** `secrets.scan` reads every byte of every string
  of the response, as before; only the labelled detector windows each string (1 MiB whole,
  else its first 768 KiB and last 256 KiB; 4 MiB in all), and its note says when a scan was
  partial, also when it found nothing, or when its 5 s time budget in the hook ran out — the
  vendor note is never lost to it. Values and labels are captured without backtracking: a MiB
  of `token … =a=a…` takes 13 ms (2.4 s in the first cut). The file-scope reader is linear:
  a `_BASE_URL` beside a MiB of colon-free, slash-dense output took 101 s in round 3 (past the
  host's 60 s hook timeout, losing the vendor note) and now takes milliseconds. The note names the program by argv[0]
  only, so a second word of the command (which can be a short secret) is never repeated. A
  detector that throws costs neither the turn nor the vendor scan.

## v1.64.0 — fewer tokens before the first word; work stops at its finish line

- `npx sshlg-skills context` measures what every host loads before the first user word:
  bytes, approximate tokens and lines per instruction file, the hub's blocks against other
  text, and documented caps. It reports a Codex instruction chain over `project_doc_max_bytes`
  (Codex stops adding instruction files there; the default is 32 KiB) as an error and a
  `CLAUDE.md` over Claude Code's 200-line target as a note. Read-only; prints sizes, never text.
- The routing text may fall and never grow by accident: `routing-registry-total` in DOCMAP is
  checked on every run. The per-prompt routing note is one header line shorter.
- The wait rule gains the finish line (revision wait-v2): continuing is not polishing — a unit
  ends when its exit checks are green and two rounds found nothing blocking; a finding that
  blocks nothing becomes a board row. It also says a board row addressed to you is a next
  task, never to end a turn on "shall I continue?", to release a lease as soon as the wait
  clears, and lists spend above the limit and the operator's recorded decisions as human gates
  (B-196, B-197). Profiles that applied wait-v1 are upgraded in place, and
  a crash left by a wait-v1 launcher still recovers. A record from a newer launcher names
  `npx --yes sshlg-skills@latest` as the remedy. Launchers up to 1.63.3 cannot read a wait-v2
  receipt; update with `@latest`.
- task-pipeline is pinned at 1.96.0 (`2674147`): an iteration fixes its finish line at intake,
  triages every finding as blocking, deferred or noise, and stops after two rounds with nothing
  blocking or when its round and release budget is spent; `waves.py finish` computes the verdict.
- New working rule: [context economy](docs/working-rules/context-economy.md) — what belongs in
  always-loaded instructions, one home per rule, host caps, and stopping by contract.
- **`blocks install` / `uninstall` / `resolve` — a writer other tools can call for their
  own block (managed-blocks/1).** Preview by default; with `--apply` the host file is
  copied to `~/.sshlg-skills/backups/`, only the named block changes, and every step is
  journaled in `~/.sshlg-skills/managed-blocks/journal.jsonl` (hash-chained, no block
  text). It refuses the hub's own blocks, `SSHLG:REPOSITORY-HANDOFF` (owner undecided,
  B-174), other `SSHLG:` names and an `--owner` that differs from the marker's prefix.
  A `journal.head` beside the journal catches cut-off trailing records; every failure
  answers in one JSON/text shape that names `blocks resolve` when a write may have landed.
  Install adds exactly the block and its line ending (CRLF in CRLF files) and uninstall
  takes exactly those back; a result that would not parse, a read-only file and a
  dropped in-block edit are refused or warned about before the write.
  The convention is `docs/working-rules/managed-blocks.md`. `blocks --json` now names each
  block's registered owner and writer; `OBSERVATORY:AGENT-UPDATES` is registered as
  Observatory's. `blocks --help` and `blocks <verb> --help` answer.
- **`blocks` ignores markers inside closed Markdown code fences:** an example of a block
  in prose is no longer listed or treated as a stray marker.
- **The DigitalOcean credential refusal leads with the step that needs no Observatory**
  (a file with mode 600), with the vault named as the alternative. A new suite,
  `test/remedies_test.js`, holds every secret-guard refusal to an Observatory-free step
  before any Observatory step (USR-011); it reads only the remedy part of each refusal, every
  `rule` key, bare or quoted, refusing a spelling it cannot read (a variable, the
  `{ rule }` shorthand), and every deny site of the PreToolUse hook.

## v1.63.3 — pinned sources for every Claude member; blocked members no longer stop the run

- A Claude member whose installed bytes already equal the pin is now rebound to the hub's
  pinned catalog: its marketplace source moves to the pin, with no install or uninstall, and
  the run verifies that its install records did not change and its bytes still equal the pin.
  A later native update therefore follows the pin, not upstream (B-191).
- A member the native contract cannot change — installed only at project or local scope,
  in user plus other scopes with different bytes, or a configured plugin — is reported as
  blocked and keeps its installed version, while the other members and every later channel
  (plain skills, runtime, hooks, Codex) proceed; the result is partial and exits nonzero.
  Malformed install records still stop the whole run (B-192).
- The hook runtime records which bytes the hub installed (`.managed.json`). A library module a
  later package drops is moved to `.retired/<stamp>/` only while it still has those bytes, and
  `update`/`hooks install` print what moved; hook scripts, edited, foreign or older unrecorded
  files stay where they are (B-193).
- Inserting into a non-empty object of a tab-indented JSON file keeps tabs (B-194).

## v1.63.2 — the Claude transaction keeps settings in Claude Code's format

- Replacing a marketplace source in `~/.claude/settings.json` wrote the new object on one
  line inside a 2-space file. The same `update` then refused to wire hooks ("not in the
  2-space JSON format Claude Code writes"). A replaced object or array now keeps the
  layout of its line: pretty inside a multi-line object, compact inside a single-line one.
  Inserting a source — no marketplace map yet, an empty map, a new member or an empty
  member entry — writes the missing branch in the file's own layout too.
- Found by the 1.63.1 installed update on a real profile: the native transaction verified
  its three members, then hook wiring degraded. Running `update` again with 1.63.2
  rewrites those sources in the file's own layout and wires hooks.

## v1.63.1 — Claude update works on hosts with live sessions

- `update` no longer refuses a Claude member whose installed payload already equals its
  pin. Such a member (same version, a docs-only newer source commit, or extra
  project/local scopes) is reported as payload-equivalent and left installed: no
  uninstall or reinstall rewrites a payload directory that running sessions are using.
  Members with different bytes keep the repair/update contract and its refusals.
- Python bytecode caches (`__pycache__/*.pyc`) written beside hook scripts are runtime
  artifacts, not payload; payload readback ignores them and still refuses any other
  file in such a directory.
- Known limits (B-191, B-192): a payload-equivalent member keeps its upstream marketplace
  source, so a later native update follows upstream rather than the pin; and a member
  installed in several scopes still blocks the Claude update once its version changes.
  A `.pyc` is ignored only beside its pinned `.py`, and bytecode stays outside readback.
- Found by the installed readback of 1.63.0 on a real profile: 1.63.0's preview
  refused on agent-sync's bytecode cache, then on members installed in more than one
  scope. No settings or payload were changed by those refused previews.

## v1.63.0 — native update safety and managed instruction previews

- Claude Code installation now uses exact member commits through its native plugin
  source mechanism. Successful updates require installed source and payload
  readback. Eligible same-version repairs preserve plugin data and disabled state;
  ambiguous execution stops with a recovery receipt.
- Codex native version changes now defer before installation can remove files used
  by open sessions. Pending updates carry a private profile-bound record and a
  bounded observer. A matching catalogue does not claim running threads reloaded.
- Hook runtime failures now make `update` and `hooks install` exit unsuccessfully
  instead of reporting a skipped or synchronized runtime. Hook settings are not
  rewired after that failure. Caught switch errors restore and verify prior managed
  files when possible; unresolved journals are preserved for inspection. A runtime
  lock left by a hard stop is never retired automatically: `hooks recovery inspect`
  reports whether its writer is provably dead on this boot, and `hooks recovery
  recover --expect <digest>` retires only that lock under kernel exclusion, then
  rolls back through the journal. Live, legacy and unprovable holders are refused.
  The [runtime recovery contract](docs/working-rules/state-json.md#the-runtime-lock-and-failed-refresh)
  names the boundary and its executable evidence.
- Concurrent backups no longer fail when the retention lock is released between a
  writer's exclusive-create refusal and its inspection of that lock; the writer retries.
- `blocks` lists managed instruction markers across supported host files;
  `blocks diff` previews one selected local block. Both preserve the files and
  report malformed or unreadable input without granting write authority.
- New backups bind to canonical target paths and publish without overwriting an
  existing copy. Ambiguous legacy and unverified copies are preserved and refused
  for automatic restoration. Backups referenced by an unfinished wait-rule operation
  stay protected from routine pruning until its recorded outcome is verified.
- `rules recovery inspect` shows the wait-rule recovery state. `rules recovery
  finalize --operation <id>` previews whether the record can be completed; add
  `--apply` to complete eligible metadata and release its backup retention. These
  commands never restore host instructions or clear locks. An unresolved operation
  remains open. This recovery path covers the wait rule, not every settings writer.
- The optional wait rule has its own default-off setting, host scope and ownership
  record. Preview shows the proposed text; apply preserves surrounding content.
  Updates refresh only previously applied profiles. The rule creates no background
  jobs and grants no additional action authority.
- Scoped router migration now leaves unselected hosts alone. Working-rule writes
  refuse malformed ownership, changed consent and non-lossless UTF-8 input.
- task-pipeline is pinned at 1.95.0 (`5a787b4`): default stages route to their own
  procedure on entry, checkpoint recovery follows the project profile, owner releases
  admit an exact local tag before the full suite, and the family scratch lock stays
  held through writing plant children. The Claude plugin pins follow it.
- seo-aeo-audit (`a6e471e`) and sheleg-dev (`7ced39b`) are pinned at their merged
  family scratch-lock change; only tests and evidence changed, so 0.26.6 and 0.13.4 stay.
- Release-iteration requests route to task-pipeline. Member validation and collector
  corrections carry source, publication and installed acceptance separately.
- Native selection and artifact-quality experiments retain observed failures.
  Installed skill descriptions are unchanged; no quality-preserving compression
  claim follows from these diagnostics.

## v1.62.2 — pinned installs and source-preserving settings edits

- Plain-host installation and updates now select the reviewed member commit from
  the packaged inventory. Preview and execution use the same source; malformed
  pins stop the operation before installation. Continue keeps physical copies.
  Claude plugins retain their separate native update lifecycle.
- Project plugin settings can be edited without reformatting unrelated JSON.
  Escaped keys, original number spelling and line endings survive; duplicate
  keys and ambiguous plugin maps are refused. Incomplete project scans still
  retain global coverage.
- Published member fixes are pinned with source and registry receipts. Installer
  controls exercise the actual pinned skills CLI; domain controls cover repeated
  application, exact undo and preservation of operator changes.

## v1.62.1 — readable project settings and immutable release tags

- Valid project JSON is readable regardless of indentation. The existing lossless
  editor still refuses unsupported formatting when a write is actually required;
  explicit choices and incomplete-source protection remain intact.
- Release continuation binds the candidate to exact local and hosted evidence,
  checks member pins and creates annotated tags without rewriting existing refs.
  Tracked member changes cannot hide behind Git submodule ignore settings.

## v1.62.0 — complete skill discovery, reversible visibility and project domains

- **Search covers the local host catalogues.** `toolkit --find` reads shared skills,
  host directories and native plugin caches, including hidden plugins. Exact multiword
  phrases improve bilingual lexical ranking. Identical entry text shares a ranking slot;
  `--copies` lists alternate paths. Partial inventories are reported, and cached files
  are not claimed as active native skills. CRLF, quoted and block-scalar metadata are read.
- **Profile-safe recovery.** Visibility and domains follow active host roots, bind
  ownership to canonical settings files and refuse a changed profile target. Unreadable
  policy and discovery inputs cannot silently unhide skills or discard recovery state.
- **Credential guard coverage widened.** Credential-reader operands and client
  configuration paths now use the same refusal boundary across shell forms; ordinary
  commands remain covered by the existing controls. The new corpus has 128 cases,
  including 75 defects reproduced against the previous implementation.
- **Evidence distinguishes installation from behavior.** Dated host measurements,
  current primary-source research, task packets and bounded model-error receipts are
  preserved in `docs/evidence/completion-1013/`. No quality-preserving token savings
  are claimed from character counts or a successful readiness prompt.

- **Pack marks are the operator's and live on the machine (B-143).**
  `~/.sshlg-skills/pack-marks.json` (schema `pack-marks/1`) holds one row per pack; the
  public package ships none, only `pack-marks.example.json` (`example-org/*` rows), because
  one operator's marks shipped as defaults would hide them for everyone who applied. With
  no machine file no pack is hidden by mark. `npx sshlg-skills visibility marks --init
  --show <owner/repo,…>` previews one row per installed pack (family and `--show` listed,
  the rest hidden) and writes it with `--apply`, after a backup. `test/validate.py`
  checks the example's shape and refuses a `pack-marks.json` at the repo root.
- **`visibility` is the host-wide fallback for sessions Fabric does not start**, and says
  so first. Fabric's RM-23 (open) is to read the same machine file; nothing in Fabric
  reads it yet.
- **Each host's own switch, never a file deletion.** Gemini `skills.disabled` in
  settings.json (what `gemini skills disable --scope user` writes); Pi `-<path>` exact
  exclusions in `settings.json` `skills`; Hermes `skills.disabled` through
  `hermes config set` with a readback; OpenCode `permission.skill.<name> = "deny"`.
  Cursor and Kimi are reported as "cannot hide". Claude and Codex keep hiding everything
  outside the usage core; pack marks and `config set visibility.pack.<owner/repo>
  hide|show|default` overrides act on the four other hosts only (`--keep` keeps a skill on
  Claude and Codex). JSON settings are edited only in the form their host writes, after a
  backup; the record names what the launcher added and the containers it created, and
  `--revert` removes exactly that, so an empty list or map the operator had stays. A host
  that cannot be written is reported as degraded and skipped; a host with nothing to hide
  is not touched.
- **Consent is explicit.** `--apply` records `applied: true` and the hosts it covered;
  `--revert` withdraws it. `update` (also the unattended idle run) re-applies only with
  that consent, only on the listed hosts, within its scope (`--claude-only`,
  `--no-claude`, `--agent <skills-CLI id>`). **The first `update` after this release
  re-applies only where `visibility --apply` was run with this release**: a 1.55.x record
  carries no consent, so `update` writes nothing there and prints one line asking for one
  `visibility --apply [--keep …]`. `uninstall` names what visibility still holds and the
  `--revert` command.
- **Backups are private.** `lib/backup.js` writes copies 0600 and tightens the backup
  directory to 0700 (never loosens it): copies of host settings can hold keys.
- Tests: `test/visibility_packs_test.js`, `test/visibility_hosts_e2e_test.js` and
  `test/backup_test.js` exercise real commands in isolated homes, repeated application,
  ownership-preserving revert, consent scope, degraded hosts and private backups.


- **L5 certification fixes:** hook-bearing plugins stay global, including sheleg-dev in
  packaged installs without member checkouts. Missing roots refuse application; partial
  scans retain or restore global coverage. New projects can explicitly `domains --enable`
  before dependencies exist. Disabled domain skills remain searchable, project-local
  enablement reaches hook readers, and reinstall refreshes existing plugins without
  re-enabling them. Usage snapshots expire; future and invalid dates are ignored.

- **Domain members load only in the projects that need them (B-185, plan L5).** Operator decision
  2026-10-13: "Yes, by domain". New command: `npx sshlg-skills domains`. Claude Code lists every
  enabled plugin's skills in every session. The family's plugins took ≈ 38k of a ≈ 61k-character
  listing, and four members serve one kind of project: `xr-dev`, `web3d-dev`, `telegram-dev`
  and `sheleg-dev`. Without flags, `domains` previews: it reads each git repository under the
  projects root (`~/DATA`, `--root`, `$SSHLG_PROJECTS_ROOT`) and prints which of the four the
  project calls for and the evidence for each. Evidence is what the repository depends on or
  declares: manifest dependencies, Gradle/CMake/Unity/AndroidManifest XR markers, `navigator.xr`
  and GA4 `gtag` in source. A project's name or prose never counts. Optionally the 60-day usage
  table counts too. `--apply` first writes `enabledPlugins` into each matching project's
  `.claude/settings.local.json` and reads it back. Only after that does it turn the member off at
  user scope. Both writes go through `protect()`. A project whose git does not ignore that file
  is refused, and its member stays on machine-wide (or goes back on, if an earlier run turned
  it off). A negated ignore rule does not count as ignored. A failed write refuses only that
  project and is recorded. `--revert` undoes only the values recorded in
  `~/.sshlg-skills/domains.json` that still hold. `update` gives a project that has since gained
  a dependency its member. `hosts` prints how many projects have evidence for each member and
  how many have it enabled locally. Core and hook-bearing members stay on everywhere.
  Fabric's per-session layers remain planned; the host command is the fallback. `lib/domains.js` holds the decisions; `lib/domainscan.js` asks git (`ls-files`,
  `grep`) for eight repositories at a time. `test/domains_test.js` covers evidence, edits and
  the plan. `test/domains_e2e_test.js` uses a sandbox HOME with one fixture project per domain,
  one with none, one called for only by usage, and one whose git does not ignore the file. Its
  checks: three `--apply` runs leave identical bytes; `--revert` restores the original bytes;
  a project whose write is refused blocks the user-scope removal.

## v1.61.0 — `hosts` says which local MCP servers are not answering

- **A refused MCP server is named, with what to do (B-177).** Claude Code connects to each
  MCP server once, when a session starts; a server that refuses then leaves the session
  without its tools until `/mcp` → reconnect, and nothing says so. On 2026-10-12 a Foundry
  release restart did this, and an agent fell back to calling the service directly with its
  client token. `npx sshlg-skills hosts` now lists the loopback `http`/`sse` servers in
  `~/.claude.json` (user and project scope) with `answers` / `refused`, by a TCP connect
  only — no request is sent, so no header or token leaves the process, and no third-party
  host is contacted — and says to reconnect rather than work around it. `lib/mcpreach.js`,
  `test/mcpreach_test.js` (a real listener and a closed port in a sandbox HOME; no header
  value printed).

## v1.60.0 — Codex config duplicates are named; relocated host directories are followed everywhere

- **`hosts` names a duplicate table in Codex's config (B-167).** Codex refuses to start
  (`duplicate key`) when one table is defined twice; on 2026-10-12 a project-trust table was
  appended as `[projects."/x"]` beside an existing `["projects"."/x"]`. `lib/codexconfig.js`
  reads the file (never writes it) and `npx sshlg-skills hosts` prints each duplicate with
  its two line numbers and the remedy. Read back on today's broken copy: lines 358 and 517.
  `test/codexconfig_test.js` (4 checks).
- **A relocated host directory is followed everywhere (B-165).** With `PI_CODING_AGENT_DIR`,
  `CODEX_HOME`, `GEMINI_CONFIG_DIR` or `CLAUDE_CONFIG_DIR` set, the routing block was written
  there but `uninstall` and `migrate` looked in the default location and the write guard did
  not protect the relocated file. All three resolve through `apply.hostRoot`; the guard takes
  the hook's environment. Case in `test/pi_test.js`, failing on 1.59.1.

## v1.59.1 — the remedies say less, the README says how the family meets Fabric

From the final observer's reading of the integration waves:
- **No remedy advises printing part of a secret (B-173).** The expansion-into-print refusal
  recommended `${VAR: -4}` "to identify it" — a slice is still part of the value in the
  transcript. It now offers presence, length, and a same/different comparison in a program.
- **The DigitalOcean credential refusal names a route without Observatory (USR-011).**
- **`update`'s busy check reads exit 75 only (B-178).** The exit-2 branch had outlived its
  stated sunset, and no published launcher ever refused with 2.
- **README: "With Fabric and Observatory" (B-176)** — the four connection points and their owners.

## v1.59.0 — the integration waves close: Codex refreshed by its own CLI, a guard that keeps its remedies, the fabric router where Fabric is

The last release of the 2026-10-11 integration waves ([acceptance](docs/evidence/acceptance/2026-10-11-integration-waves.md)).
Pins move to the members' re-certification patches: task-pipeline **1.93.3**, agent-sync
**1.22.1**, agent-stack **0.27.1**, make-skill **0.31.1** — each closes what a second blind
reading of its earlier fix commits found. Board: B-161 closed (graph refreshed), B-168 closed
(#200), B-169/B-170 closed (#203), B-171…B-179 filed from the readings and Observatory's
release-iteration proposal.

- **The `fabric` router holds only on a machine with Fabric (B-169, USR-012).** 1.58.0 wrote it
  into every machine's global instruction files, naming an organisation's tooling to people who
  have never installed it. A router may now declare a machine predicate (`machine:` in
  `lib/routers-registry.js`, the predicates in the new `lib/machine.js`); `fabric` declares one:
  Fabric's services directory exists — `$FABRIC_SERVICES_DIR`, else
  `~/Library/Application Support/ai.passioncode.fabric/services` on macOS,
  `$XDG_DATA_HOME/passioncode-fabric/services` on Linux, `%LOCALAPPDATA%\passioncode-fabric\services`
  on Windows. Where it does not hold, the block gets no `fabric` section, and a block that already
  has one loses it with its table row on the next `routers --update`/`update`, reported as
  `fabric — not on this machine`, not as a setting. The packaged text is not stashed on the way
  out (a stash would come back instead of the current text the day Fabric is installed); an
  operator's own wording is. The prompt hook names the `fabric` route on the same condition.
  `working-in-passioncode` is no longer named by the fabric rule or its hook route: it is the
  organisation's repository rules, not Fabric's services.
- **The routing block is headed `## Work routing — the ssheleg family` (B-170).** Public users read
  English. `## Роутинг работы — семья ssheleg` stays an alias: it is recognised wherever the
  heading is looked for (the map and protocol insertion), and a block that carries it is retitled
  on its next write, once. Migration still takes neither heading for a hand-written rule — the
  block is found by its sentinels. The Cursor rule's description is English too.
- Checks: `test/machine_predicate_test.js` (6), real `routers` runs in a sandbox HOME, each ending
  in three runs with identical hashes — with Fabric, without it, a 1.58.0 block losing the rule and
  getting it back current, an operator's wording kept, a Russian-titled block retitled, migration
  over both headings; `test/triggers_test.js` and `test/route_coverage.js` state the machine
  instead of inheriting the runner's disk; `test/routers_test.js` covers the retitle and the map
  after either heading.
- **`update` refreshes the family's native Codex plugins through Codex's own CLI (B-166).**
  Until now `update` reported Codex's plugin cache `UNSUPPORTED_UPDATE` on every run, so after
  a re-pin the family plugins stayed at their old versions in Codex — and Codex had no fresh
  copy anywhere, because the `~/.agents/skills` copies of those skills are excluded in its
  `skills.config`. Codex 0.162.1 has the supported path, and `update` now drives it: for each
  family plugin that is installed and enabled in Codex, whose marketplace in `config.toml` is
  the family repository, and whose `codex plugin list` version differs from the pin, it runs
  `codex plugin marketplace remove` → `codex plugin marketplace add <repo> --ref <pin>` →
  `codex plugin add`, then reads the version back. Only that readback counts as `current`. The
  ref is the pin's commit when run from a checkout, and the member's tag `v<version>` from the
  published package, which ships no commit SHA. If a step fails after the removal, the previous
  source and ref, read from `config.toml` beforehand, are re-added; if that fails too, the run
  prints the commands that restore it. The hub reads `config.toml` and never writes it. Non-family
  marketplaces, family names on another source, and disabled or uninstalled plugins are left
  alone. A missing or unreadable Codex is a named skip. `--claude-only`, or an `--agent` list
  without `codex`, leaves Codex out of scope. `--dry-run` lists the commands and runs none.
  Suites: `test/codexplugins_test.js` and `test/codex_native_e2e_test.js`, which uses a fake
  `codex` with a sandbox HOME and CODEX_HOME.

- **The secret-file guard no longer refuses its own remedies (INB-006).** `reads-secret-file`
  tests the whole line for a reader and a secret-looking path, so the existence check the
  refusal itself recommends (`test -f FILE && echo present`) was refused when an unrelated
  `| head -3` sat elsewhere on the same line. The rule now runs on the line with its
  provably harmless segments removed — a segment whose first word reads nothing a person
  could see (`test`, `[`, `stat`, `wc`, `ls`, `chmod`, `chown`, `touch`, `mkdir`, `file`,
  `du`) and which contains no `$(`, backtick or process substitution. Nothing else changes:
  the whole-line rule still sees every other segment. Cuts happen outside quotes and
  substitutions, never at an escaped character or the `&` of a redirect, and a
  backslash-newline joins its lines first; a wrong cut can only keep too much.
  Two earlier cuts of this PR tested segment by segment instead, and each blind reading
  found reads the old rule had refused (a path through a variable, a copy, a link, a
  continuation line, a separator inside a substitution or escaped, quiet-flag holes); all
  of them are denied cases now. Measured old-vs-new on the reviewers' 47+ probe commands:
  the only commands main refused and this allows are the three remedy shapes.
  `test/secrets_test.js`: 7 allowed (both INB-006 shapes and the size and mode remedies
  failed on 1.57.1), 18 denied. Observatory's three verbatim commands are allowed.
  Not changed, recorded as B-171: `grep`/`sed`/`awk` printing a secret file's lines
  without a listed reader on the line, and the readers main already missed (`cd DIR &&` a
  relative read, `xargs`, `find -exec`, `bash -c`, `python3 -c open(…)`).

## v1.58.0 — the fabric router: this machine's agent services get a rule

The fifteenth router, and the third that needs no family member behind it. When Fabric is
installed on the machine — its services directory present, one `<id>.<instance>.json`
descriptor per agent service — Fabric work and local-service questions go through the
Fabric tooling: probe `GET <origin>/.well-known/fabric-service`, read the token-gated
`/fabric/v1/events` and `/fabric/v1/usage` with the descriptor's `auth.tokenFile`, prefer
the `fabric-dashboards` MCP `list_services` when connected, and never kill or restart a
service the descriptor's supervisor owns. The boundary cuts both ways: generic
Docker/PostgreSQL/nginx services are not Fabric, and a brand-new agent with no Fabric
contract requested is ordinary dev work. Refusal: "no fabric" / «без фабрики».

- **`requires: []` is the deliberate half of the entry.** The router's condition is the
  machine, not a member: the four target skills (`building-fabric-services`,
  `creating-fabric-agents`, `adapting-projects-to-fabric`, `working-in-passioncode`) ship
  in the fabric-agent-adapter plugin outside `skills.json`, so naming them in `requires`
  would make the router never resolve — and the text must hold on a machine where only
  detection matters. Documented on the entry itself.
- **The hook can name it.** `lib/triggers.js` gains a `fabric` route fronting those four
  skills, declared `foreign: true` — the first route whose skills this repository does
  not ship, so the two existence fixtures skip it by that declaration rather than by
  silence. Every trigger is a phrase the named skill's own description advertises
  (verified against the installed 0.21.0 descriptions); the bare `fabric`/«фабрика»
  stays out, as `telegram` did before it — the word sits inside the route's own refusal.
- **`test/route_coverage.js` measures it:** the compounds route (`fabric service
  dashboard`, «подключить проект к fabric», "port already taken by an agent service"),
  the question-shaped «что запущено на этой машине» stays silent (no skill advertises
  it; the block carries the rule), and generic-service prompts stay silent.
- **The block budget moves 15,913 → 17,600, recorded.** The ceiling 1.54.6 froze at
  25% under the unmanaged baseline stood at 15,892 spent of 15,913 in 1.57.0; a 1,600-char
  rule cannot fit in 21 characters. `test/router_compaction_test.js` carries the
  measurement (17,501) and the reason; the trim that buys the room back is B-154's.
- **The README count guard's blind spot closes.** `test/validate.py` read router names
  with `[a-z-]+`, which `web3d-dev` (a digit) never matched — the count sentence was
  checked against fourteen names while fifteen entries stood. The extraction is
  `[a-z0-9-]+` now, and the word list learns Thirteen/Fourteen/Fifteen.
- The acceptance receipts `ctx-04.02.json` / `ctx-04.03.json` are re-emitted for the
  fifteen-namespace block; the eval corpus declares `fabric` unprobed-by-model beside
  `telegram-dev`, `xr-dev` and `web3d-dev` until the next paired run (B-147).
- The README table, the count sentence and the memberless-rules paragraph name all
  fifteen. The block reaches every host file `apply.TARGETS` writes — Claude, Codex, Gemini,
  Cursor and, since 1.57.0, Pi — through the same writer, with no special case; a machine
  gets it from `npx --yes sshlg-skills@latest update` (1.57.1 creates a missing host file
  where consent is on record).

## v1.57.1 — `update` delivers the routing block to a new host file

1.57.0 added `~/.pi/agent/AGENTS.md` as a routing-block target, and `npx sshlg-skills update`
on this machine reported it `absent` and wrote nothing: the consented-new-target branch in
`lib/apply.js` required the FILE to exist, while a new target is usually a file not there yet.
Now consent on record is enough wherever the host's directory exists (the Cursor branch already
worked this way); without recorded consent `update` still introduces nothing. Case "update
creates the block in a NEW instruction-file target when consent is on record (1.57.0 Pi)" in
`test/apply_test.js`, failing on 1.57.0 with `action: absent`. One consequence, intended: with
consent on record, a host instruction file the operator deleted is re-created by `update`;
the way to decline the block is the opt-out marker, not deleting the file.

## v1.57.0 — four members re-pinned from waves 2–4; Pi is a host

Wave 5 of the integration plan (R30, R32, R33 pins, R37), hub part, and the pins of the
member releases waves 2–4 produced, each certified by three blind readings before it merged:

| Member | Was | Now | What it brings |
|---|---|---|---|
| task-pipeline | 1.92.0 | **1.93.2** | negative self-tests out of the workflow into `test/negatives/`, eight CI shards (≈111 → ≈7 minutes); temp-state hygiene; planned executor handoff through Observatory and a memory nudge; `release.approval` (`checks` / `reviewers`); namespaced execution-packet id. v1.93.0 and v1.93.1 published nothing (their own release gates refused them; see that CHANGELOG) |
| agent-sync | 1.21.7 | **1.22.0** | run id per key; second-repository renew/release; the guard sees Bash writes and `git add && git commit`; a held-too-long notice the model receives; the notion token from the Observatory vault first; a Fabric conformance map |
| agent-stack | 0.26.0 | **0.27.0** | trust by machine (T0/T1/T2, DL-25/DL-26), Fabric jobs and the degraded list, back-links to the Fabric adapter skills, every description ≥ 30 characters under 970 |
| make-skill | 0.30.1 | **0.31.0** | a temp tree outside the residue ledger is refused; back-links; `skill-search` trigger evals (authored, not yet model-run) |

The description reserve ratchet falls 14 → 13 (B-154 closed); the family description total is
recorded at 32501 (from 32635). B-160 closes: task-pipeline now cites `handoff-layers.md`.

- **Pi is a host** (R37). The routing block is written to `~/.pi/agent/AGENTS.md` (or
  `$PI_CODING_AGENT_DIR/AGENTS.md`) through the same writer, `protect()` backup and sentinels as
  `~/.codex/AGENTS.md`, only where `~/.pi/agent` exists; the write guard protects the file, and
  `uninstall` removes the block — both at the default location (with `PI_CODING_AGENT_DIR` set, only
  the write follows it: B-165, the same limit `CODEX_HOME` has). New read-only `npx sshlg-skills hosts` reports Pi's detection,
  its skill roots, where the family's skills are visible to it, and duplicate names across its
  roots (same realpath: harmless; different realpaths: a conflict, named). Nothing is pruned.
  Checks: `test/pi_test.js` (14), including three real runs against a real file with identical hashes.
- **The family description total only falls** (R32). `check_the_family_description_total_only_falls`
  computes the total characters of every family skill description from the pinned members and holds
  it to the `description-total` recorded in `docs/DOCMAP.md`: above fails naming the excess, below
  passes and prints the figure to record. Plants in `test/family_plants_test.py`.
- **The hub board guard has now been watched refusing a member's defect** (R30): a pipe-shifted row
  in `skills/make-skill`'s board fails with the member, line and row id (same suite).

## v1.56.0 — the hooks say less, and `update` finishes the job

Wave 1 of the integration plan (R01-R06; board B-155..B-159), with its two certification fix
rounds and a final polish.
Every number below is printed by a committed script under
`docs/evidence/runs/2026-10-12-wave1/`, run against the pre-wave base `5852c57`; the commands
and their output are in the [wave-1 receipt](docs/evidence/runs/2026-10-12-wave1.md).

- **The routing note names each route once per session** (R01). The prompt hook records the
  routes it printed in the session's turn state; a repeat prints nothing, a new route prints only
  itself, `clear` and `compact` reset the record (their context is gone), `startup` and `resume`
  keep it, a fork is a new session id (`--fork-session`) and so prints its notes again, and a
  system turn neither prints nor records. An unreadable record prints as before; a payload with no
  session id keeps no turn record at all — its note always prints, and it never arms, silences or
  escalates anything for another id-less caller. A facet route printed
  for the first time on a prompt that writes still brings the `task-pipeline` line with it. In a
  scripted 5-session x 12-prompt day (`simulate.js`) the notes went from 45 (20,990 chars) to 30
  (14,335 chars).
- **The "Also speaking at SessionStart" line prints only when the injector set changed** (R02),
  compared with `state.json.injectors` — a machine-wide record — then recorded. Same day: 10 lines
  (1,710 chars) to 1 (171).
- **`update` re-wires a machine that has consented** (R03). One entry of ours in
  `~/.claude/settings.json` is the consent; `update` then refreshes the entries of ours that are
  present, through the same `protect()` backup as `hooks install`, logging each with the field that
  differed (`matcher`, `command`, another field's name, `order`, `added`). An entry removed by
  hand stays removed, and `update` never adds one: a family event a later release introduces
  arrives through `hooks install`, and `update` and its preview name each event not wired here with
  that command. A status line somebody else holds is left alone and blocks nothing. **One rule for
  "our entry is current"** on every path — `hooks install`, `hooks`, `update` and the ConfigChange
  notice judge an entry by the fields this pack writes, so fields the operator added (a `timeout`,
  a `padding`) survive `hooks install` too and are never called stale; `hooks` lists an absent
  entry apart from a stale one, and the session-start notice no longer reports an entry that is
  gone (it looks exactly like one the operator removed). Under `--no-claude` or any `--agent` list
  (none selects the Claude host; `--agent claude` exits 2 — scope to Claude with `--claude-only`)
  it leaves `settings.json`, the runtime copy those hooks execute and the Claude plugin step
  (`claude plugin update`, which an `--agent` list used to run anyway) alone and says
  `skipped: <flag>`; `--dry-run` lists the write as a `hooks-wiring` step. Until now 1.55.1's
  widened `PreToolUse` matcher never reached a machine wired before 1.55.1.
- **Secret remedies resolve the Observatory engine at run time** (R04):
  `"$(project-observatory full-path)/tools/use_secret.py"`, never a checkout path, and the remedy
  says what to do when `project-observatory` is not on PATH (the expression then expands to the
  root of the disk).
- **`state.json` is an interface, and `update` is single-instance** (R05). `schemaVersion: 1`, the
  keys (`updateCheck.at`, `latest`, `ranAt`, `from`, `to`, `ok`, `busyAt`, `reportedRanAt` …) and
  their readers (including Fabric Dashboards) in `docs/working-rules/state-json.md`, checked
  against the code by a test. One writer, `store.writeJson`: temp file, rename, mode 0600, and a
  patch that can be a function of the file at write time, applied under `state.json.lock`, so the
  three writers of `updateCheck` sub-keys cannot erase one another's. The registry probe merges
  into `updateCheck` instead of replacing it, so the idle updater's interval guard survives; the
  idle updater's pre-run stamp clears the previous outcome, so no session reports the last run as
  the one in progress; a held lock is recorded as `busyAt`, never a failure, puts the whole
  previous outcome back and makes the next idle wait ten minutes; the "updated while you were
  away" line is read from the record the updater actually writes, once.
  `~/.sshlg-skills/update.lock`: a live holder on this host makes the second `update` exit **75**
  (EX_TEMPFAIL) naming it, however old — exit 2 stays the usage-error code, and for one release
  the idle updater also reads exit 2 with the `update: refused —` line as busy; a dead pid, or a lock from another host older than 30 minutes, is taken over —
  by renaming the judged lock aside, checking it, and restoring a successor's lock instead of
  deleting it. No signal handlers: Ctrl-C and SIGTERM stop `update` at once, and the next run
  takes the dead holder's lock over. Fabric Dashboards reads every non-zero exit as a failed
  update; the ask to treat 75 as busy is B-163.
- **`UserPromptSubmit` is about 2.5 times faster** (R06). A stem prefilter rejects a trigger whose
  word stems are absent before its regular expression is built: the hook's median went from 204 ms
  to 80 ms on a routed prompt and from 177 ms to 73 ms on an unrouted one (`latency.js`, 10 runs,
  node startup alone 68 ms), with the answers unchanged — 0 differences over 157,485 generated
  prompts (`equivalence.js`), and a test holds the prefilter to every shipped phrase.
- **The routing block says what the hook does.** "Later trigger-bearing prompts still print routing
  notes" stopped being true with R01. The protocol now says, as Claude Code behaviour (the same
  block is written for Codex, Gemini and Cursor, where no prompt hook runs), that any refusal
  phrase drops that prompt's notes and quiets permission-prompt escalation for every route for the
  rest of the session, and that each note prints once per context until `clear` or `compact`.
  `update` rewrites the block in every instruction file it manages, so this sentence arrives with
  it (`routers --dry-run` shows the change first).
- **`test/validate.py` recounts the board's `Open: N` line** (it said 20; twelve were open).
- **Final polish** (no review round; [receipt](docs/evidence/runs/2026-10-12-wave1.md), *Final
  polish*). `config.json` sub-objects (`stash`, `authored`, `routes.external`, `routers`,
  `update`) are edited as a function of the file at write time under `config.json.lock` — four
  parallel writers of 20 distinct stash keys each kept 20 of 80, and now keep 80. The store's
  lock never spins: a stale lock it cannot remove, or a dangling symlink in its place, is waited
  out for 1 s and written past. `hooks remove` keeps another tool's hook that sits inside our
  group. A displacement record parked by an older release with `<Event>:missing` rows says
  nothing and is cleared. The turn record is keyed by the trimmed session id in every hook, and
  an id that sanitises to the shared fallback (`...`, `unknown`) is treated as no id. When
  `update` lists events not wired here it adds that `hooks install` re-adds every removed family
  entry.

## v1.55.3 — agent-stack names who a call is for

Pins agent-stack 0.26.0. `agent-interop`'s gateway reference now describes the on-behalf-of
model: a short token in RFC 8693 shape carries `sub` (the person), `act` (the chain of agents)
and exactly one `aud` (the callee), plus `scope`, an effect ceiling and a grant reference.
One issuer mints these tokens and only ever narrows them on each onward hop. The callee checks
the token offline against a published key set, and calls go direct. Spend is checked with a
separate meter token, and `limit-reached` names the window that ran out. An approval is a
document signed over an RFC 8785 action digest. Fabric's `fabric-delegation/0.1` is the worked
example (B-155).

## v1.55.2 — a whole board runs as waves

Pins task-pipeline 1.92.0: `/task-pipeline waves` takes a whole board to its final
form in passes that each close (walking skeleton first), the grill asks one batch of
questions after closing what the sources answer, and a genuine ambiguity parks a node
as needs-operator instead of stopping the run. The routing block's task-pipeline
paragraph now names the mode — "a whole board runs as `/task-pipeline waves`, never a
parallel cycle" — at 15,906 of the 15,913-character budget.

The description reserve ratchet moves 13 → 14: task-pipeline's description, naming
the mode, stands at 911 of 970 — one character inside the 60 kept for a future
'not for' clause. Its trim is the member's, on its next release (B-154).

## v1.55.1 — update keeps Continue's copies

`update` refreshes every family skill with `skills update <id> --global`, and with
`skills@1.7.2` that re-links every agent the CLI remembers in symlink mode —
Continue included, whose loader skips symlinked skill directories. Measured on
2026-10-11 right after the 1.55.0 update: 13 of 38 family entries in
`~/.continue/skills` had become links and `skill-search` was absent. When the
machine holds family skills there, `update` now reinstalls each member for Continue
with an isolated `--copy` after every refresh; a machine without Continue gets no
such step. Found by the installed-payload verifier, not by a user.

The hygiene guard no longer refuses `skills add … --agent <not Claude>`: an explicit
agent list without Claude cannot write `~/.claude/skills`. Each invocation of a
chain is judged on its own, so a scoped first command cannot excuse an unscoped
second one (B-153).

`check_pins.py` judges a member published to npm by npm alone. It printed
`ok task-pipeline 1.91.1` on 2026-10-11 while that tag's release had been refused and
npm served 1.91.0 — a git tag satisfied it. Tags remain the evidence only for a member
npm has never seen; three self-test cases cover the split.

**MCP tools whose answer is a credential are refused** (from #184).
`PreToolUse` now also reads MCP calls, for a registry of tools whose RESULT carries a
secret by design (`lib/mcpsecrets.js`): the DigitalOcean database, registry, Kubernetes,
Spaces, Functions and vector-database credential tools. On 2026-10-10 one
`db-cluster-list`, asked for names, printed five clusters' admin and user passwords
into a transcript; every one had to be reset and its apps redeployed. The refusal
names the value-free listing and the route that sends a credential to the vault on
stdin. The hook matcher is built from the registry, so no other MCP call spawns the
hook; `db-cluster-get-ca` and tools that only name credentials pass
(`test/mcpsecrets_test.js`, 17 checks).

## v1.55.0 — a small core, and a search as every task's first step

Measured on the operator's machine: Claude Code's skill listing was 274,398
characters against a 30,000 budget, so descriptions dropped least-used first; Codex
removed every description and 220 skills from its model-visible list, `task-pipeline`
among them. `visibility` keeps a core listed — family skills, skills used in the last
60 days, skills the operator's instructions name in backticks — and hides the rest:
Claude `skillOverrides: "user-invocable-only"` (still in the `/` menu), Codex
`enabled = false`. Nothing is deleted; each file is backed up before it is written,
the launcher records what it actually added, and `--revert` removes exactly that — an
entry the operator already had survives it. A Codex config that defines `skills` any
other way (`[[skills.config]]`, dotted keys) is refused rather than edited. Plugin
skills cannot be hidden this way: on the measured machine the listing falls from
~267k to ~107k characters, still above the budget, so descriptions still drop
least-used first — the search step is what reaches the rest.

`toolkit --find "<concept>, …"` searches the whole catalogue by the concepts an agent
read from the request: a name match weighs three, hidden and shared-root skills are
included, and every row carries its SKILL.md path. The routing block's protocol now
opens every task with that step — meaning first, then the search.

The skills CLI pin moves to `skills@1.7.2`: same 79 targets and global flags; Codex
and Pi now install to `~/.agents/skills`. Members re-pinned after their releases, every
new member tag annotated (release workflows now refuse a lightweight tag).
## v1.54.7 — coding-host compatibility and supported install targets

`--all` selects explicit global destinations from the pinned skills CLI snapshot:
76 while Claude uses plugins, 77 with `--no-claude`. Eve, PromptScript and unknown
explicit targets cannot produce a successful global-install plan. Repeated agent
flags accumulate, and snapshot/pin mismatch stops before installation. `agents`
lists every pinned ID and its global/project-only scope without running installers.

Host paths and capability guidance now distinguish shared skill storage from
native plugins, hooks and delegation. Five separately tracked member updates
repair standalone payload links and retain portable fallback procedures; the dated 29-host report
links primary contracts and keeps native discovery separate from model outcomes.
Continue receives an isolated `--copy` invocation, including locked plans: its
verified loader skips symlink skill directories. Other target flags and order
remain stable; upstream may auto-copy singleton neighboring groups.

## v1.54.6 — less router context, accurate YAML auditing

The managed routing block is 25.72% shorter while retaining all14 routes,
refusal phrases, scope boundaries and delivery obligations. Mini App guidance
now distinguishes server-validated raw initData from untrusted initDataUnsafe.
Existing authored wording, outside-block text and backups retain their behavior.

Pins make-skill0.29.1: legal indented plain YAML descriptions are no longer
misreported as missing; unsupported forms report the parser's measurement limit.
Other member pins are unchanged. Installed files and fresh-host behavior are
verified separately from publication.

## v1.54.5 — current context and research admission

- Pin agent-stack 0.25.5: on-demand context admission, current-versus-historical
  evidence, compact retrieval packets and research-to-skill promotion.
- Narrow unscoped benchmark and prompt-improvement claims; repair the member's
  stale contributor instructions against its actual native checks.
- Compact the hub's active instructions and handoff with explicit historical
  boundaries, lossless handoff archive and navigation/integrity checks.
- Installation and source checks remain distinct from live model outcomes.

## v1.54.4 — instruction budget measurement

- Pin agent-stack 0.25.4: agent-harness now includes an on-demand instruction
  cleanup procedure and a read-only checker for explicitly supplied files/imports.
- Distinguish eager instruction imports, skill discovery and on-demand bodies;
  preserve essential requirements and report unresolved inputs as PARTIAL.
- Router text, launcher behavior and authority boundaries are unchanged.

## v1.54.3 — team evaluation and crawl evidence

- Pin agent-stack0.25.3: a reachable team-level evaluation reference for global
  constraints, independent sources, objections, authority provenance, late branches
  and human verification cost. Synthetic cases remain separate from measured outcomes.
- Pin seo-aeo-audit0.26.3: correct robots-prefix matching, locale headers and empty-read
  diagnoses; retain evidence limits across indexing, rendering, canonical and retrieval
  guidance. Status labels and patent descriptions no longer supply universal causes.
- Both published member pins, catalogue versions and README rows move together.
  No launcher runtime or permission behavior changes.

## v1.54.2 — source-scoped search evidence

- **seo-aeo-audit 0.26.1 → 0.26.2.** Retrieval study observations now retain
  their units, sample and conditions. The skill checks current Search Console
  controls and measurement limits, Cloudflare zone configuration, rollout dates
  and regional site-reputation policy against the relevant primary source.
- **agent-sync 1.21.3 → 1.21.4.** Includes the already-published linked-worktree
  merge fix; the target checkout remains untouched and a rejected push keeps its lease.
- The submodule pointers, advertised versions and README rows move together.
  The staged release-set receipt is regenerated; it models staging and rollback,
  and does not certify an already-running agent context.

## v1.54.1 — five members move, and the words they now advertise route

The launcher change of v1.54.0 shipped with the old pins. This release moves the five members
the 2026-10-08 routing and Figma work released, and closes what their new descriptions opened.

- **Pins:** sheleg-design 1.63.0 → **1.64.0**, super-ux 0.58.3 → **0.59.0**, task-pipeline
  1.89.1 → **1.90.0**, sheleg-dev 0.13.0 → **0.13.1**, telegram-dev 0.2.1 → **0.2.2** —
  `skills.json`, the submodule pointers and the README rows together.
- **The advertised words reach their routes.** sheleg-design now advertises «админка» and
  «макеты», copywriting "App Store description" / «описание для App Store»; the completeness
  fixture refused all four until `lib/triggers.js` carried them.
- **`PENDING` loses «макет»:** super-ux 0.59.0 advertises it, and a stale excuse fails the
  fixture by design. «баг» stays pending: task-pipeline 1.90.0 added "bug", not «баг».
- **The description reserve ratchet 12 → 13.** sheleg-design spent its description on the
  routing words the audit asked for (964 of 970); the trim is that member's to make.
- **`docs/evidence/acceptance/ctx-04.06.json`** re-emitted for the new pin set.

## v1.54.0 — the hook names the chain, reads word forms, and takes routes you declare

A routing audit on 2026-10-08 typed twelve ordinary tasks at the installed 1.53.0, and six of
the Russian ones printed no routing line at all — so the `PreToolUse` escalation, which acts
only on routes the prompt hook recorded, had nothing to act on either. No pin moves. The
twelve tasks, their English variants and eight boundary controls are now a gate
(`test/hook_routing_eval_test.js`, `test/evals/hook-routing.json`), and the harness is
watched refusing three planted defects.

- **Word forms.** A three-letter Cyrillic noun inflects (`бот` reaches «бота», `баг` «бага»);
  a declared Cyrillic brand stem also matches its Latin spelling inside Russian text, so
  «добавь Telegram-бота» reaches `telegram-dev`; a Latin word cut at `-ion` regains its
  plural ("animations"). A route may declare **objects** — nouns that route only behind an
  action verb: «сделай дашборд в админке», «исправь баг», «напиши описание для App Store»,
  "improve the animations" route, while «открой дашборд графаны» and «баг воспроизводится
  редко» stay silent. New triggers: `fix` (task-pipeline), `figma`/`фигма`
  (sheleg-design), `оплата`/`payment` (sheleg-dev), `макет` (super-ux).
- **The chain, not its facets.** When a subject route matched and `classify()` says the
  prompt writes, the task-pipeline line is printed too. «сделай редизайн лендинга» used to
  get the visual and copy lines and nothing about delivery. A question, an explanation and
  an audit stay facets — «проверь дизайн лендинга» names `sheleg-design` alone.
- **Routes you declare.** `npx sshlg-skills config set routes.external.<name>.triggers "…"`
  records a route for a skill outside the family in `~/.sshlg-skills/config.json`. The
  prompt hook prints it, the `PreToolUse` escalation can name it, `conflicts` flags foreign
  skills on its ground, and `toolkit --for` ranks its skill first. A declaration that could
  never work — a family router's name, a trigger inside a refusal phrase, a question phrase
  — is refused with the reason and nothing is written. This package ships only the neutral
  `example-media`; which media skill a machine uses is that machine's fact.
- **`injectors` reads MCP server instructions.** Declarations from `~/.claude.json` (global
  and every project scope) and enabled plugins' `.mcp.json`, and the text Claude Code
  recorded as delivered (`mcp_instructions_delta` in the newest session transcript).
  Routing language — "whenever", "MANDATORY", "even if … isn't named", "use this server
  for any", "always use", "prefer this over" — is listed as a candidate, never an offender.
  Read-only, held to it by a fixture that hashes a HOME before and after; it starts no
  server. A server with no delivered record is reported as not read, not as clean.
- **`toolkit --for` never prints NOTHING for a task the hook routes.** Its shortlist starts
  from `triggers.match()` (one seed per source skill whose words matched, declared routes
  first, a seed not installed here says so), and a word a family trigger carries is never
  dropped as non-discriminating. The six audit tasks that printed NOTHING now lead with the
  routed skill.
- **`xr-dev` and `web3d-dev` get router paragraphs**, hook routes and refusal phrases
  ("no xr" / «без xr», "no web3d" / «без web3d»). They sat in the map table with no rule
  saying when to reach for them; the README's router table already listed both while the
  registry held twelve. `routers --update` adds them and keeps an operator's `authored`
  wording for every other router — run three times against a real file, the hashes agree.
  Neither member's own gate calls `test/advertised_check.js` yet, so `npm run test:plants`
  names both in `AWAITING_MEMBER_GATE` instead of planting a refusal they cannot make.
- **Pending advertisements are declared, once.** `PENDING` in `lib/triggers.js` names the two
  words a member does not advertise yet and the member change each waits on: «макет»
  (super-ux `ux-flows`) and «баг» (task-pipeline). The soundness fixture and
  `test/advertised_check.js` both read it; an excuse whose word has arrived fails as stale.

## v1.53.1 — copywriting is reached by "video hook", and the declaration that excused "hook" goes

The pin moves to **super-ux 0.58.3**, which narrows the advertised trigger from the bare
"hook" / «хук» to "video hook" / «хук ролика». The selector now routes both phrases to
`copywriting`, and the two `EXCUSED` entries in `test/triggers_test.js` — which stated the bare
word unreachable because it would take every git hook and Claude Code hook — are removed in the
same change, as their own text said they would be.

## v1.53.0 — a visual floor, a director record and a look the gates actually read

The pins move as a set: **sheleg-design 1.63.0**, **super-ux 0.58.2**, **task-pipeline 1.89.1**.
Together they turn the family's design doctrine from prose into checks:

- **sheleg-design 1.61.3 → 1.63.0.** Every borrowed rule names its source; a catalogue of 49
  visual markers with `npx sheleg-design-skill --lint <dir>` (S1 findings fail, waivers need a
  reason); the director record as a file with `--check-record`; an Apple Design Awards-derived
  rubric R1–R25 stated as derived; a mandatory reference sweep for new and redesigned brand
  surfaces; the bundle's own kits now pass its floor in CI.
- **super-ux 0.56.3 → 0.58.2.** Short video, hooks and captions in `copywriting` (B044–B046,
  B066); the look decided before the frames and approved on a critique; one Figma file per
  surface; `visual-drift` in `ux-audit`; screens declare states and axes (a warning on existing
  files, a gate once `<!-- screens-format: 2 -->` is added); store limits read from each store's
  own page.
- **task-pipeline 1.87.1 → 1.89.1.** A surface class at intake picks the gate profile; the
  stage-3 visual track is checked by the director record's fields; the visual half of the
  browser look (state × axes contact sheet, linter, Figma and baseline diff) gates flagship,
  product and ad surfaces; a fourth blind reading, `verifier-visual`; review rounds counted.
  1.89.0 was refused by its own release check and never published; 1.89.1 is the same payload
  with that declared.

The umbrella's own changes in this release:

- **`copywriting` answers «reel script» and «сценарий рилса»,** the short-video phrases
  super-ux 0.57.0 advertises. The bare "hook" / «хук» it also advertises is declared, not
  routed: as a trigger it would take every git hook and Claude Code hook; the member release
  that narrows it to "video hook" removes the declaration.

- **`pack design` gains three lanes `sheleg-design` owns, each one a file the router already
  ships.** `references` — the sweep of shipped products, printed as the Refero, Lazyweb and
  Mobbin MCP servers its DESIGN_SYNC_BRIDGE §4 names (a lane can now say what serves it
  when no entry does). `critique` — what is wrong with a render, with `design-critique`
  from `anthropics/knowledge-work-plugins` as a tool, caveated as never a second entry
  point. `visual-qa` — what it looks like across states × viewport, theme, text size and
  locale, the axes of sheleg-design's VISUAL_REVIEW capture record.
- **`verify` now asks only whether it works in a browser.** Its default stays
  `webapp-testing`; `break-ui` moves to `visual-qa` (long names and non-Latin text are the
  text and locale axes), and a `chrome-devtools` entry joins it for screenshots per
  viewport and colour scheme. The modes name the new lanes: a new design enters at
  `references`, a redesign measures `verify + visual-qa + a11y` first, an audit runs
  `a11y → verify → visual-qa → speed`.
- **The `a11y` default is `a11y-debugging`** (`ChromeDevTools/chrome-devtools-mcp`): it
  measures the rendered page — Lighthouse, the accessibility tree, Chrome's own issues —
  where `accesslint`, the previous default, was not installed on the machine the audit
  measured. `accessibility-review` (knowledge-work-plugins) covers the stage with nothing
  rendered yet; `accesslint` stays an option. The lane stays DELEGATED, owner null.
- **Presence can exclude a same-named skill.** `design-ops@designer-skills` ships its own
  `design-critique`; an entry's `excludeProviders` keeps that copy from answering *you have
  it* for a different skill.
- **Surfaces re-measured against their live MCP schemas.** Pencil: its refusal waited for
  `.pen` to expose variables, and `get_variables` now does — it is a reader where a design
  already lives in `.pen`, still refused as a second editor because nothing writes code
  tokens back. New rows: `lazyweb_compare_image` (taken into references; the screenshot is
  uploaded), `lazyweb_generate_mockup` (deprecated upstream, and a raster carries no
  tokens), `lazyweb_propose_ui_changes` (a flow diagram — `super-ux`'s ground), Figma
  motion (a reader for the motion lane, not its source). `refero-design` is declined: its
  description names itself the primary skill for all design work and forbids others as "a
  parallel design authority" — a second entry point written to win.
- **`conflicts` sees the surface builders.** `sheleg-design`'s lexicon gains `landing`,
  `website`, `frontend`, `theme`, `mockup`, `aesthetic`, `ui design`, so
  `higgsfield-websites`, `web-artifacts-builder` and `theme-factory` register — fixtured on
  their real descriptions, with an unrelated real skill as the control. Measured on the
  machine the audit ran on: 606 skills, landings on this router 54 → 68, four of the new
  ones off-subject and stated as such beside the terms.

## v1.52.6 — display-copy rules reach semantic source checks

- Pin sheleg-design 1.61.2: visual review reads actual headings, fragments,
  captions and labels against project policy; meaningful punctuation and normal
  prose are preserved. The empty-state kit example now follows the title rule.
- Pin super-ux 0.56.3: semantic HTML/Markdown title checks, required selective
  B063 gating, non-empty source coverage and the advertised brace globs. Main,
  Cursor and command instructions agree on policy and actual linter paths.
- The root-cause report records old literal expectations, flat projections,
  baseline/candidate plants and member/package evidence; machine installation
  is verified separately after publication.
  Deterministic scanner checks are not a model-outcome evaluation.

## v1.52.5 — agent-sync 1.21.3: one key, one name

The pin moves to agent-sync 1.21.3. Under `leaseBackend: "git"` a lease key with a dot was
reported and released under a name nothing had been taken under: the ref kept the dot, the
local note slugged it to `-`, and `held()` reported the note — so `release --held` printed
`released T-1-2` while `refs/agent-sync/leases/T-1.2` stayed on the remote. That is how
`SK-AGENT-SYNC-1.21.2` outlived its release in this repository. Now the ref and the note
share one injective name, keys that cannot travel unchanged are refused at `acquire`,
`release` says `released` only after re-reading the remote, and leases 1.21.2 left behind
stay exclusive and releasable. Upstream: ssheleg/agent-sync#25, #26.

## v1.52.4 — agent-sync 1.21.2: the guard asks the repository that owns the write

The pin moves to agent-sync 1.21.2. Its `PreToolUse` guard decided whether coordination
was on from the SESSION's project and then checked a different repository: a configured
session's `git -C <repo> commit` into a repository with no `.claude/agent-sync.json` was
blocked (the coordinator there exits 2 for "no config", read as "no lease"), an edit in
another repository was judged by the session's `guardedFiles`, and a session rooted in an
unconfigured project guarded nothing anywhere. The repository that owns the write — the
edited file's git toplevel, or the repository a commit targets — now decides, from its own
config and its own leases. Upstream: ssheleg/agent-sync#24.

## v1.52.3 — agent-sync 1.21.1: registers on a local record plane

The pin moves to agent-sync 1.21.1. Its `check` refused every `idRegisters` entry on
`backend: "fs"` + `leaseBackend: "git"` — the shape this repository runs — although
`reserve` allocated those ids race-free through `refs/agent-sync/ids/*` at the remote, so
repositories with a local journal took numbers by hand. One predicate now answers for
`reserve`, `release_id`, `check` and the generated snapshot; `fs` + a local lease and a git
lease pointed at a missing remote are still refused, and a missing remote is named instead
of reading as "held by another run" or "another allocator is racing".

## v1.52.2 — web3d-dev on npm

The eleventh member is on npm: the owner's first publish and trusted publishing, then 0.1.2
published by its tag alone with provenance. The pin moves to 0.1.2 and `npmPublished: false`
comes off, so the catalogue and site show the npm install again. 0.1.2 also adds, to every
skill, the rule that a host with no tools gets commands and code — never their results.

## v1.52.1 — update installs the member it has never seen

The day `web3d-dev` joined, `update` ended `FAILED 2 of 71 steps`: it refreshed every
member's Claude plugin with `marketplace update` + `plugin update`, and both fail for a
member this machine has never seen. Its skills-CLI half had already reconciled — it adds
what is missing — so one channel delivered the new member and the other reported it red.

`plan.pluginUpdatePlan` now reconciles the plugin channel the same way: an unknown
marketplace is added, an uninstalled plugin is installed, everything else is refreshed as
before. Registries that cannot be read keep the refresh-only plan rather than writing the
operator's files on a guess. The dry-run receipt and the real run read the same function.
Four fixtures in `test/plan_test.js`, red before the change.

## v1.52.0 — web3d-dev joins as the eleventh member

Realtime 3D on the web had no owner: `sheleg-design` owns one particle pattern for landing
heroes, `xr-dev` owns the Quest product, and three.js on WebGPU, the glTF asset pipeline and
character animation fell between them. `web3d-dev` 0.1.1 takes that ground in three skills —
`web3d-runtime` (renderer, fallback, TSL, compute, profiling, R3F on WebGPU), `web3d-assets`
(the glTF pipeline, budgets, loaders, sourcing and licences, and Asset Foundry when a machine
runs it) and `web3d-animation` (a two-sided animation protocol with a shared clip canon).
Every fact is pinned to three@0.186.1, and the member's gate checks each code block against a
snapshot of that release's exports.

- The neighbours name it at the boundary: `sheleg-design` 1.61.1 (the WebGL line of *When
  to Use*) and `xr-dev` 0.3.2 (`quest-webxr`'s `NOT for`).
- The member is listed with `npmPublished: false`: its first npm publish needs the owner's
  two-factor challenge before trusted publishing can be configured. GitHub, plugin and
  skills-CLI installs work now.
- The joining surfaced one rule the member had missed: a committed `.claude/agent-sync.json`,
  which this repository requires of every member (0.1.1 adds it).

## v1.51.2 — the SessionEnd budget no host gave

Codex 0.157 printed two warnings at every session start: `clamping SessionEnd hook
timeout to 3s` for agent-sync (declared 20 s) and task-pipeline (declared 10 s). Neither
number was honoured by any host. Claude Code sizes its SessionEnd wait from the largest
handler timeout, and Codex clamps it to 3 s. The set moves with both fixes, and this
repository gains the guard that keeps the class out of every member.

- **agent-sync 1.21.0.** SessionEnd declares 3 s. `release --held` frees every lease in
  one process. On stock macOS the `run_limited` fallback watchdog had held the caller's
  pipe for its whole limit, so session-end took 10.4 s for three leases.
- **task-pipeline 1.87.1.** SessionEnd declares 3 s, and the validator reads the plugin's
  own hooks file for the first time. `validate.yml` gets back 6.4 kB under GitHub's limit,
  and the dormancy guard now follows a step into the plant script it calls.
- **`check_member_hooks_fit_every_host`** reads each member's `hooks.json` at its pin and
  refuses a SessionEnd timeout above 3 s. It was watched red on the previous pins. The new
  negative step plants a 20.

## v1.51.1 — 2026-09-21

- Pin xr-dev 0.3.1 with GitHub OIDC npm releases and maintainer release/recovery instructions.
- Mark @ssheleg/xr-dev available on npm after its first publication; restore the catalog npm link and remove the pending-publication notice.

## v1.51.0 — 2026-09-21

- Ship xr-dev 0.3.0 in the family: quest-lifecycle connects platform discovery, immersive design, development, publication and operation with stage owners and evidence gates.
- Refresh the XR catalog and generated website descriptions; expose the lifecycle entry and guide. Remove stale fixed Spatial budgets and unsupported companion promises.
- Keep existing skill identifiers and installation channels. The added lifecycle skill is opt-in through task selection; a single engine bug stays with its specialist.
- Record source research, planning evaluation limitations and coordinated Git/npm/site verification in the XR lifecycle handoff.
- Show an explicit GitHub installation fallback while xr-dev npm publication awaits authorization; the package identity stays declared and a site regression rejects a dead registry link.


## v1.50.0 — 2026-09-21

The family now presents its role inside the ssheleg harness: routing, scoped work, verification, handoff and optional Project Observatory. A new architecture page connects all member pages without changing install identifiers or silently installing Observatory. The agent-stack pin moves to 0.25.2 with ECC-informed installation ownership, bounded hook, resume and evaluation contracts.

The public site keeps its existing design, adds a dedicated harness route and distinguishes the host runtime from the working method. Counts come from the current manifest; the social preview and machine-readable map follow the same narrative. Verification: repository suite, site link/version checks and desktop/mobile browser walkthrough.

## v1.49.2 — xr-dev 0.2.1: the Kotlin lane

The tenth member gains `quest-spatial`. Meta Spatial SDK is how an Android team
reaches Horizon OS, and the pack had nothing to say about it — not whether the
lane is right, not the toolchain it demands, and not the numbers that decide an
architecture before anyone writes a system: three video panels before the frame
rate dips, two activity-based ones, 2,000 entity operations per tick, ~1,000
scene-graph entities.

## v1.49.1 — the launcher was still counting to nine

v1.49.0 added the tenth member and its own output kept saying "all nine
together" — in the update notice, in the session-start line, and in three
docstrings. The number was typed in places where nothing can compute it, so the
honest fix is to stop saying it: the packs move together, however many there
are. One test pinned the old wording and now pins the new promise instead.

## v1.49.0 — a tenth member: XR

`xr-dev` joins the family, pinned at v0.1.3: five skills for Meta Quest and
Horizon OS, split by the question rather than the tool. `quest-native` owns the
native OpenXR lane, `quest-perf` the frame budget and the GPU% figure that reads
low exactly when an app is GPU-bound, `quest-tooling` the metavr CLI and the
machine hygiene that keeps a skill install out of a product repository,
`quest-store` the four release channels and 80 VRCs generated from Meta's own
page, `quest-webxr` the browser lane through to Digital Asset Links.

Meta publishes 29 task skills of its own and twelve are Unity-specific; the new
member routes to them rather than restating them, which is why the family gains
a domain pack and not a second opinion.

Two counts stopped being typed in this release. `ctx-04.06` asserted "9 members"
in a string and in a label, so a tenth member turned a green pipeline red while
saying nothing about the pipeline; both now derive from `member_pins()`. And
`docs/DOCMAP.md` claimed three members carry their own `CLAUDE.md` — a figure
from 2026-08-16 that had been wrong since `telegram-dev` grew one. Re-counted:
five of ten.

## v1.48.4 — the recovery store broke the command it protects

`npx sshlg-skills@latest update` on v1.48.3 died mid-run:

```
Error: EEXIST: file already exists, symlink '../../.agents/skills/vision'
    -> '/Users/sshlg/.claude/skills-quarantine/vision'
    at Object.capture (lib/quarantine.js:47)
    at pruneClaudeShadows (bin/sshlg-skills.js:242)
```

The quarantine store is keyed by skill id and `capture` wrote its entry blind, so a
SECOND run over the same id threw. The throw escaped `pruneClaudeShadows`, and that
function runs **after** the skills CLI has created the plain copies and **before**
anything prunes them — so the command exited leaving **20 shadowed plugins** on this
machine and nine plugins un-updated. Worse than the state it started in, from the
mechanism whose whole job is recoverability. Measured 2026-09-14 against a quarantine
written 2026-09-10.

- **`rollPrevious()`** moves a previous run's store to `archive/<its stamp>/`, manifest
  included, before the first capture. Rolled rather than overwritten, because a previous
  entry may be the only copy of a plain skill somebody edited — the fixture holds both
  sets of bytes and checks each.
- **`capture` clears its own destination** before writing. After the roll, anything at
  that id belongs to this run.
- `restore` is untouched: it still reads the live `manifest.json`.
- **`test/quarantine_test.js`** — 7 fixtures, including the second capture that used to
  throw, a roll that keeps the archived bytes, and a capture that cannot be verified
  returning `null` rather than authorising a delete.

The operator's machine was repaired by hand in the same session: 20 shadow symlinks
removed, all nine plugins updated to the versions v1.48.3 pinned.

## v1.48.3 — the hook key nobody read, in three repositories at once

Claude Code 2.1.270 prints `agent-sync: hooks.json: unknown key "if" in
hooks.PreToolUse[1] ignored` at every session start. Read out of the binary's hook
schema: a matcher group is `{matcher, hooks}` and nothing else; `if` exists on a command
handler only. The key had sat beside `matcher` since agent-sync 0.1.0 — declared, never
evaluated — and `claude plugin validate --strict` passes the defective file in all nine
members. Only a repository gate can catch the class before a session start.

- **agent-sync → 1.20.1.** The key is removed rather than moved: `guard.sh` narrows to a
  commit with its own parser, and a handler-level `if` would skip `git -C`, env-prefixed
  and compound commits. Its validator now refuses any hook key outside the schema, with a
  plant that puts the old file back.
- **task-pipeline → 1.86.2.** The same shape sat in the one template that skill exports
  into consumer projects' `settings.json`, so the docs gate ran on EVERY Bash call there.
  Moved onto the handler, doctrine corrected in both `hooks.md` copies, regression in
  `test/audit_regressions/` — not a workflow step, because `validate.yml` is 59 bytes
  under GitHub's 512,000-byte ceiling (#91).
- **`injectors` cited a hooks.json two releases stale.** `readRegistry` took the first
  cache directory `readdirSync` yielded, which was `1.18.6` while `1.20.0` ran. It reads
  the version `installed_plugins.json` names first, then newest semver; five fixtures.
- **The plan itself, and the nine releases it produced.** Thirteen tasks, ten done in
  one pass: the hook key in three repositories (agent-sync 1.20.2, task-pipeline 1.86.3,
  make-skill 0.29.0 — the last one closing the CLASS, since its auditor is the only gate
  covering all nine members), four unreachable reference files made reachable
  (sheleg-design 1.61.0), a contract that pointed into a sibling skill (super-ux 0.56.1),
  the money gate's degradation written in all seven bodies where one had it (sheleg-dev
  0.13.0), and — three times over — **a body budget that was ESTIMATED rather than
  measured**. That last one is the finding worth naming: `seo-aeo-audit`'s board row B-27
  asked for a split for a month over a body the tokenizer puts 315 tokens inside the
  budget; `agent-stack` reported two skills past the working limit with 300+ tokens of
  headroom each. make-skill v0.28.0 had fixed exactly this in the family's CI auditor and
  three member validators kept the divisor.
- **The coordination plane was swept, not just reported.** 161 lease refs on this
  remote from two runs that ended five days earlier, plus 10 local locks — and until
  v1.20.2 no command could clear any of them: `reap` refused correctly (a dead run's ref
  is foreign) and `--i-own-this`, the one path a person has, walked the local directory
  only. Fixed, then executed: `residue` now reads *no lease refs on the remote — swept
  and empty, not unread*, and `status` reads *expired locks: none*.
- **A plan with packets.** `docs/evidence/audits/2026-09-13-family-hooks/plan.md` —
  the audit (ten gates, four read-only auditors over 28 skills, 1,104 doc addresses) and
  thirteen tasks, each carrying enough context for an agent that never saw the session,
  with the model-routing table the operator asked for (Fable high plans, Opus executes).
  `docs/HANDOFF.md` points at it.

## v1.48.2 — the update surface that could not run where it runs

v1.48.0 shipped the set-update surface the operator asked for. **None of it ever
ran on a real machine** — not the session-start notice, not the detached probe,
not the unattended update at idle — and nothing said so.

The receipt is one file with two keys. `~/.sshlg-skills/state.json` on this
machine holds `inbound`, written by the handoff block of the same hook in the
same release, and holds **no `updateCheck` key at all**. Same hook, same session,
two blocks: the one that reached for `package.json` produced nothing, the one
that did not produced state.

`lib/updaterun.js` opens by asking which version is running:
`require('../package.json')`. From the package that resolves. From the **runtime**
— `~/.sshlg-skills/runtime/`, the copy the wired hooks actually execute — it
resolved to nothing, because the runtime is a copy of `hooks/` and `lib/` plus
`skills.json`, and carries no manifest. So the module threw at load, and hooks
fail silent by design: the feature was an absence, not an error. Measured against
the wired runtime on this machine, 2026-09-10: 21 relative requires, 1 dangling,
and the one was the new feature.

Three entry points read that manifest — `hooks/session-start.js` for the notice
and the probe, `hooks/notification.js` for the idle run, `lib/updaterun.js` for
the version it reached — so one missing file took the whole feature.

Three changes, because the bug had three layers:

- **The runtime carries `package.json`.** The version is now readable where the
  code runs, and it is the right version — the generation whose modules are
  executing, not whichever package a probe happens to reach. It is inert as a
  manifest: no `type` field, so CommonJS stays CommonJS, and no dependencies.
- **Unknown stopped posing as unchanged.** When the version could not be read the
  old code recorded `to = from`, which reads as "the set did not move" — and the
  session-start line is silent on that. An update that DID move the set therefore
  told the operator nothing, and the session kept running the copy it started
  with. A succeeded run with an unreadable version now says so, and still asks for
  the restart, which is the part anyone acts on.
- **A guard that would have caught it.** `test/runtime_closure_test.js` syncs the
  package into a temp runtime and refuses any relative `require` that does not
  resolve inside it. Watched failing without the fix, naming exactly the one
  module.

The guard's own first draft had this repository's oldest defect: it read a require
NAMED in a comment as a require, and reported `lib/runtime.js` on the strength of
a sentence explaining this very bug. It reads what would RUN now — string
literals kept, comments stripped — with a fixture holding both halves in one file,
because a scanner that reported neither would pass a test that only asserted the
comment is ignored.

## v1.48.1 — the launcher stops contradicting its own setting

v1.48.0 made the set update itself and left the launcher printing "Auto-update is
OFF for these packs on purpose" — while `config list` said `update.auto on`. The
tool told the operator the opposite of what it does, and a fixture held the false
sentence in place. Caught by reading the launcher's own output back after the
release.

The paragraph describes the ACTUAL state now, in both directions, and the reason
survives in both because it never changed: all nine move together, never one on
its own clock, which is why there is one command and no member argument.

The fixture that guarded the old wording now guards the thing that was always the
point — that whatever the state, the notice says WHY — and asserts the two states
share no sentence, because a sentence true of both would make one of them a lie.

## v1.48.0 — the set keeps itself current, and a handoff gets read

Two surfaces at session start, both answering a question the operator asked, and
both silent when there is nothing to say. The common case costs what it always
did — 113 tokens, the routing note alone.

**The set keeps itself current.** Claude Code's `autoUpdate` flag is
PER-MARKETPLACE and this family ships nine, so enabling it moves each member on
its own clock and the machine drifts into a combination nobody tested. Instead:
one line when a newer SET is out, and — because the packs are improved
continuously and a machine standing still runs doctrine with known-fixed errors
in it — an unattended update at `idle_prompt`, on by default,
`config set update.auto off` to stop it.

Timing decided the design. Skills load AT session start, so an update landing
there reaches the operator only NEXT session anyway; idle costs nothing and
delivers the same. Session start never waits on a network: the hooks read a
cache, and a stale stamp spawns a DETACHED probe. A failure stamps the time and
no version, so a machine behind a proxy backs off instead of retrying forever.

**A handoff gets read.** The write side was already built — `retro.publish`,
`repository-handoff.md`, "the pile is the queue" — and every sentence of it
addressed the agent that WRITES. Four pull requests titled "cross-agent handoff"
sat open THREE DAYS across four members; they were found because an unrelated
task happened to enumerate open pull requests. Now the session names what is
waiting in the repository it is in, and `docs/working-rules/cross-repo-handoff.md`
states both roles: which artifact to file where, the `handoff` label, the five
things a receiving agent cannot proceed without — and that a handoff is a CLAIM
to verify against the tree, not an instruction.

The inbound cache is keyed BY REPOSITORY. One global stamp would have meant work
in nine repositories, one of them ever checked, and eight reported quiet on its
evidence.

## v1.47.1 — the pin follows the release, not the tag

`v1.47.0` pinned `task-pipeline` at `v1.86.0`, which was the newest TAG and
never became a release: its own `release.yml` refused the tag's tree over an
undeclared run stamp, so the tag existed while the GitHub release and the npm
version did not. A pin to a tag nothing published is a promise nothing can keep
— the same rule that correctly held this pin at 1.85.2 until a release landed,
applied and then broken in one day by reading "newest tag" for "newest release".

Now pinned at `v1.86.1`, verified as all three claims: tag `b3770b1`, GitHub
release `v1.86.1`, npm `task-pipeline-skill@1.86.1`.

## v1.47.0 — the family's audit closes, and every pin moves at once

Nine members released, four handoff branches integrated, one issue closed, and
the whole family re-pinned. What each member fixed is in its own CHANGELOG; what
belongs here is what the umbrella learned holding them together.

**Every pin moves, in all three of its homes.**

  super-ux        0.56.0
  task-pipeline   1.86.0
  agent-sync      1.20.0
  make-skill      0.28.0
  sheleg-design   1.60.2
  seo-aeo-audit   0.26.0
  sheleg-dev      0.12.0
  agent-stack     0.24.2
  telegram-dev    0.2.0

**The lagging-ledger ratchet drops 1 → 0.** The release wave shipped two members
whose evidence ledger still named the previous version — their own gates do not
demand a section, this one does. Both caught up in their own patch releases, and
then the guard REFUSED THE TREE until the smaller number was written down: *"lower
it to 0 in test/validate.py, in the same change that earned it, so the next reader
inherits the smaller number"*. A ratchet that also fails below its floor is the
only kind that means anything.

**The first catch-up patch shipped still lagging.** The release script wrote the
ledger section and THEN bumped the version, so the section named the version
being replaced and the lag survived its own fix. Only a re-run of the pin dry-run
caught it. Bump first, then write the section — the rule now lives in the script.

**CTX-04.06's acceptance receipt refused to be stale**, twice: *"receipt disagrees
with a fresh staging run (pins moved under it)"*. Regenerated from the new state
each time, never edited into agreement.

**The house skill audit now MEASURES the token budget instead of estimating it.**
The pinned auditor ran with no tokenizer on the runner, fell back to chars/3.9
and issued a token verdict from it — gapping seven family skills that are all
inside the working limit when actually measured. That is the defect the auditor's
own doctrine names. Every member's CI installs tiktoken now and pins
make-skill@5ca5c36.

**The way back exists now.** `install` had no reverse, and clearing an agent's
skill store had no recoverable path — the operator's own audit said so, in so
many words. Four commands close it, and every decision they take lives in a
pure module (`lib/skillstore.js`), fixtured without a HOME:

- `uninstall [--no-claude] [--dry-run]` — the reverse of `install`: the
  family's 28 skill ids out of every discovered agent channel
  (provenance-checked — a symlink resolving into the family or a lock row
  naming `ssheleg/*` removes; a foreign skill that merely shares a name is
  reported and KEPT), the Claude plugins and their marketplaces, the managed
  routing block through the same backup-first `protect()` as every
  operator-file write (`lib/routers.js` grew `removeBlock`: bytes outside the
  sentinels byte-for-byte, half a block never guessed at), the Cursor rules
  file, the hooks, and the removed ids out of `~/.agents/.skill-lock.json`
  (copy kept beside it). The dry run renders the SAME arrays the real run
  walks (the UP-02 rule).
- `backup` — one `tar.gz` of ALL skills of ALL agents, relative to `$HOME`,
  symlinks preserved as symlinks, manifest beside it, verified against the
  archive's OWN listing (20187/20187 on the machine it was built on).
- `wipe [--dry-run]` — backup, verify, and only then remove: **a wipe whose
  backup could not be taken and verified does not run** (`wipeGate`), the
  copy-first rule the operator files live under, held for the skill stores.
- `restore [<archive>]` — newest by default, counts verified back against the
  manifest, every short channel named.

`test/skillstore_test.js`: 9 checks — the pure rules plus an end-to-end
backup → wipe → restore round-trip in a temp HOME (symlinks come back as
symlinks, not copies — the shadow trap our own restore must not recreate) and
an uninstall that keeps the stranger, strips the block and spares the prose.

## v1.46.1 — the annotated-tag rule, paid once by the run that shipped everything else

**v1.46.0 is a burned tag** — the wave's fourth, and this repository's own lesson:
`B-93`'s gate demands an ANNOTATED tag object because a lightweight one makes
`git describe` and `git submodule status` name the previous release, the remedy is
`scripts/tag.sh`, and the gate printed exactly that while refusing to publish.
The tag was cut with bare `git tag` anyway, and the remote — correctly — refuses
to delete what it holds. Nothing shipped under v1.46.0; this version is the same
tree, tagged by the script whose existence is the rule.

## v1.46.0 — the audit wave: eight members move, the block loses a fifth of its weight, and a system turn stops being a person

The 2026-09-06 family audit (wave `AUDIT-WAVE-0906`) produced 24 findings; this
release carries the umbrella's share and the eight re-pins that ship the members'.

**Routing.**
- **A system-generated turn neither routes nor spends the session opt-out**
  (`lib/triggers.js` — `isSystemTurn`). The harness fires `UserPromptSubmit` for
  background-task notifications too, and every agent-completion notice in one
  session was "routed" off its own body text; worse, a notification QUOTING a
  refusal phrase would have silenced the session with nobody saying it. Fixtured
  in `triggers_test.js` and end-to-end as a process, with the control prompt
  asserted to still route.
- **make-skill gains the audit vocabulary the router text always promised**:
  `skill audit` / «аудит скилов» route now (B-80's shape, caught live — an
  operator asked for «аудит скилов» and the hook named only `task-pipeline`).
  Paired with make-skill 0.27.1, whose description advertises both; neither half
  ships alone — the completeness and soundness fixtures refuse either.
- **The toolkit shortlist survives inflection** (`lib/toolkit.js` — `termHit`,
  `ё`-folding): the family's own audit query, in Russian, matched NOTHING out of
  530 skills because every noun arrived declined («скилов» vs the advertised
  «скилл»). A progressive prefix — strip up to three trailing letters, floor
  four — closes both alphabets ("skills" now reaches "skill" too), with `FLOOR`
  and the spread filter eating what the loosened match admits.
- **The router registry drops a third of its weight** (`lib/routers-registry.js`,
  `lib/routers.js`): the per-router flavour codas and the triplicated boundary
  prose are gone; every NOT-list, boundary heading, refusal phrase and place
  sentence survives verbatim. Measured before shipping — `test/evals/RESULTS.md`
  2026-09-06: recall equal-or-better on 13 probes (one +1/3, one exact-name),
  silence −1/3 on one probe, both arms leaking identically on another — a wash
  on routing, where the 2026-08-31 trims were refused for routing strictly
  wider. **Three figures, because they answer different questions:** the eval
  ARM measured 14,876 → 8,464 bytes (−43%) and is what the recall numbers are
  about; what SHIPS is that arm plus the boundary headings and place sentences
  `router_texts_test.js` mandates — registry texts 14,853 → 11,878 (−20%) — and
  the whole managed block in an operator's file, map, protocol and table
  included, went 23,494 → 18,570 (−21%). Outside the sentinels the file is
  byte-identical, 30 of the parser's 31 refusal phrases appear in the rendered
  block (the absent «как есть» is a never-advertised legacy alias, unchanged
  from before), and three consecutive `routers --update` runs hash the same. The PROTOCOL section now also states plainly that a refusal
  phrase silences the hook for the REST OF THE SESSION — the mechanism
  `lib/routegate.js` always had, which the block never admitted.

**Guards.**
- **`plugin.json` and the marketplace entry must ship ONE description**
  (`test/validate.py` — `check_shipped_descriptions_agree_across_manifests`).
  Versions moved under four guards; descriptions under none, and task-pipeline
  v1.85.0 shipped "auto/judgment/manual" beside "auto/manual". Watched failing
  on that live drift before the member fixed it. A deliberate split is declared
  with its reason — three are (agent-sync's is recorded in the member as row
  AW-0906-desc) — and a declared split whose texts turn out identical is
  refused too.
- **The hygiene guard passes `skills add … --list`** (`lib/hygiene.js`): the
  CLI's read-only mode was refused as an install — it blocked the family's own
  distribution probe during the audit. Exact token only; `--list-agents` still
  refuses.
- **`pack --check` stops blaming the network for a declaration**
  (`lib/packs.js`): `figma`'s source was a marketplace name, not an address, and
  wore `unreachable` for a release. The source is owner-qualified now, and a
  non-address source prints `UNDECLARED` and counts as `bad` — this repository's
  to edit, no network involved.

**The second audit round ran against the shipped trees before this release cut**,
and what it found is folded in rather than queued:
- **the `--list` exemption shipped in this very branch disarmed across command
  boundaries** — `skills update super-ux && skills check --list` walked past the
  guard; flags now stop at the first separator and at `--`, and the exemption
  holds only for `add`, the one verb the read-only mode was observed on
- a background notification landing mid-turn OVERWROTE the routes the real
  prompt had armed: the hook now declines the turnstate write on system turns
- sheleg-dev v0.11.8: two dangling Contents anchors (one born dangling at the
  skill's first commit) and eight stale second tables of contents — the class is
  closed by an anchor-resolution check with a non-collapsing slugger, watched
  firing, negatives 47 → 48
- seo-aeo-audit: `on.push.tags-ignore: ['**']` alone had disabled ALL push-time
  validation of main for 18 days while its own comment believed the opposite —
  `branches: [main]` states the same no-tag intent from the branch side
  (workflow-only, no version moves)
- one fact, one measurement in task-pipeline: README said 905 where the board
  said 903 about one description, because one reader stripped the YAML quotes
  and the other counted them

**Re-pins** (each member's own CHANGELOG carries its findings): sheleg-dev
0.11.8 · make-skill 0.27.1 · super-ux 0.55.1 · agent-stack 0.23.2 ·
seo-aeo-audit 0.25.11 · agent-sync 1.19.3 · task-pipeline 1.85.2 ·
sheleg-design 1.59.4. telegram-dev 0.1.11 was audited clean and does not move.
Three tags burned on two lessons, each recorded in its member: sheleg-dev
v0.11.6 and sheleg-design v1.59.3 were cut before their squash-merges landed —
a tag comes from the VERIFIED merge commit whose subject names the PR — and
task-pipeline v1.85.1 was cut without the run stamp its own gate demands on the
tag's tree, so v1.85.2 ships by that member's two-merge protocol: payload
first, stamp second citing the payload's merge, tag on the stamp.

## v1.45.0 — the doctrine was already written, and it leaked the key twice anyway

"Never print a key value" sat in the operator's global instructions all day on
2026-09-05. An agent holding it leaked the same live OpenRouter key **twice in one
session** — not from ignorance, but from a construct that reads as its own opposite:

```bash
echo "key: ${OPENROUTER_API_KEY:-not set}"
```

written to check whether a variable was **set**. `${VAR:-fallback}` expands to the
**value** when it is, so a line whose whole purpose was to avoid printing the key
printed it. Prose cannot fix a construct that disguises itself. `PreToolUse` already
reads every Bash command before it runs, and already denies two other things.

**Five refusals, each the negative of a real leak, each carrying the safe spelling.**

| denied | why it is not paranoia |
|---|---|
| a literal credential anywhere in the command | it is in the shell history and the process table *before* the command runs |
| a secret-ish expansion as an argument to `echo`/`printf` | the construct above |
| `cat`/`head`/`tail` of `secrets/`, `.env`, `*.key`, `id_rsa` | the transcript keeps whatever is printed |
| bare `env` whose output goes nowhere but the transcript | exported credentials are in it |
| verbose `curl` carrying `Authorization` | `-v` prints the request headers |

**A second layer, because the first cannot be complete.** A tool that prints its own
configuration does not look like a leak in the command. `scan()` reads what came
**back**. It cannot unprint; its value is the interval between leaking and knowing,
which that day was hours. It reports the shape and the count and **never the value** —
a warning that quoted the secret would leak it a second time into the same transcript,
and the suite asserts that, because it is the mistake this kind of code makes.

**The `ALLOWED` half of the suite is the point, not its afterthought.** The first
version denied three of the four remedies it recommends — `[ -n "$K" ] && echo set`,
`echo "${K: -4}"`, `env | grep -c` — because it asked whether an expansion appeared
anywhere in the line rather than whether it was an *argument to a printing command*,
and because splitting on `|` destroyed the pipe that makes `env | grep` safe. A guard
that refuses ordinary work is switched off within a week, and then it guards nothing.

**The fixture ratchet caught this release shipping half of itself.** The suite reported
its result in prose rather than `OK (N checks)`, so 33 checks were invisible to
`test/run.js`; correcting the format then showed the count 5 short, which is exactly the
`scan` fixtures — a cherry-pick had stopped at a conflict and the second commit had
never applied. The tree looked finished and was not.

## v1.44.0 — free room is not spendable room, and the split had been reading the wrong one

`B-141` closed by re-deriving what actually blocks the work, which was never the 970
limit.

The reserve split asked *does any expected route have 25 characters free*. The binding
constraint is one layer over: this repository **ratchets** the count of skills whose free
budget is under **60**, and a ratchet may only fall. So `task-pipeline` at 71 free cannot
spend 71 — at 12 spent it drops to 59, joins that set, takes the count from 12 to 13, and
the umbrella's own gate refuses the change.

Proved by spending 11, 12 and 30 characters of its description in turn:

| spent | free after | verdict |
|---|---|---|
| 11 | 60 | no reserve complaint |
| 12 | 59 | *13 of 28 skills sit within 60 characters … and the ratchet stands at 12* |
| 30 | 41 | same |

**Spendable room is `free − 60`, and `task-pipeline`'s is 11.** With it computed the split
reads **15 of 15 blocked, 0 free**, where it had read four rows as available work.

The instrument still discriminates — `copywriting` has 248 spendable and `evidence-docs`
46, both above the 25 a trigger phrase needs — so the uniform answer is a property of
which routes still miss, not of a broken measure. That distinction is the whole reason to
check it before believing it.

**Two files, one number.** `check_the_split_and_the_ratchet_agree_on_one_threshold` reads
`TIGHT` out of `route_coverage.js` and refuses a drift, because nothing else compares
them and a drift makes the split lie in whichever direction it went.

**Its first draft rested on prose.** It looked for the substring `spendable`, and the
plant that renamed the function left the word standing in the file's own comment — so the
plant passed. Tightened to the declaration, and both plants refuse now.

`B-84` narrows with it: two of its seven absent triggers shipped in `super-ux` 0.55.0,
route coverage reads **99 of 114**, and the remaining five sit behind routes that can
spend under 25 characters. The residue is a description trim inside each member, on that
member's own clock — not routing work this repository can schedule.

## v1.43.0 — three members re-pinned, and the pin refused the half-done state

`super-ux` 0.53.0 → **0.55.0**, `make-skill` 0.26.0 → **0.27.0**, `task-pipeline`
1.84.1 → **1.85.0**, each read from the registry.

**The completeness fixture from v1.40.0 earned its place on its first pin.** `super-ux`
0.54.0 corrected `copywriting`'s advertised trigger — «пост для твиттера» demanded a
literal «для» an operator does not type — and named «текст ошибки». The moment the
submodule moved, the fixture refused:

```
advertised and unreachable: copywriting: "пост в твиттер", copywriting: "текст ошибки"
```

Then the **soundness** fixture refused the other half — the table still carried the old
phrase the description no longer claims. A description edit and a trigger-table entry are
two halves of one change living in two repositories, and the pair of fixtures is what
stops either half shipping alone.

Route coverage **88 → 99 of 114**, misses 17 → 15, *spoke where silence was right*
unchanged at **0**.

### What the members carry

- **`super-ux` 0.55.0** — FR-01 names which tool does the click (`chrome-devtools` or
  `claude-in-chrome`), the four captures a screenshot loses, and the three points where a
  human takes over: consent walls, sign-in and paywall steps, and the ad libraries
  themselves. Plus a repair: 0.54.0 shipped with its ledger naming v0.53.0, **caught by
  this repository's cross-member ratchet one layer up**, and the member's own gate now
  asks the question. Its first draft crashed instead of refusing — a `fail()` from a
  sibling repository's validator — and `rc=1` either way is exactly why the plant looked
  like it had worked.
- **`make-skill` 0.27.0** — `DESC_WHAT`. Nine `DESC_*` rules asked WHEN and none asked
  WHAT. Built on the parsed description, which is what the earlier prototype lacked.
- **`task-pipeline` 1.85.0** — a release stamp names the tag or the merge commit, never
  the branch's own SHA. And the finding that came with it: five inline plants took its
  workflow past GitHub's byte ceiling and **CI stopped running silently**.

Board: `B-87`, `B-124`, `B-139` closed by the releases above.

## v1.42.0 — a heredoc body fed to a non-shell is data, and the guard was reading it

`B-136`'s second spelling, and the measurement narrowed the row before the fix was
written. Probed against the shipped guard:

| command | flagged | writes anything |
|---|---|---|
| `python3 - <<'EOF' … print('do not touch <path>') … EOF` | **yes** | no |
| `node - <<'EOF' … console.log('<path>') … EOF` | no | no |

**That asymmetry is the shape of an accident, not a rule.** The python body happened to
carry a word this guard reads as a write verb next to the path; the node body did not.
The hook answers `allow`, so the false positive spent the operator's own permission
prompt on a call that touches nothing.

`executablePart` has been in `lib/hygiene.js` since `B-59` and `lib/guard.js` never
received it. It is **imported now, never copied** — a second heredoc parser is exactly
what this family's copied-mechanism guard exists to catch, and two of them drift on the
first fix applied to one.

**What survives the strip still runs**, and all three directions are asserted:
`cat > FILE <<'EOF'` keeps its redirect because the redirect precedes the `<<`, and a
body fed to `bash` or `sh` is kept whole because it genuinely executes. The
`cd`-relative spelling, closed in v1.27.0, is unaffected.

Two fixtures, each isolated from the other: removing the strip fails the behaviour half,
and a **behaviour-identical copy** — one that delegates to hygiene and returns the same
answer — fails the import half. A plant that fails both proves neither.

## v1.41.0 — two rows that were waiting on a decision, not on code

Both had been open since 2026-08-17 and 2026-09-03 because nobody had **chosen**, and
both close by choosing on the record rather than by building anything.

**`B-140` — the family delegates accessibility, permanently.** Ten routers cover what
the interface must do, how it looks and moves, how it sounds, what it runs on, whether a
machine will find it and how fast it is. None asks whether it can be **used**. The
eleventh router was the obvious answer and was measured to be the wrong one: the routing
eval on 2026-08-31 stopped a block change because every arm widened routing on the
silence probes, so a new router costs precision across ten existing ones.

The lane carries `delegated: true` and a standing statement; `assertPack` refuses a
delegation declared without one, and refuses a lane that is delegated and owned at once.
`GAP` says nobody owns it — a measurement. The standing statement says nobody owns it
**on purpose**, which is the part a reader could never get from silence.

**`B-86` — three connected surfaces, each considered.** `pencil`, `google_lens` /
`google_images` and `higsfield` were reachable in the session and named by no pack, and
silence cannot tell *considered and refused* from *never looked at*. All three are
refused, each for its own measured reason:

| surface | why not |
|---|---|
| `pencil` | the Figma seam exists so tokens cross both ways — variables in, code out. A second editor with no token bridge adds a place designs live and no way to verify what arrives |
| `google_lens` / `google_images` | the three curated corpora answer *what has shipped and worked*; an image search answers *what exists* |
| `higsfield` | generating a moodboard invents agreement with itself; a reference is evidence something shipped |

`assertPack` refuses a verdict carrying under 80 characters of reason — *a verdict with
no measured reason is the silence it replaced* — and refuses an install command on a
decision row, because a row cannot refuse something and tell you how to install it.

Four fixtures, each watched refusing its plant. Two of them were **rebuilt** after the
first pair tripped an earlier rule instead of the new one: an invented pack is refused
because an unowned lane's fallback must be an entry the pack declares, and a plant that
trips the wrong rule proves nothing about the one under test.

## v1.40.0 — the descriptions advertised 26 phrases the selector could not name

`triggers_test.js` has always asked the **soundness** question — is every trigger a
word the skill itself claims — and it has always passed. **Nobody asked the converse.**
Measured over the explicit `Triggers -` list of every routed description: **26 of 169
advertised phrases reached no route at all.**

| route | promised and unreachable |
|---|---|
| `copywriting` | `headline` · заголовок · `CTA` · кнопка · `this sounds like AI` |
| `sheleg-dev` | `add Stripe` · `invoice.paid` · вебхук Stripe · `retention coupon` · скидка при отмене |
| `agent-stack` | `agent system` · агентная система · `LLM router` · `LLM billing` · биллинг LLM |
| `agent-sync` | сабмодуль запушен · родитель на старом коммите |
| `evidence-docs` | `ADR` · `is this verified` |
| `sheleg-design` | `investor deck as a web page` · веб-презентация |

A description that advertises a phrase its own route cannot answer is a promise made to
the operator and kept by nobody. **Twenty-four are carried now at zero description
budget** — they were already paid for; only the table was missing them. Route coverage
**88 → 97 of 114**, misses unchanged at 17, and *spoke where silence was right* still
**0**.

Two are excused, each with its reason asserted in the fixture rather than counted:
«пост для твиттера» demands a literal «для» an operator does not type, and `add stripe`
is an English trigger under a Russian verb. Both need a member description edit, which
is a member's release and not this one.

**The soundness fixture caught me inside the change.** I added «отмена подписки» as the
Russian for `cancel subscription`; the description does not advertise it, I invented it,
and the check refused it before the commit — which is exactly what it is for.

The new completeness fixture was watched refusing both a removed trigger and an
exception declared without a reason, because an excuse list with no reasons is a check
that passes by excusing everything.

## v1.39.0 — a Russian prefix stopped hiding an advertised verb, and the guard stopped stating a split it never computed

Two findings, and both were reported settled by a row that had stopped being true.

**`отрефактори модуль оплаты` reached nothing while `рефактор модуля` routed.** One
word, two answers. `phrasePattern` demanded a word boundary *before* the stem, so every
Russian prefixed form of an advertised verb was lost — the suffix side has always been
tolerant (`stem[а-яё]{0,allowance}`), and the prefix side ended the match before the
stem was reached. `B-84` recorded the matcher defects as **settled** in v0.85.1; the
three it settled were on other axes, and *settled* is the word that kept anyone from
looking again.

The rule is declared, never derived: eighteen prefixes an operator actually types,
longest-first because alternation is first-match, and a **five-letter floor** on the
stem. The floor is what makes tolerance affordable — `фикс` is four letters, so
«зафиксируй результат» keeps its silence, and recording a result stays a different act
from fixing a defect. `о` was measured and dropped: it earned no route, and its presence
contradicted the rule's own sentence about single letters.

| | before | after |
|---|---|---|
| prompts naming an expected route | 84 of 105 | **88 of 105** |
| spoke where silence was right | 0 | **0** |

Three fixtures, each watched refusing a planted defect — a single-letter prefix, a list
sorted shortest-first (which makes the longer entry unreachable), and the bare stem
losing its own self-match. The order fixture caught its own inverted assertion first,
against a list that was correct.

**And the guard for *numbers are computed* was restating one.**
`check_the_description_reserve_is_not_spent` disclosed *8 blocked, 10 not blocked* as
typed prose. Measured:

| route | stated free | fronting skill | actually free |
|---|---|---|---|
| `super-ux` | 341 | `super-ux/ux-flows` | **5** |
| `sheleg-dev` | 149 | `sheleg-dev/stripe-billing` | **7** |
| `copywriting` | 336 | `super-ux/copywriting` | 336 |
| `task-pipeline` | 71 | `task-pipeline/task-pipeline` | 71 |

Both wrong figures pointed the same way — they made the work look doable — and the
computed split is **11 blocked, 6 free of 17**, the near-inverse of the sentence. The
split now lives in `test/route_coverage.js`, where the misses are and the route→skill
map is one `require` away; the guard discloses only its own count and names the command
that computes the rest. A fixture refuses the sentence growing back.

Both figures were cross-checked against `audit_skill.py --house`, the instrument that
decides — after the first cross-check was wrong: the extraction used `$` under `/m`,
which means end of *line*, and measured a multi-line description as its first line.
`sheleg-dev` read 72 characters instead of 963. That is `B-63`'s defect, reproduced
here in a comment warning against it.

`B-84` and `B-141` are corrected in place rather than rewritten: the rows say what was
claimed, what it measures now, and that the remaining work is **two repositories, not
four**.

## v1.38.2 — the sentence about conformance is now computed from the tree it describes

`task-pipeline` 1.84.0 → 1.84.1, read from the registry.

The member fix this pin carries. That repository's README stated its own
conformance to the Agent Skills standard in prose — four figures, none of them
computed, and one of them **wrong**: it claimed the references were reachable
"within two hops" when all 38 are linked **directly** from `SKILL.md`. A number
restated by hand is true for one commit, and this repository has the same rule
in its own `## Evidence`, which is where the fix belongs.

`check_the_conformance_sentence_is_computed` parses all four figures out of the
prose and derives each from the tree: `name` 13 of 64 characters, `description`
899 of 1024, `SKILL.md` 262 of 500 lines, 38 references all linked directly. It
**asserts all four were found** before comparing — a parser that silently
matched three would have gated on three and reported green, which is `#91`'s
rule applied to a check whose subject is a sentence rather than a file.

Verified here independently of the member's own gate: the four figures were
recomputed against the pinned submodule after checkout, and the README's
sentence quotes exactly those.

**The pin cost two burned tags before it landed**, and neither was this change's
fault: a run stamp carried an em dash where a commit sha belongs, the release
gate refused the tag's own tree, and a repository rule forbids deleting a tag —
correctly, since a tag is a promise about a tree. The remedy was already written
in that repository's `## Releases that carry no stamp`. It was followed this
time: the tag was cut locally, the full suite ran against **its** tree (rc 0,
424 guards provably rejecting their planted defect), and only then was it
pushed.

## v1.38.1 — the similarity measure was an upper bound, and the guard decided on it

**`B-138` closed by re-derivation: its premise is an artifact of the instrument.**

The row asked to extend the copied-mechanism guard to `.js` and `.yml`, priced at seven
member releases, on figures of `quick_ratio` **0.918–0.977** for `installer_test.js`.
`quick_ratio` is an **upper bound** — it compares character multisets and ignores order.
Measured exactly:

| file | stated (`quick_ratio`) | exact `ratio` | pairs ≥ 0.90 |
|---|---|---|---|
| `installer_test.js`, 7 copies | 0.918–0.977 | **0.182–0.815** | **0 of 21** |
| `release.yml`, 9 copies | 0.901–0.993 | 0.732–0.986 | 14 of 36 |

**Not one pair of `installer_test.js` reaches the floor.** The extension would have
demanded seam declarations for files sharing eighteen percent of their text, and the
seven releases it priced were being bought for nothing.

**And the guard decided on the bound too** — five of its six subjects were gated above a
floor they do not meet. `residue.py` was held at 0.943 with a true similarity of
**0.665**: four copies told to declare a seam the guard's own threshold does not claim
they share.

Three changes:

- **the bound is a prefilter, the exact ratio is the verdict** — which is what the pair
  is for, since a candidate the bound rejects needs no second look;
- **all pairs are compared**, not base-against-the-rest. The base was the alphabetically
  first *repository*, so the verdict moved with an accident of naming:
  `social_preview.py` measures 0.913 against one base and 0.828 against another;
- **the guard asserts it holds at least one subject.** Deciding correctly dropped it from
  six to one, and a guard down to one is one edit from gating nothing while printing
  green — `#91`, applied to this guard on the day its rule shipped.

Everything the bound over-estimated is **reported** rather than gated: a seam declaration
for files that different would be a sentence nobody could write truthfully.

Watched failing by planting a divergence into the last remaining subject: *this guard held
NOTHING … it passed by looking at nothing, which is the state it exists to make impossible
elsewhere.*

## v1.38.0 — the reserve everyone spent, measured across the family for the first time

`make-skill`'s house rule caps a description at **970** against the standard's 1024, and
says what the 54 characters are for: *leave room for the "what this is NOT for" clause a
near-miss neighbour will require.* It is enforced **per skill, in each member's own CI,
one skill at a time** — so nothing had ever seen its shape across the family, and the
shape is the finding.

**12 of 28 skills sit within 60 characters of it, and `agent-interop` sits at exactly
970** — which passes, and leaves nothing. A reserve everyone spends to the last byte is a
reserve in name only.

**What it costs, measured rather than asserted.** Of the 18 prompts `route_coverage.js`
still routes nowhere:

| | misses | free chars |
|---|---|---|
| **blocked by the reserve** | 8 | `sheleg-design` 10, `seo-llmo` 11, `make-skill` 5 |
| **not blocked at all** | 10 | `super-ux` 341, `copywriting` 336, `sheleg-dev` 149, `task-pipeline` 71 |

So *routing cannot be widened* — the sentence yesterday's audit reached for — is **false
in general and true for a third**. The ten unblocked misses are work nobody did, filed as
`B-141` with the numbers; the eight blocked ones are what this ratchet keeps visible.

**A ratchet and not a failure**, deliberately: the descriptions belong to each member and
are trimmed on each member's own release. An umbrella that turned twelve skills red would
be failing for work it does not own.

Both directions watched failing, each plant asserting it landed: padding `task-pipeline`
to 965 gives *13 … the ratchet stands at 12*; trimming `agent-interop` to 800 gives *only
11 … lower it to 11*.

## v1.37.0 — the packing config is checked, and the audit that asked for it was wrong

**The finding this closes was half wrong, and the half that survived is the better one.**
Yesterday's family audit reported three `.pyc` files shipping in `task-pipeline` and
`make-skill`. Measured against the **published** tarballs: **zero**. `npm pack --dry-run`
on this laptop lists `__pycache__` because running the tests creates it; `npm publish`
runs from a fresh CI checkout where nothing has executed Python yet. That is standing
instruction #10 — *a check that reads a working tree reports a state no clone can
reproduce* — committed **while auditing**, which is the one place it costs most.

**What is true is that the cleanliness is incidental.** Four members name a directory in
`files` that carries Python and nothing excludes bytecode from it; the tarball is clean
only because of where the release happens, and nothing says so. Two members —
`agent-sync` and `seo-aeo-audit` — already carry the exclusion, and **the seam was
written nowhere**, which is `B-138`'s shape rather than a packaging bug.

So the check reads the **configuration**, which every clone has. Three shapes are correct
and all three exist in the family already, which is why it is a predicate and not a
required line: no `files` key (the `.gitignore` fallback works), `files` naming individual
`.py` paths (`super-ux`), or a directory **plus the negation pair** (`agent-sync`,
`seo-aeo-audit`). Measured against a positive control before it was written: with
`files: ["plugins"]` a planted `.pyc` packs; with the negation it does not and the `.py`
still ships. A root `.npmignore` and a root `.gitignore` were both measured **not to
subtract from `files` at all**, which is why neither is accepted as the mechanism.

**The subject list is derived**, never typed — a member is in scope exactly when a packed
directory carries Python, so `sheleg-design` and `sheleg-dev` are silently out and a new
Python-carrying member is covered by construction (`#81`'s shape).

Ratchet at **4**: `agent-stack`, `make-skill`, `task-pipeline`, `telegram-dev`. Their
one-line edits ride their next releases — the exposure is zero today and four release
cycles to close it would be spending hours on something the release workflow already
prevents. *Ratchet, never TODO.*

**The downward plant is what made this correct.** The first matcher tested only the
`.pyc` path against the negations, and `fnmatch` has no `**`, so a pattern ending in
`__pycache__` never matched a path ending in `x.pyc` — it passed `agent-sync` by accident
of that member's SECOND entry. Adding a negation to `make-skill` should have dropped the
count to 3 and did not. Both candidate shapes are tested now, and both plants assert they
landed before the verdict is read.

## v1.36.0 — a router obeyed from the tree, told apart from one that was skipped

Closes `#101`, the last of the twenty-eight.

**A router's doctrine can be materialised inside a project** — tokens carrying their
provenance markers, a voice pack, a fact registry, a scenario contract with a linter behind
it. Work that obeys such a router **stops invoking it**, because the answers are cheaper to
read than to load. That is the success case, and **nothing distinguished it from the
failure case**: a retrospective sees the same thing either way — a router that owned the
ground and was not invoked.

Measured: one long session did substantial work on a product's visual layer and its copy
across ten locales, invoked none of `sheleg-design`, `copywriting` or `task-pipeline`, and
obeyed all three — reading the pack's tokens out of the project's own `[data-surface]`
blocks, `docs/brand/facts.md` for what may be claimed, and running the pipeline's stages by
hand because the project already had the gate. **The only reason that was visible is that
the agent chose to say so**, and the honest half of the confession is that the budget had
gone into the locales and loading three routers was a cost the run declined — a legitimate
reason, and exactly what a skipped route sounds like.

**The declaration is not the point; resolving it is.** `.claude/routers.json` lets a
project name what it materialised, and `npx sshlg-skills materialised` **opens every path
and looks for every `#marker`**:

```
FALSE      copywriting
             read from docs/brand/voice.md
             ✗ `docs/brand/facts.md` does not exist
satisfied  sheleg-design
             read from src/globals.css#data-surface
             guard      docs/brand/lint.py
```

A FALSE row is **worse than no declaration**: the route was skipped and a document in the
repository says it was not. The `#marker` half is what catches the case a bare existence
check cannot — a stylesheet that survived a refactor which removed everything the router
put in it.

**Two things it deliberately does not do**, both stated in its own output rather than only
in the source: it does **not run** the project's guards, because executing code out of
somebody's repository is a different act with a different risk and the project's own gate
runs them; and a satisfied row means the doctrine is **readable** here, not that it is
obeyed. A path escaping the project root is refused — a declaration is about *this*
repository.

**And the smaller half the issue offered as an alternative ships too**, because it works
where no JSON exists: the routing block now says that a router not invoked because its
doctrine already lives here **names the files it was read from**. One sentence, and it
converts silence into evidence.

## v1.35.0 — twenty-seven of twenty-eight

`task-pipeline` 1.82.4 → **1.84.0**, `super-ux` 0.52.5 → **0.53.0**. Both read from the tag
at cut time; `check_pins.py` reports *every pin matches its release*.

**The family's agents filed 28 issues on 2026-09-04 and 27 are closed.** They were one
subject wearing many titles — **what a check is allowed to conclude** — and the closing pass
kept demonstrating them:

- `#80` (*a commit reference is written after the commit exists*) was **broken on the run
  that closed its neighbours**, and cost two burned tags before the record shipped in a
  following commit as it asks;
- `#94` (*a plant that never landed makes the guard look proven*) fired on my own plant in
  `agent-sync`: it anchored on a line I had just reworded, no-oped, and reported a healthy
  validator as broken;
- `#79` (*a number out of the shell is not a measurement*) fired three times in one day —
  `git tag -l` exits 0 having found nothing, a backgrounded `npm test` returned the exit
  code of the `sleep` after it, and an `until` loop polled an empty run id for nine minutes;
- rule 8 (*compute, never restate*) caught `Numbers issued so far: 22` over a table reaching
  32, **inside the file that states the rule**.

**And one class nobody had filed: `Closes A, B, C` closes only A.** Four issues were
reported closed and three were open; the failure is invisible from the PR, which reads as
if it closed four. Found by recounting after the release. Every reference now carries its
own keyword.

**What actually protected the work, in every case, was asking the subject rather than the
report**: recount the board, read `npm view` rather than the pipeline, print a value before
anything depends on it, and run the tag's own suite against the tag's own tree before the
tag leaves the machine.

`#101` remains open by decision, not by omission — it proposes a `.claude/routers.json`
contract every project would have to understand, and a mechanism of that weight is
introduced on the second example rather than the first.

## v1.34.2 — the third thing a project-local skill copy costs

`#86` and `#98` are one event seen twice. v1.34.0 closed the git half — 173 files swept
into a product commit. This is the half that stops a **release** rather than dirtying a
history, and it is the one a shadow report does not obviously cover.

**A project's linter DISCOVERS files.** A flat ESLint config applying
`js.configs.recommended` with no `files` scope reaches whatever a skill vendored into the
tree. Measured: six skills, seven vendored `.cjs`, and `deploy.sh` refusing to ship on
**143 problems — 127 `no-undef`, 15 `no-require-imports`** — in files the operator had
never seen, in a language the project may not even use. Nothing about the product was
wrong.

Three further things the report now says, each because leaving it out makes the remedy
read as superstition:

- **why the trailing `*` is load-bearing.** `.claude/skills/` excludes the directory, git
  does not descend into it, and the `!` negation written inside never fires — the
  allowlist silently keeps nothing. `.claude/skills/*` is the form that works.
- **the same pair belongs in the lint and format ignore lists**, which are enumerated by
  literal directory and are therefore silent about the next tree something installs into.
  The project in the report had already patched its list three times, once per intruder.
- **the consequence count is derived from the list.** It read *"two consequences"* over a
  body of three for exactly as long as it took to add one, and a restated number is the
  defect this repository catches most often in other people's documents. A fixture
  compares the header's figure against the rows.

## v1.34.1 — the SessionStart block stops reprinting a fortnight of dead leases

`agent-sync` 1.19.1 → **1.19.2**, closing `#104`.

An expired **foreign** lease printed at every SessionStart for ever. Measured on this
machine: sixteen of them, none newer than two days, the oldest **thirteen days old**, six
in full plus *"… and 11 more"*, identically, every session for a fortnight — and none of
it actionable, because a foreign lease is reported and deliberately never touched. A
block reprinted verbatim is a block an operator learns to skim, **including the lines
that would have mattered**.

Age splits the list in the member now: inside 24 hours a lease may still mean a run is in
trouble and keeps its own line; older ones collapse into one summary that still **names
the keys**. Sixteen lines became one.

**`#103` closed as "keep it", with receipts rather than agreement.** The issue asks that
`make-skill`'s three-authority enforcement column not be tidied away. Verified at HEAD:
the table is at `references/agent-skills-spec.md:23-26`, the two asymmetries the issue
names are rows `:33` and `:34` (*silent / enforced — the Skills API rejects the upload /
not enforced*), and both protocol safety rules are at `SKILL.md:254-256`. It is a column,
not a sentence, so a merge would visibly destroy structure rather than quietly flatten
prose — which is the property that makes it worth keeping and the reason no code change
is right.

## v1.34.0 — four filed issues, and each one had been watched costing something

The family's own agents filed 28 issues on 2026-09-04. These are the four this
repository owns; the rest belong to member repositories and are listed at the end.

**`#99` — a shortlist that always returned seven made a miss look like a hit.** Asked to
prioritise a backlog, `toolkit --for` put `build-zoom-video-sdk-app` and `ui-toolkit-web`
in positions two and three, matched on **after** and **full**. Asked about selling an MCP
server, it returned `tear-sheet` (S&P Capital IQ company tear sheets) and put `make-skill`
tenth. Three changes, none of them "make the ranking smarter":

- **a floor of two terms.** One shared word is where any two English sentences overlap.
- **words that separate nothing are MEASURED, not listed.** A hand-kept stoplist would be
  a guess about English; `after`, `full`, `project`, `page` are stopwords *in a roster of
  skill descriptions*, and which words those are is a fact about one machine. A term
  carried by more than a tenth of the corpus is dropped and **named in the output**. The
  ratio is switched off below 50 skills, because at six descriptions one match is 16.7%
  and the filter ate every word — found by a fixture, not by reasoning.
- **an empty shortlist is now expressible.** *"NOTHING on this machine matched two or
  more of those words"* is a useful answer and there was no way to say it.

Plus the score is printed and a family skill wins a tie. Query A now leads with
`tech-debt` (3); query B with the MCP skills, and `tear-sheet` is gone. **The honest
limit: `after` and `full` still survive on some rosters** — they sit under the tenth —
but the matched terms print beside every row, which is what lets a reader dismiss one at
a glance.

**`#100` — a lane with no owner needed a default and a refusal phrase, not only a
reported gap.** `pack design` named four unowned lanes and a session read that output,
shipped two public pages with a data table and three code blocks, and opened the `a11y`
lane **not at all**. The pack was right and reading it changed nothing. Every unowned
lane now declares a default (`accesslint`, `webapp-testing`, …) with its install command
and a refusal phrase — `"no a11y"`, `"not looked at"` — so declining it is an act, the
way every owned route in this family already works. `assertPack()` refuses an unowned
lane missing either.

**`#98` — a project's own `.claude/skills` is a second shadow location, and git sweeps it
into the product's history.** Measured: 173 files across seven skill directories, put
there by an agent session, swept into a commit whose message was about an MCP server. The
shadow check read one path. It reads both now and reports them **separately**, because
the consequences differ — a home copy serves a frozen version, a project copy does that
*and* sits inside a git tree. The remedy is not `.gitignore .claude/skills/`: that
deletes the one correct case, a skill the repository itself owns, so the allowlist shape
is printed instead.

**`#102` — building an MCP server did not read as "the thing being built is an agent".**
A session shipped and audited an MCP server without ever consulting `agent-stack`, and
re-established by hand three facts `agent-interop` advertises: that MCP removed JSON-RPC
batching in 2025-06-18, the exact `claude mcp add --transport http -H` shape, and what a
401 may disclose without becoming a discovery oracle. The trigger list already carried
`MCP server`; the **router table** is where the choice is made, and its sentence excluded
the case. It now reads *"or a server one connects to"*.

## v1.33.1 — a status cell states its verdict first, or the row has no verdict

**Watched happening, on this board, an hour ago.** An accurate and useful annotation was
prepended to `B-84`'s status cell and pushed `open` behind three hundred characters of
prose. **The open count fell from 9 to 8 in silence.** Every reader of this board anchors
on the verdict, so a cell beginning with a date reads as a row nobody has ruled on.

**Neither existing guard could see it.** `check_no_id_carries_two_verdicts` looks for a
row claiming two states, and this row now claimed **none**; the waiver check anchors
`^waived` and simply did not match. Both ask what the cell SAYS; neither asked **where**
it says it — the same gap `B-108` records about a board read one of nine.

The new check is a prefix rule and deliberately not a parser: the vocabulary is small and
closed, and a check that tried to recognise *a verdict* anywhere in free text could not
tell one from a sentence about one. Watched firing against the exact defect
(`row B-84 opens its status with '**2026-09-03 note first** open — …'`) and silent on the
corrected board.

`B-84`'s cell is repaired — verdict first, annotation after — and the open count is 9
again.

## v1.33.0 — the routing block's own vocabulary now routes, and ё stops hiding two routers

`sheleg-design` 1.59.1 → **1.59.2** (`npm view sheleg-design-skill version` → `1.59.2`).

**The defect was mine, one release old, and it was in the thing v1.32.0 shipped.** The
block's `sheleg-design` paragraph says *"before design, **redesign**, **layout**,
front-end or mobile-UI work"* — and the trigger layer fires only on words a skill claims
in its own description. Measured against the real matcher: `редизайн сайта` → nothing,
`переделай дизайн` → nothing, `свёрстай дашборд` → nothing. **I wrote a paragraph about
what to do when those prompts arrive and never checked whether they arrive.** The member
now advertises the vocabulary and `lib/triggers.js` carries it.

**`ё` was hiding two routers, and this is the wider half.** Russian is normally typed
WITHOUT `ё`, so a trigger spelled with it advertises a word its own audience does not
type. Measured 2026-09-03: `звёзды телеграм` → `telegram-dev` while `звезды телеграм` →
**nothing**; `отчёт о приёмке` → `evidence-docs` while `отчет о приемке` → **nothing**.
`normalise()` folds now, and so does `phrasePattern` — the fold has to happen on both
sides or it does nothing.

**Watched failing, and the failure was mine again.** Folding only the pattern made
`светлая/тёмная тема` stop matching **itself**, caught by the self-match fixture that has
guarded every earlier change to this matcher: `matches()` is the lower-level door and its
callers bring text of their own, so it folds its own text now. A second fixture asserts
no two triggers in the shipped table collide once folded — that is the precision the fold
spends, on pairs like `всё`/`все`, and it is stated rather than assumed.

**Coverage: 74 → 81 of 99 named an expected route.** Eleven probes added, covering the
design lane's vocabulary, the ё pairs, and three lanes the pack declares that nothing
advertises — kept as **measured misses** rather than dropped, because a coverage file
listing only what passes is one nobody believes. `переделай дизайн` and `сделай темную
тему` are among them: bare `дизайн` is too broad to add, and `тёмная тема` is reachable
only through the full `светлая/тёмная тема` phrase.

## v1.32.2 — the pack's own addresses are now checked on every push

**The gap this closes was in v1.31.0 from the day it shipped**, and it is the same
failure the pack exists to catch in other people: `lib/packs.js` names outside
repositories, those repositories get renamed, and **nothing in this repository would
notice**. The two articles the design pack was built from carried three moved addresses
between them, so rot is the expected state rather than the exception. `--check` existed
and nothing ran it; `docs/DOCMAP.md` said to run it when an entry is ADDED, and an
address rots without anyone touching the entry.

CI runs `pack design --check` on every push now, in the step beside `check_pins.py`,
and borrows its exit split wholesale: **2, never 1.** An upstream rename is not this
commit's defect, and the lesson that split already paid for is that a gate failing a
build for somebody else's release gets re-run rather than read. An `unreachable` row —
offline, or a spent API quota — never counts at all, which is the same refusal
`checkReport` makes in prose.

**The cost, stated because it is real:** nothing BLOCKS on a rotted address. The choice
is between a warning that is read and a failure that is bypassed.

`checkExit` was watched firing against a live planted rename — `accesslint/claude-marketplace`
still redirects, so exit 2 came from a real 301 rather than a synthetic fixture — and
returning to 0 on the corrected address. A fixture asserts it never returns 1 on any of
six input shapes, including the empty one.

## v1.32.1 — the sibling gains its fallback, and a `provides` id is one only its entry could have put there

`sheleg-design` 1.59.0 → **1.59.1** (`npm view sheleg-design-skill version` → `1.59.1`).

**The member fix this pin carries.** The director's Act 2 mandated `pack design --lane
<lane>` with no path for a machine without this package — while that skill's own front
matter promises every optional sibling *"has an in-text fallback when absent"*. It has
one now, and it is specific rather than a shrug: the lane table lives in that document
and the harness already lists installed skills, so two of the command's answers survive
by reading; **what is missing and what was declined do not**, and the cast has to say
the roster was unmeasured.

**`design-system` is deliberately absent from `ui-ux-pro-max`'s `provides`.** It is one
of the seven skills that marketplace ships — and also the name of a skill many machines
already carry from `anthropics/knowledge-work-plugins`. Listing it would make presence
answer *yes* on the strength of an unrelated skill, so the pack would report
`ui-ux-pro-max` installed on a machine that has never seen it. **A `provides` id has to
be one only that entry could have put there**, which is now written where the decision
is made rather than living in whoever remembers it.

**Both were found by the close-out ladder walk rather than by a gate**, which is what
that walk is for: the REQ table compares two sides and an absence has one.

## v1.32.0 — the creative director lands, and the routing block points at it

`sheleg-design` 1.58.4 → **1.59.0**, read from the registry at cut time
(`npm view sheleg-design-skill version` → `1.59.0`) rather than from the tag.

**Why the pin moves in its own release.** v1.31.0 shipped `pack design` — the command
that can name what a design task is missing. The member's new `CREATIVE_DIRECTOR.md`
is the thing that *calls* it: Act 2 casts its tools by running
`npx sshlg-skills pack design --lane <lane>` instead of choosing from memory. The two
halves were built in one pass and released in the forced order, because the director
cannot measure with a command that is not published yet.

**What the member gained.** A decision layer above its craft references, and it is the
skill's first read now. A four-line brief whose fourth line is a **falsifier**; a mode
table where a redesign enters at `verify` and `a11y` because you measure the thing you
are replacing before you take it away, and an update changes a token rather than the
components that read it; two variations in parallel subagents with disjoint casts,
under the rule that keeps that honest — **the rubric is written before either variation
exists**; and a validation split that separates alignment from eight measurable checks
and then says plainly that taste is on neither list.

**The routing block now points at the pack**, one paragraph inside the `sheleg-design`
router: before design, redesign, layout, front-end or mobile-UI work, measure what else
is reachable. Written to all four channels and **proved idempotent at the layer that
repeats** — three real runs of `routers --update` against `~/.claude/CLAUDE.md`, one
hash: `228a3138…`.

## v1.31.0 — the command that can answer about absence, and the lane nobody owns

**`pack` — curated recommendations, measured against this machine.** `toolkit` enumerates
what is installed and ranks it by term overlap; by construction it cannot name a skill
that is **not** here, and that is the whole question when somebody hands you a list of
skills to install. `lib/packs.js` declares the entries, decides presence with the same
`readSkills()` walk `toolkit` and `conflicts` use — never a second one — and prints the
exact install command for the rest.

```
npx sshlg-skills pack design           # present, missing, declined, by lane
npx sshlg-skills pack design --lane a11y
npx sshlg-skills pack design --check   # do the declared addresses still resolve?
```

**Lanes, because "design work" is not one route.** Choosing a visual direction, animating
a hero, re-theming a dashboard and auditing contrast are four questions with four owners.
Each lane names the family router that owns it and the outside tools that serve it — and
`modes` says which lane a task ENTERS at: a new design at `style`, a redesign at `verify`
and `a11y` because you measure before you replace, an update at `tokens` rather than at
the components that read them.

**It prints and never installs.** The refusal `lib/updatemodel.js` already records:
`settings.json` and `known_marketplaces.json` belong to the operator, and a launcher that
changed somebody's installed set to match its own opinion is the class of act that
destroyed `~/.claude/CLAUDE.md` twice here. There is no `--install`, and
`test/packs_test.js` reads `cmdPack`'s body to keep it that way.

**Popularity is not a field, because it is the part that rots.** The first pack was built
by measuring two published listicles rather than copying them. Between them: **three moved
addresses** (`bencium/bencium-claude-code-design-skill` → `bencium/bencium-marketplace`,
`accesslint/claude-marketplace` → `AccessLint/skills`, `ComposioHQ/awesome-codex-skills` →
`composio-community/awesome-codex-skills`), **five wrong star counts** — Anthropic's stated
at 65,847 against a measured 173,426 — one install command that does not exist
(`claude plugin add …` → `error: unknown command 'add'`, printed from a process that exits
**0**), and one that copies a marketplace straight into `~/.claude/skills`, which shadows a
plugin of the same name for ever. Both dead shapes are refused by `assertPack()` rather
than by review; `--check` resolves the addresses at read time instead of trusting a number.

**The `design` pack, measured here: 9 present, 6 missing, 4 declined.** Five of the eight
skills the articles recommended were already installed. What is declined is declined with
its measurement: `composio-community/awesome-codex-skills` duplicates **nine** already-
installed skills; `Owl-Listener/designer-skills` is 33 plugins and 107 skills where the
article says 8 and 63, and its `visual-critique` and `ui-design` are `sheleg-design`'s
subject end to end — two of its plugins are recommended individually instead. `impeccable`
is recommended **with its collision named**: it is `user-invocable` and its description is
written to fire on every design prompt, so it is a tool inside a lane and not a second
entry point.

**`B-140` — no router in this family asks whether the interface can be USED.** Ten routers
cover what it must do, how it looks, how it sounds, what it runs on, whether a machine
finds it and how fast it is. None covers accessibility. `sheleg-design` mentions contrast
in two of eleven reference files and carries no WCAG step; the lane is declared with
`owner: null`, a fixture asserts that null so it cannot be filled quietly, and the pack
routes it to a third party. Filed as a decision to make, not a gap to paper over.

**Watched failing, in both directions.** The shadow refusal keyed on the flag cluster
first and let `cp -R` — as ordinary as `cp -r` — walk straight past it; its own fixture
caught that before the guard shipped, and it keys on the destination now, with the
copying-OUT case asserted so the widening does not buy false positives. `--check` was
proved against a planted moved address (`MOVED → AccessLint/skills`) and against a clean
one. And the first sweep of five candidates reported 404 for every row **including the
known-clean control** — the unauthenticated GitHub API rate-limits to 60 an hour and then
answers 403 with a JSON body. Standing instruction #4 exactly: a measurement that returns
the same answer for every input is a fact about the instrument. `--check` uses `gh` and
reports `unreachable`, never `gone`.

**Routing.** One paragraph added to the `sheleg-design` router text: before design,
redesign, layout, front-end or mobile-UI work, measure what else is reachable. Ratchets
recounted by running the gate — **48 suites, 839 fixtures** — after it refused 47/803.

## v1.30.0 — the block stops contradicting itself about who owns copy, and LEGACY_FIT empties

`super-ux` 0.52.4 → **0.52.5**, `sheleg-design` 1.58.3 → **1.58.4**, `sheleg-dev` 0.11.4 →
**0.11.5**. Every version read from the registry at cut time.

**`B-131` — the map and the precedence table disagreed, and the map is read first.** The
routing block's first content gave `super-ux` *"what the interface must do and how it
sounds"*; the precedence table 362 lines below gave *"how it sounds"* to `copywriting`, and
super-ux's own router text said the same split. A reader who stopped at the first table
routed copy work to `/ux` — on the one router pair the block works hardest elsewhere to
separate. The cell now reads *"what the interface must do"*, and the fixture that was
written and held back ships with it: no member's role may contain another router's
`answers`, with `seo-aeo-audit`/`seo-llmo` declared as the one exemption. Watched refusing
the old string.

**`B-118` — `LEGACY_FIT` is empty.** Both remaining members commit the umbrella's own
render, byte for byte. The set existed because a card's pixels live in the member and are
byte-checked from here, so a member whose card the corrected metric would repaint had to
stay on the old metric until its own release recommitted it.

**What the three releases cost, measured rather than estimated.** The same change in three
repositories took three different shapes: a CHANGELOG heading with `v` and without,
Keep-a-Changelog with `### Fixed`, a version surface in `SKILL.md` that the others do not
have, a mandatory run stamp, a mirrored `.cursor/` copy, and a ledger block quoting its own
validator's output line. Each was caught by that member's own gate. That is `B-138`'s
number met in practice: *"the same check was four different changes."*

**The `B-98` ratchet fired in both directions on the run that wrote it.** super-ux's
release carried a ledger section for the version it ships, so two members lag rather than
three — and the guard refused the tree until the smaller number was written down. A ratchet
that only fails upward is a floor nobody lowers.

Gate: `npm test` → rc=0, `COUNTED: 47 suites, 803 fixtures, 9 pinned members`.

## v1.29.0 — ten board rows, and three of them were closed by measuring rather than building

The board read 21 open rows. Ten close here; the count is `npm run queue`, not a grep —
the first reading of it in this pass said 19, because it read the wrong pipe-delimited
field, and the file publishes the recipe that gets it right.

**Two closed with no code at all, because the work had already shipped.** `B-99`'s guard
has been in `test/validate.py` since it was written, refusing an id that reads `open` where
it is declared and appears in the closes ledger — it names the row in its own refusal text
and has a CI plant. Nobody marked the row. A board that carries shipped work as open is a
board a reader stops trusting, so that is recorded as the finding rather than as an
oversight. `B-127`'s cell was worse: it opened with `**open.**` and said
`**Closed 2026-09-01 — v1.14.0**` forty words later — **one cell, two verdicts**, which is
exactly the class `B-99`'s guard exists to refuse, sitting in the board that guard reads.

**`B-92` — the gate asked a question the hazard is not about.** It read whether a member's
local HEAD was ahead of its upstream; the hazard is a PIN naming a commit no clone can
fetch. Those come apart exactly when the family is busy, and it once denied a commit that
staged no pointer at all. It now resolves the index entry — what a tag would carry — and
requires a remote ref to contain it. **The ordering was load-bearing and a plant found
it**: written after the upstream question, the check was skipped entirely for a member
whose branch has no upstream, which is the state the plant creates. Two CI cases, because
closing a false positive without a control is how the next one arrives.

**`B-106` — and probing the fix found the defect one step earlier.** An unexpanded `cd $n`
is unknown ownership now, disclosed rather than claimed. While proving that, the anchored
regex turned out to read `(cd skills/x && git commit …)` as no `cd` at all — so the umbrella
claimed a member's commit on a **literal** path. Both fixed, six fixtures, controls
included.

**`B-103` — three live collisions, and a counter that could not see them.** Ids are scoped
to their section here; that convention was neither declared nor checked, and `PP-2`, `PP-3`
and `PP-4` each resolved to two rows with different evidence. Disambiguating them with the
trailing-letter form the grammar already allows made the ledger's row counter drop by
three — because **its id grammar was narrower than the file's own, and had been
under-reporting by seven**. 576/502 was wrong before this change; 583/509 is measured.

**`B-107`** — the tool that orders the family's work has eight tests and both of its
original defects replanted and watched failing. **`B-91`** — `scripts/convergence.sh` is
seeded and watched in all three states, including the one that matters: over the range where
`task-pipeline` moved 1.81.1 → 1.82.4 it exited **1** naming the missing record.
**`B-75`** — `leaseBackend: "git"`, round-tripped against the real remote. **`B-98`** —
the row's own number had expired (three of nine, not eight of eight) and it escalates as a
ratchet, not a hard failure: a lagging ledger lives in a member repository and failing here
would stand this guard between the family and its next release, which is `B-92`'s mistake
from the other side. **`B-101`** — the graph is rebuilt and both release-time commands are
written where a release driver reads them.

**And this pass was caught by the gap it is about.** Moving the lease to `git` dropped the
`backend` key — the RECORD plane, a different question from `leaseBackend` — and left the
generated snapshot describing a configuration that no longer existed. `npm test` was green
through all of it; CI refused one round trip later, because the coordination check ran
**only** in CI. That is the shape four `task-pipeline` tags burned on, met here on the run
that was closing board rows about exactly this class. The same script CI calls now runs in
`validate.py` from whichever copy the machine can resolve, disclosing rather than failing
where none exists — and a plant watches the local gate refuse the very config that broke.

Negative self-tests 28 → **32**. Ratchets 46/799 → **47 suites, 802 fixtures**.

Gate: `npm test` → rc=0, read as an exit code.

## v1.28.0 — one pin, and the sentence that quoted a checked number without being checked

`task-pipeline` 1.81.1 → **1.82.4**. The exclusion two waves carried — *"the registry
still serves 1.81.1 while v1.82.3's stamp half is in flight"* — is closed: the registry
serves 1.82.4, read at cut time rather than from any report.

**Getting there cost a fifth burn that did not happen.** `v1.82.3` was the fourth dead tag
in a day; its repair sat green and unmerged for twenty hours and would have burned
`v1.82.4` on a check the branch cannot run. `validate.yml` ignores tag pushes, so the
release-gap check first sees the tree at release time — a PR repairing burn N is
structurally blind to burn N+1. Cutting the tag locally, running `npm run test:all`
against its tree and reading the suite's own exit code caught it; the tag was deleted and
nothing was pushed.

**A defect in this repository's own ratchet, found on the way.** The marker
`<!-- ratchets: … -->` is checked against the run; the sentence beside it quoting the same
three figures is not, and it had drifted to **780 fixtures against a measured 799** —
inside its own promise that the numbers *"are read out of the marker above"*. `test/run.js`
now derives the sentence from the same run, and refuses a restatement that disagrees
**and** a sentence deleted to silence it. Negative self-tests 28 → **29**.

**The repository caught the change that added it**: the README's `28` was stale the moment
the plant landed, and `validate.py` refused the tree until it was recomputed.

Gate: `npm test` → rc=0, `COUNTED: 46 suites, 799 fixtures, 9 pinned members`.

## v1.27.0 — a path the shell already moved to is still the same file

`cd ~/.claude && echo x > CLAUDE.md` writes exactly what
`echo x > ~/.claude/CLAUDE.md` writes, and only the second was caught. `spellings()`
enumerates the absolute and `$HOME` forms — none of which appear in a command that has
already moved.

The segments run in order, so the shell's position is tracked across them and the file is
offered as **this** segment would name it, when it sits under that directory. Four writes
are caught now: after a `cd`, after a tilde `cd`, across a `;`, and with the operator
already standing in the directory.

**The resolver is `lib/repogate.js`'s, exported rather than copied.** A second `cd`
parser is precisely what `B-138`'s guard against copied mechanisms exists to catch, and
one edge between two pure modules is cheaper than one more copy.

**Four non-writes are asserted as hard**, including a `CLAUDE.md` under a *different*
directory — the failure mode a naive basename match would introduce.

Widening is also cheaper than it was: since v1.20.0 the hook emits no permission decision
on the happy path, so an over-catch now costs an unnecessary copy rather than the
operator's own prompt.

`B-136` half closes. **The heredoc half stays open**: a body fed to a non-shell is still
read as executable here, which is the `executablePart` treatment `lib/hygiene.js` got in
B-59 and `lib/guard.js` never did.

## v1.26.0 — a refusal must end its clause

`optedOut` is one boolean for all twelve routers, sticky for the session and silent, so a
refusal phrase found inside an ordinary clause switches the whole enforcement layer off
with nothing printed. v1.15.0 dropped the two worst — `quick` and `as is` — and **left
four** with one hit apiece: `draft it` on *"draft it into the landing page"*, `no docs` on
*"there are no docs for this SDK"*, «как есть» on «передай текст как есть в лендинг»,
«на словах» on «на словах это просто». One hit each on a corpus written by the person
proposing the change is the shape of the corpus, not evidence.

**What changed is the mechanism, not the evidence.** A refusal must be the sentence's own
act — it must END its clause. «сделай лендинг как есть» declines; «передай текст как есть
в лендинг» does not, and only what follows separates them. `refusalPattern` is separate
from `matches`, which stays tolerant for **triggers** on purpose: a trigger should be
found wherever it sits.

**Two stricter formulations were refused by the existing fixtures before this one.**
Requiring punctuation on both sides missed «сделай лендинг как есть», because Russian puts
the phrase last without a comma. Adding a trailing case still missed «сделай телеграм бот,
но без телеграма — только апи», where a connective sits between the comma and the phrase —
caught by the XF-04 fixture, not by reasoning. Dropping the left condition entirely passes
both corpora and is simpler than either.

Measured: **0 false positives of 8, 0 false negatives of 16.** Both corpora are
self-written, which is the weakness that held these four back before — so both halves are
asserted, and a rule that silences a refusal an operator actually said fails in the gate
rather than in a session. `B-128` closes.

## v1.25.1 — the step count was 55, and the counter said so first

v1.23.0 shipped a step counter for `update`, and its own entry said the run is **56**
serial child processes. The first real run on this machine printed:

```
== 55 steps ==
== 55 of 55 steps, all green ==
```

**55.** The 56 came from the audit that found the defect and was carried into the
CHANGELOG, the ledger, the module header and the fixture comment without being
re-measured — five copies of a number nobody ran.

The counter is derived from the plan, so it was right on the first attempt and it
corrected its own author within five minutes of shipping. That is the whole argument
for deriving it, made better by an accident than it could have been by an assertion.

All five copies now read 55. The released v1.23.0 entry is corrected in place rather
than annotated: a released record that stays wrong is the defect, and this repository
refuses that in other people's documents.

## v1.25.0 — a refusal that admits the class it gets wrong

The bare-CLI denial said a plain copy **is** created. When the payload merely quotes the
command — a `grep` over this family's own documents, a pasted failure log, an example in
a PR body — nothing is created, and the operator reads a sentence they can see is false.

That is how a hook gets switched off.

**Measured while shipping, in this repository.** Opening the v1.23.0 pull request was
refused by this very hook, because the PR body carried a fenced block of `update` output
— during a release that had just filed the class as `B-136`.

The matching is unchanged and correct: `executablePart` keeps quoted strings on purpose,
because `bash -c '…'` is a real invocation. What changes is the sentence.

```
`update ux-flows` through the bare skills CLI WOULD create ~/.claude/skills/ux-flows, …
Use the family launcher instead: npx --yes sshlg-skills@latest update
If this text is QUOTED rather than run — a search, a document, a pasted log — this
refusal is wrong about it. The guard reads what could execute and cannot tell an
example from an invocation. Break the phrase, pass the body through a file, or run
the search with the pattern split.
```

`creates` → `would create`, because the copy is a consequence of running it and not of
matching it. And the escape is **named**: a refusal that admits it may be wrong and says
what to do next keeps working, where one that insists on a falsehood gets disabled.

Asserted in four parts — the conditional verb, the admission, the reason, and the escape
— so a future edit cannot quietly drop the half that makes it usable.

## v1.24.0 — a number that cannot be computed is sourced, not typed

`scripts/site.js` carried `const agentCount = 70;`, used it on **nine public surfaces
including the OG card**, and `README.md` carried `70+` twice. Three homes, none of them
checked, in the family that ships `evidence-docs` — and `docs/DOCMAP.md` says in as many
words that numbers are counted by running something and never carried across a document.

**It cannot be counted here.** It is a property of another project — the vercel `skills`
CLI's own agent list — so there is nothing in this tree to recompute it from. Inventing a
computation would have been worse than the literal.

So it is **sourced** instead. `skills.json` gains `agentsUpstream`, carrying the count,
where it came from and the date it was read, and it says plainly that the number is not
computable here. `site.js` reads it; the registry of counted claims holds `README.md`'s
copy to it. Move the manifest and the README stops agreeing:

```
README.md: `upstream agent count` states 70, the tree gives 71 — recompute it
rather than editing the guard
```

Three homes became one home with a guard. That is the honest treatment of a number this
tree cannot recompute — rather than a literal that looks like one it can.

## v1.23.0 — `update` says where it is and what broke

`update` is **55 serial child processes**: 37 skills-CLI steps, 18 plugin calls and one
submodule sync, every skills step through `npx --yes` at 22.7 / 25.0 / 34.1 s warm. That
is roughly a quarter of an hour of inherited output — with no step count, no counter,
and no summary.

**The exit code was the only signal that one of the 55 failed.** `run()` returned a bare
boolean, `cmdUpdate` ANDed them into `ok` and exited 1. Finding the step meant scrolling
back through 55 spawns, and re-running cost another quarter hour.

Now:

```
== 18 steps ==
  » [1/18] claude plugin marketplace update super-ux
  …
== FAILED 18 of 18 steps ==
  ✗ claude plugin marketplace update super-ux
  ✗ claude plugin update super-ux@super-ux
Re-run just these rather than the whole pass — each line above is the exact
command, and a repeat of the full run costs about a quarter of an hour.
```

**The denominator is counted from the plan**, not estimated — the same arrays the loops
walk — so a member joining the family moves it without anyone remembering to. And the
counter is inert while `total` is 0, so `install` and the one-off verbs are untouched.

The summary carries a re-run line rather than only a list: the operator's next question
after *what broke* is always *how do I retry just that*, and answering it there is
cheaper than answering it in a document nobody has open at minute fifteen.

The fixture puts an empty directory on `PATH` so every child fails immediately — the
assertion is about the **report**, not the network.

## v1.22.0 — `list` answers the two questions it was offered for

The README offers `list` twice: *"verify the resolved family"* and *"what the current
release of each member is"*. It answered neither.

It printed name, version, repo and the full marketing paragraph — **22 lines, 5,398
bytes, of which ~4,900 were nine descriptions** — and the data for the first question was
sitting unused in the same manifest the function already reads. `entry` and `role` are on
every member; neither was ever printed.

Now one line per member, carrying the entry point and the role:

```
  super-ux         v0.52.4    /ux              what the interface must do and how it sounds
  agent-sync       v1.19.1    /agent-sync      who is holding this file right now
  sheleg-dev       v0.11.4    —                integrations: money in, tracking, errors, sign-in, speed
```

**984 bytes.** Three members show `—` because three genuinely have no entry point, and a
blank cell reads as an omission rather than a fact.

The descriptions are behind `--verbose` rather than deleted — they are what a stranger
reads once and what an operator scrolls past every time. And `role` is the same cell the
routing block's map table renders, so the roster and that table cannot drift: a member's
role has one home.

## v1.21.0 — three pins, and the class the wave closed

`super-ux` 0.52.3 → **0.52.4**, `sheleg-design` 1.58.2 → **1.58.3**,
`sheleg-dev` 0.11.3 → **0.11.4**. Three surfaces each.

**What the three carry is one finding, closed across four members.** `SKILL-CARD.md` is
the enterprise registry entry — *"written so somebody who did not build this can
decide"* — and four of nine were behind: `agent-stack` by ten minor releases,
`sheleg-design` by six, `super-ux` by four, `sheleg-dev` by one. Nothing read the card,
because the version moves in three manifests on every release and the card was in no
list. Each member now carries the same check, refusing a card whose `Version` row
disagrees with `package.json` **and** a card that states no version at all — one a reader
cannot see go stale is worse than one that lags visibly.

**Porting one check into four members took four different shapes**, and that is on the
board as `B-138`: four registration idioms, three CHANGELOG heading formats, three to six
version surfaces. The guard that should notice a copied mechanism reads `test/*.py` only,
while the family's two largest copies are `.js` and `.yml` — measured, not suspected:
`installer_test.js` in seven members at 0.918–0.977 similarity with zero declaring the
seam.

**Two escape-sequence defects fell out on the way**, both in a validator, both inside a
paragraph about escaping — `agent-stack`'s explaining how to escape a pipe in a cell, and
`super-ux`'s stating that *"the escape-awareness is the whole check"*. Python already
warns; future versions reject.

`task-pipeline` stays out again: the registry still serves 1.81.1 while v1.82.3's stamp
half is in flight.

## v1.20.0 — the copy is the value, and the decision was never ours

The `PreToolUse` guard answered **`allow`** after taking its copy, and
`permissionDecision: 'allow'` bypasses the permission system: the tool call proceeds
without the operator being asked.

So **installing this pack made writes and deletions to the five most consequential files
on the machine less interactive than they were before it was installed** — the opposite
of what the module is for. `rm` is in `ALL_ARGS`, so `rm ~/.claude/CLAUDE.md` was copied
and then auto-approved. A false positive made it worse: an over-catch spent the
operator's own prompt on an unrelated call. None of this was acknowledged in any
document, and a fixture asserted the `allow` deliberately.

**`deny` stays — that is the whole value.** Refusing a write whose copy could not be
taken is the thing this module exists to do, and it still fires: with the backups
directory made impossible, the hook answers `deny` and names the directory to fix.

What goes is the half that decided **for** the operator on the happy path. The hook now
takes the copy, writes its path to stderr, emits no decision, and lets the normal
permission flow run.

**This is more friction, on purpose.** It is exactly the friction the operator had before
installing the pack. The value on offer was always the copy, not the approval.

The fixture that asserted `allow` now asserts its absence, which needed a new
`runHookRaw` helper: `runHook` parses stdout as JSON and returns `null` when empty, and
that cannot tell *no decision* from *a decision that failed to parse* — and *no decision*
is precisely what the happy path must produce.

## v1.19.0 — three pins, and the drift they close was measured rather than assumed

`agent-sync` 1.19.0 → **1.19.1**, `seo-aeo-audit` 0.25.9 → **0.25.10**,
`agent-stack` 0.23.0 → **0.23.1**. Three surfaces each — `skills.json`, the gitlink,
the README row — and the gitlink is under coordination since v1.17.0.

**What the three carry.** `agent-sync`: re-acquiring a lease this run already holds now
moves the lock's own timestamp, not just the throttle marker — the branch did exactly
what `_refresh_lease`'s docstring calls the bug it exists to have fixed, and worse, it
reset the marker `renew()` throttles on, so a re-acquire suppressed the next real
refresh while refreshing nothing. `seo-aeo-audit`: an FAQ answer carrying an inline link
is no longer reported as absent from a page that plainly shows it — a `high` finding
citing Google's policy on invisible marked-up content, about content that is visible.
`agent-stack`: the enterprise registry card stopped being ten minor releases stale, and
gained the check that could not let it drift again.

**Measured, not assumed.** The pins were compared against what the registry actually
serves, member by member, rather than against the local checkouts — one of which was six
commits behind and would have reported `agent-stack` at 0.18.2. That gap between the
submodule and the convenience clone is `ARCH-6` from the audit, and it showed up twice in
one day.

## v1.18.0 — seven ordinary ways to destroy the operator's file

`lib/guard.js` is the module the whole pack is built around: it decides which
protected file a call is about to write, so a copy can be taken first. Measured over
ten ordinary spellings on 2026-09-01, **three were caught and seven were not.**

**The sharpest is the one the module deliberately enumerates.** `spellings()` lists
`$HOME/…` and `${HOME}/…` on purpose — the author meant to catch them — and
`echo x > "$HOME/.claude/CLAUDE.md"` walked past, because `REDIRECT` is tested against
`segment.slice(0, at)`, which ends in the quote when the path is quoted. Quoting a
`$HOME` path is standard agent practice, so this was not an exotic spelling.

**Two more were excluded by a character class.** `[^0-9<>&]` before the operator meant
`2>` and `&>` were read as not-a-redirect. Both truncate the file exactly as `>` does.

**And one lost its path to the pipe split.** `segments()` split on every `|`, including
the one in the clobber form `>|`, so the path landed in a segment with no redirect in
front of it.

**The negatives are asserted as hard as the positives, and that is the point.** This
hook answers `allow` after taking its copy, so a guard that over-catches spends the
operator's own permission prompt on an unrelated call. Reading the file, writing a
neighbouring one, the name inside a pipe, and a `diff` all still pass — twelve write
spellings and four non-writes, in one matrix.

**Two spellings remain, declared rather than silent** (`B-136`). A path resolved
through `cd` needs `payload.cwd` and the `cdTarget`/`joinPath` resolver `lib/repogate.js`
already carries — a change with its own fixtures, not a regex, and the fixture asserts
the gap so it cannot close unnoticed. And a heredoc body fed to a non-shell is still
read as executable here: `lib/hygiene.js` got that treatment in B-59 and `lib/guard.js`
never did. Pre-existing, verified against the previous commit.

## v1.17.0 — four guards that were looking somewhere else

Four audit findings, each with a fixture watched failing against the code it was
written for.

**`hooks` reported a byte-perfect install as stale, for ever, on any machine running a
second hook-installing pack.** The planner rebuilt each event as `others.concat([ours])`
— always moving our entry to the END — then compared JSON strings. Same multiset,
different order. Measured here, where all nine runtime scripts are byte-identical to the
package (`diff -rq` silent): four events flagged, and exactly the four another tool also
registers. The README names four such packs, so this is the ordinary case. Following the
advice rewrote `settings.json`, spent one of the ten backup slots, changed nothing, and
the condition came back — which is how an operator learns to stop reading a status
command. Our entry keeps its position now.

**The "one write path" guard hand-listed two files and missed the third.** It scanned
`lib/apply.js` and `bin/sshlg-skills.js`; `hooks/post-tool-use.js` is the file
`CLAUDE.md` records as having BEEN the second write path until 2026-08-30. The invariant
held in the code — the guard meant to keep it holding could not see the file with the
history. The corpus is discovered now, per this repository's own rule that guard corpora
are discovered and not listed, *because three hand-written lists in this family each
missed a shipped surface*.

Widening it surfaced three modules at once, and none is a defect: `backup.js` takes the
copy (requiring `protect()` above it is circular), `store.js` writes the pack's own JSON,
`turnstate.js` the per-turn files beside it. They are **named** rather than waved through
by a widened regex, and a second fixture holds that list to the tree — so a fourth module
writing outside `protect()` fails here instead of being discovered later by an operator
whose file went missing.

**The gitlink was the third coupled pin surface and the only one not under coordination.**
`skills.json`, the submodule pointer and the README row must move together, and the
validator refuses a commit where they disagree — so a concurrent session moving a pointer
turns the other session's tree red. `5bf4142` correctly dropped `skills/*/…` patterns
(a gitlink is one entry, not a subtree) and then concluded `skills.json` covers the
pointer. It does not: `git ls-files -s skills/super-ux` is a tracked entry a `skills/*`
pattern matches, and it is in `guardedFiles` now.

**A comment named two consumers of the copied manifest and neither was one.**
`lib/runtime.js` said `lib/plan.js` and the bin read `skills.json`; `plan.js` takes its
members as parameters and the bin never executes from the runtime tree. The real consumer
is the shadow guard in `hooks/pre-tool-use.js` — and its read was a bare swallow, so a
reader trimming the payload on the strength of that comment would have dropped the
manifest, the guard would have returned an empty id set, and it would have denied nothing
with no message. The guard the whole pack was written around, off, quietly.

It says so now — on **stderr**, not through `say()`: a missing manifest is a diagnostic,
not a verdict, and a hook answering `allow` to it would be deciding what it cannot know.
Still exit 0, still no permission decision.

## v1.16.0 — a phantom in the roster, and a module with no callers

Two findings from the seven-angle audit, each with a fixture watched failing first.

**The roster an agent is told to read carried a phantom.** A directory under a plugin's
`skills/` was counted as a skill whether or not it had a `SKILL.md`, and `super-ux`
ships `skills/references/` as a shared reference directory for its seven real skills —
so `toolkit`, the command the routing block MANDATES before substantial work, handed
back a skill that does not exist, from the family's own flagship pack, with a blank
description because there was no front matter to read. `519 skills reachable` was
`518`. The plain-copy scan is deliberately left alone: in `~/.claude/skills` a symlink
IS the skill, and the shadow detector must see it whether or not the target resolves.

**A module with no callers was shipping to every operator.** `lib/router-texts.js` had
in-degree 0 across `lib`, `hooks`, `bin` and `scripts` — the only orphan of 32 modules,
reachable from two test files and nothing else — while `files` ships all of `lib/` and
`runtime.sync` copies it into every operator's `~/.sshlg-skills/runtime/lib/`. Its own
header called itself *"the import path callers already use"*, and there were none. It
had already shipped **broken** once for exactly that reason: the tenth router arrived
with no export and nothing went red, because nothing consumed it.

It moves to `test/`, which is what it always was — sugar so two suites can read
`T.COPYWRITING` instead of `REGISTRY['copywriting'].text`. `test/` is outside `files`,
so it stops shipping; `npm pack --dry-run` no longer lists it. Deleting it outright
would have meant rewriting ~30 assertions in the tests that are then the thing being
trusted.

**The guard for that is the class, not the case, and its first version was a green that
meant nothing.** It matched the module name anywhere in a file and passed while the
orphan was still in `lib/`, because `routers-registry.js` names it in a comment about
where the text used to live. It reads `require(…)` now, in the three shapes this
codebase actually uses — including the dynamic `require(path.join(LIB, …))` the hooks
need.

**Deferred, with the reason measured.** The block contradicts itself about who owns
copy: the map table gives `super-ux` *"and how it sounds"* while the precedence table
gives *"how it sounds"* to `copywriting`. It is one string — and that string feeds
`super-ux`'s committed social card, so changing it turns the card check red and cannot
land without a `super-ux` release and a re-pin. That is `B-127`'s coupling, priced
rather than discovered halfway: it ships with the card, not before it. `B-131`.

## v1.15.1 — the family stops disowning its own members

`signature` is the command the routing block tells every agent to run before it
reports what it used — *"take them from `npx sshlg-skills signature --used …` instead
of typing the links"* — and the block names `super-ux`, `sheleg-dev`, `agent-stack`,
`telegram-dev` and `seo-llmo` as the things that get used. Passed any of those,
`signature` answered **«not a skill this family ships»**. Measured 2026-09-01: nine of
twenty-one member and router names did not resolve.

The cause is one conditional. `index()` keyed on each member's `skillNames` and fell
back to the member's own name **only when that list was empty** — but four of nine
members are called something none of their skills is called (`super-ux` ships seven,
and not one of them is `super-ux`). So the footer on a report a person is most likely
to forward printed the family disowning itself, which is exactly the failure this
module's own docstring says naming-over-dropping exists to prevent.

Router names are resolved from the registry's own `requires`, so the address is
**derived rather than listed** and a thirteenth router arrives already resolved. The
two that declare no member — `seo-llmo` and `evidence-docs` — are standing rules that
ship in no pack, which is what the block says about them in its own words; they point
at the bundle, because the rule exists by virtue of the routing block and the routing
block is written here. Inventing a member address for them would have been the quieter
error.

Fixtures 783 → 785, both watched failing first: the resolution one reported the nine
names, and the standing-rule one reported *"seo-llmo does not resolve at all"*.

## v1.15.0 — consent, misread in both directions

A seven-angle audit of the family, one agent per angle, produced 55 findings and none
of them was on a board. Two turned out to be the same defect from opposite sides, and
they are what this release fixes: **the pack wrote against a recorded refusal, and it
read an ordinary sentence as one.**

**It wrote where the answer was `no`.** `applyCursor` carried none of the three guards
`applyOne` runs, so `npx sshlg-skills update` created a 22 512-byte `alwaysApply: true`
rule on a machine whose `state.json` said `{"routers":"no"}`. Measured against a scratch
HOME: `CLAUDE.md` correctly reported `no-block`, and `sshlg-routing.mdc` was **created**
beside it. The suite was green over this because all five `applyCursor` fixtures pass
`consent: 'yes'` — nothing had ever asked what a refusal does. The guards now run only
where the rule is not there yet, so a rule already present is refreshed without
re-asking, exactly as a markdown target with a block already in it is; and no opt-out
sentinel is written for Cursor, because creating a rule file to say «declined» would put
a rule in the rules directory of a tool whose rules were just declined.

**It read `no` where nobody said it.** `optedOut` is one boolean for all twelve routers,
sticky for the session and silent — so a phrase that fires by accident does not narrow
the routing, it switches the whole enforcement layer off with nothing printed. `quick`
and `as is` were refusal phrases. Measured over thirteen prompts of ordinary work
language, they fired on six: «a quick win: add the paywall screen», «the quick brown
fox», «as the migration is risky, refactor the payment module first». `quick` becomes
`no pipeline`, `as is` is dropped, and the registry's own advertised lines move in the
same change — the coupling fixture reads those lines rather than restating them, and it
caught the two files being out of step mid-edit, which is the fixture working.

**Four more over-fire once each and are deliberately left** — `draft it`, `no docs`,
«как есть», «на словах». One hit apiece on a corpus written by the person proposing the
change is the shape of the corpus rather than evidence, and this family has rejected
that over-defence before. The measurement is on the board as `B-128`, with the mechanism
route named: require the phrase to be the sentence's own act rather than any substring,
measured through `test/evals/` rather than argued.

**The invariant that ran one way now runs both.** Two fixtures asserted that no refusal
is also a trigger; nothing asserted the converse. Fixtures 780 → 783, and all three were
watched failing against the old code first — the two `applyCursor` ones returned
`action: "created"`.

**Pins:** `make-skill` 0.25.3 → 0.26.0, `agent-stack` 0.22.0 → 0.23.0. Three surfaces
each, as always.

## v1.14.0 — six pins after the tails wave, and the card coupling resolved from the side that owns it

Wave 4 closed the family's last audit tails and B-113, the highest-priority row the
family carried. This pass serves what the members shipped and pays the one cost
B-127 named.

- **Six pins** — agent-stack 0.18.1 → **0.22.0**, telegram-dev 0.1.10 → **0.1.11**,
  seo-aeo-audit 0.25.8 → **0.25.9**, sheleg-dev 0.11.2 → **0.11.3**, agent-sync
  1.18.7 → **1.19.0**, task-pipeline 1.80.0 → **1.81.1**. make-skill (0.25.3),
  sheleg-design (1.58.2) and super-ux (0.52.3) were already current. Versions were
  read from the registry at cut time, not from a report.
- **B-127 closed from the umbrella side, which is the side that owns the cell.** The row
  said neither `LEGACY_FIT` setting reconciles the member's card with the umbrella's
  render, and it was right about the state it measured: it tested the v0.19.1 submodule
  against the *old* role cell, having ruled out shortening it because that edits the
  routing map. Shortening it is exactly what B-118's plan asked the umbrella to do
  first, so this pass does it: the `agent-stack` role reads **"orchestration, prompts,
  evals, protocols, and the LLM wallet"** — 60 characters against 91, and it names all
  four of that pack's skills where the old cell named three. With the cell shortened and
  `agent-stack` dropped from `LEGACY_FIT` (its retirement moment, as `scripts/site.js`
  already predicted in a comment), `test/site_test.js` passes on the v0.22.0 card:
  42 checks, byte-identical pixels. The two remaining `LEGACY_FIT` entries are still
  needed and the exactness fixture that proves it stays green.
- **The rule wave 4 paid two rounds for, recorded where releases are made**: cut the tag
  against a tree that already contains everything the release gate reads — the stamp
  included — and the cheapest way to know is to make the tag locally, run the suite and
  delete it again. `task-pipeline` burned `v1.81.0` on that class before proving it, and
  a second burn was caught by exactly that probe.

## v1.13.0 — the block this package writes into your file, finally measured

This package writes a routing block into an operator's instruction file and, until
today, **nothing anywhere asked whether that block routes.** `test/route_coverage.js`
looks like the check and is not: it calls `lib/triggers.js`, a deterministic matcher
over the *prompt*, and never reads the block's text. Delete a paragraph from every
router and it returns the identical number — a green that means nothing, which is
worse than no check at all. The same shape as `agent-evals` shipping 315 lines with
no statistics: the thing whose job is X could not measure X.

**`test/evals/` is the instrument.** Thirteen probes covering each router once plus
two where silence is the right answer, three arms generated from the registry, one
fresh agent per (arm, probe) pair — because a single agent shown every probe anchors
on its own earlier answers. `routing_eval.js` writes the arms and the dispatch list;
it deliberately does **not** call a model, and it is deliberately not a `_test.js`,
so `test/run.js` cannot pick it up. `routing_evals_test.js` **is** in the gate and
guards the artifact: probe shape, unique ids, at least one silence probe, every arm
keeping every refusal phrase, and every count `RESULTS.md` states recomputed against
the files rather than read. Three plants watched failing, each on its own branch.

**The first run is recorded, and it stopped a change rather than blessing one.** The
question that prompted it was whether the block could be trimmed — 72% of
`~/.claude/CLAUDE.md` is this block, and `~/.codex/AGENTS.md` sits at 74% of a 32 KB
cap. Result: **recall is untouched** — all three arms named the wanted route on
11/11 named probes, so the paragraphs do not carry the routing. But both trims route
**wider**, 21 routes against 23 and 24, and both extra hits land on the two probes
where silence was correct.

**A hypothesis was falsified by the arm run to confirm it.** The widening was
expected to come from compressing *the boundary* — the half that says NOT through
this. The `no-among` arm leaves every boundary intact and shows the same widening on
the same three probes, so the effect tracks the comparative paragraph instead.

**And the sample cannot establish any of it**: three probes wider, one tighter, a
two-sided sign test over four discordant pairs gives **p = 0.625**, at one run per
cell where `agent-evals/references/statistics.md` asks for three to five. So the
evidence authorised the next experiment and not the change, the trim was **not
shipped**, and `RESULTS.md` names the narrow rerun that would settle it. The saving
at stake was ~14.5 KB across four files — not the ~25 KB first estimated, because
the router texts are only part of the block.

Ratchets recomputed from the run: **46 suites, 780 fixtures**.

## v1.12.2 — the pin follows super-ux 0.52.3, and one count stops being wrong

- **`skills.json`: `super-ux` 0.52.2 → 0.52.3**, gitlink moved to that tag. It carries
  `validate_front_matter_is_yaml`, which parses all 30 of that member's shipped
  front-matter blocks with PyYAML — the class `sheleg-design` paid for twice in twelve
  days, ported rather than reinvented, with the fail-closed and empty-walk guards its
  history says carry the weight.
- **`super-ux`'s `desc` said "35-check copy linter" and the linter emits 41.** `list`
  prints that sentence, so the number was wrong wherever anyone read it. Recomputed with
  the member's own recorded Source command — `grep -o '"B[0-9]\{3\}"'
  plugins/super-ux/scripts/brand_lint.py | sort -u | wc -l` → 41 — and matching the member's
  own README and system map, both of which already say "41 deterministic checks". Two
  releases went past it, so it was not going to correct itself.

## v1.12.1 — the pin catches up with agent-stack 0.18.1, and the umbrella's gate caught what the member's could not

`agent-stack` shipped 0.18.0 and then 0.18.1 while this package still pinned 0.17.1.

**0.18.0 gave `agent-evals` its first `references/` file.** The skill carried 315 lines
about *what* to assert and said nothing anywhere about *how many times* — a grep over its
own text for the vocabulary of repetition and variance returned one hit, about escalation.
`references/statistics.md` is the missing layer: the noise band (`±8.98 pp` at n=100,
p=0.70, so a 73-vs-70 comparison is inside it), `pass@k` against `pass^k` and their
91-point gap on one agent, paired comparison with 3–5 seeds, and the harness as a **6 pp**
variable needing a floor *and* a ceiling. Its §5 trajectory rule moved **between** two
measurements rather than flipping — Anthropic's *"too rigid"* on order matching, and the
44% of safety violations a trajectory-blind grader misses.

**0.18.1 exists because this repository's validator refused 0.18.0's board.** The member's
`B-124` row landed in the three-column *"Open, and why"* table rather than the
eight-column ledger, carrying an unescaped `|` inside a grep pattern:

> `row B-124 has 12 cells against the 3 its own header declares — an unescaped ｜ inside a
> cell shifts every column after it, and Status then reads as whatever landed in its place`

`agent-stack`'s own `npm test` was **green on that row**. A member's board is checked here,
not there, and that asymmetry is how a documentation defect reached a tag. Recorded in the
member's changelog as well as this one, because the lesson belongs to both.

## v1.12.0 — eight pins after the tails wave, and the family's first executed evals

Wave 3 closed every audit tail across the nine members and, for the first time,
**ran** the eval suites every member had authored and never executed. This pass
serves what they shipped.

- **Eight pins** — super-ux 0.52.1 → **0.52.2**, task-pipeline 1.79.1 → **1.80.0**,
  agent-sync 1.18.6 → **1.18.7**, sheleg-design 1.58.1 → **1.58.2**, seo-aeo-audit
  0.25.7 → **0.25.8**, sheleg-dev 0.11.0 → **0.11.2**, agent-stack 0.17.0 →
  **0.17.1**, telegram-dev 0.1.9 → **0.1.10**. make-skill was already at 0.25.3 from
  a concurrent pass. Every submodule sits on its annotated release tag; `skills.json`
  and the README table carry the same nine strings the validator counts.
- **What the evals measured, now that they run.** Six members probed both a small and
  a large model with fresh blind sessions. Three findings no reading of the code could
  have produced: `agent-sync`'s "submodule finish" query routes nowhere on either model
  (0/3 each — the description carries no submodule literal, filed there as ASY-10);
  `sheleg-dev`'s "Explain what LCP means" false-fires `frontend-performance` in five of
  six runs; and `make-skill` drew zero false positives across all twenty-two near-miss
  negatives on both models, so the long-standing worry that its description steals
  turns is measured false while its inverse — the larger model answering `none` to two
  genuine positives — is measured true. Across three members the same pattern held:
  the small model, answering without loading the skill, reproduced the exact defect
  classes those skills' fixtures plant.

## v1.11.3 — the guard knew the class and fixed it one token too late

Four bypasses of `lib/hygiene.js`, all the same shape: **a parser that does not know
which token is the subcommand, because it does not know which flags consume the next
argument.**

- **`skills --agent claude update <member>` installed a family member unguarded.** The
  flag's value stands exactly where the verb is read, so `claude` became the verb,
  matched none of update/add/install, and `bareFamilyInstall` returned null. The file's
  own comment four lines above `skillsCli` already states this class — it is the stated
  reason `args` is *every* positional rather than the one that looks like the target —
  and the identical value lands one token earlier when the flag precedes the verb. The
  fix is not a flag table, which would track someone else's CLI and rot: the verb is a
  small vocabulary that belongs to us, so it is scanned for. Unknown verbs keep the old
  first-positional reading, so nothing recognised stops being recognised.
- **`skills \` + newline + `update <member>` did the same** — the continuation backslash
  survived tokenisation and was read as the verb.
- **`obsidian-wiki --vault <path> setup` was not recognised as setup**, nor the `-v`
  short form. `--vault` consumes its argument, so the vault PATH sat where the
  subcommand is read. The trailing form (`setup --vault /v`) was fixtured from the
  start; the leading one — the form the machine's own runbook uses — was not. This is
  the guard for the command that truncates `~/.obsidian-wiki/config`.
- **Widening it did not cost the near miss.** `obsidian-wiki --vault /Users/x/setup
  doctor` still reads false, because the subcommand is matched exactly and never through
  `bareName`, which would strip a path to its last segment. That fixture was green
  before the fix and is here so the fix cannot quietly widen past it.

**On the finding's provenance, because it matters how it was used.** It arrived from the
2026-08-31 harness harvest as *"shell safety is semantic parsing or nothing — directly
checkable against this repo's `lib/hygiene.js`, which would not see `find … -exec rm` or
`curl -o /etc/crontab`"*. **That is true and it is not a defect**: this guard's threat
model is three named machine habits, not destructive commands, and refusing to see `rm
-rf` is correct behaviour. The finding was checked before it was believed, re-aimed at
the guard that actually exists, and only then did it pay — four bypasses, in a different
place than claimed. An agent's report is a lead, not a verdict.

Ratchets recomputed from the run: **768 fixtures** (was 764).

## v1.11.2 — the pin catches up with make-skill 0.25.3, and the gate proved its own invariant

`make-skill` shipped 0.25.2 and then 0.25.3 while `skills.json` still said 0.25.1, so
`npx sshlg-skills list` named a version two releases behind what the plugin cache holds —
the same drift v1.11.1 closed for `super-ux`, one member over.

**0.25.3 is the release worth naming.** `references/authoring.md` had told skill authors
for four weeks that *"there is no built-in runner, so keep them in the repo as data and
run them yourself"*, and `claude plugin eval` had shipped — so the skill directed readers
to build a workaround for a solved problem, in a sentence that violated its own rule
*"No time-sensitive statements"* written 100 lines above it. The member's fix replaces the
absence with a dated measurement (Claude Code 2.1.236: every eval path prints
``plugin eval` is currently in early access`, writes nothing, exits 1) and adds
`THIRD_PARTY_CLAIMS`, which makes a registered claim about someone else's tool carry the
command that re-checks it. Found by an external reader of benchmark literature, not by
house review.

**The pin gate earned its keep again, mid-pass.** With `skills.json` moved to 0.25.3 and
the submodule pointer still on 0.25.1 — the state a `git submodule update --init` silently
restores — `npm test` went red on exactly that mismatch. *The pin is the promise*: the
validator reads the version out of the submodule rather than trusting `.gitmodules`, and
that is the failure it exists to catch. Three surfaces moved together: `skills.json`, the
pointer, the README row.

## v1.11.1 — the pin catches up with super-ux 0.52.1

`super-ux` published 0.52.0 and then 0.52.1, and `skills.json` still said 0.50.0. `list`
prints the pin, so until now the member's release was one this package could not see: an
agent comparing its install against `npx sshlg-skills list` was told 0.50.0 while its
plugin cache already held 0.52.x. That is the failure `CONTRIBUTING.md` records from
2026-07-29 with `agent-sync` 1.3.4, repeated.

- **`skills.json`: `super-ux` 0.50.0 → 0.52.1**, and the gitlink moved to that tag.
  Measured before the bump against each member's installed plugin version: super-ux was
  the only stale pin and the other eight were level, so this is one member and one
  concern. `--bump-pins` was deliberately not used — it fast-forwards every submodule to
  its tip, which is the untested combination the launcher's own policy refuses.
- What that release carries: humanization runs by default in every copywriting mode with
  its state recorded in `voice.md` and reported in `/ux` and `/brand`; three new references
  give the pack the assembly layer above its 241 tactics; `B062` judges a dash by its role
  rather than its codepoint; and the member's board went to zero.
- **This package's validator found a defect in the member's v0.52.0 tag while the pin was
  being prepared** — a board row with an unescaped `|` inside a backticked span, which
  shifted every column after it so `Status` machine-read as something else. The member
  shipped 0.52.1 for it, and this pins to that rather than to the tag that carried it.

## v1.11.0 — the card metric counts what it paints, and one rule stops carrying two unexplained names

Four findings of the 2026-08-29 family audit's cross-family pass (B-105 upstream,
XF-06, XF-09, XF-13), one release. Every committed card in the family keeps its
bytes — measured, not assumed.

- **`fitScale` now measures the width `drawText` actually paints** (B-105, filed
  upstream by sheleg-dev's board). The fit metric ignored the per-character
  tracking every tracked line is drawn with, so a long eyebrow chose a scale
  whose painted run overran the box it was fitted to — the sheleg-dev eyebrow
  painted to x=1199 of a 1200px canvas, 1 pixel from the edge and 83 past the
  padding box. `fitScale` takes the tracking as a parameter (default 0 — the
  legacy metric, exactly), `card()` threads it per line behind an explicit
  `fitTracking` flag, and `scripts/site.js` decides per card: the umbrella's own
  three cards and six of nine member cards fit with the corrected metric **and
  render byte-identically either way** — proven by building the site from the
  pre-fix and post-fix trees and diffing every PNG. The three whose pixels the
  corrected metric would repaint — `sheleg-design`, `sheleg-dev`, `agent-stack`
  — stay on the legacy fit through the named `LEGACY_FIT` gate, because their
  exact card pixels are committed in their own repositories and byte-checked by
  `test/site_test.js`; each leaves the gate when its own release recommits the
  card (board row B-118). A fixture asserts every gated entry still needs the
  gate, watched refusing a planted stale entry; two og-card fixtures pin the
  tracked metric and the B-105 eyebrow band, both watched failing against the
  pre-fix code (`scale 3 paints 1115px in 1032px`).
- **The `seo-llmo` rule now says it has two names** (XF-06). The operator's map
  lists the member `seo-aeo-audit`; the router table and the registry key say
  `seo-llmo`; nothing installable is named `seo-llmo`, and nothing said the two
  were one thing. The rule's text now states the alias where both names meet:
  `seo-llmo` is the standing rule, `/seo-aeo-audit` the skill that answers it,
  from the member the map lists. The key stays `seo-llmo` — it is persisted in
  operator configs (`routers.seo-llmo: off`), in section sentinels and in the
  site's anchors, so a rename would orphan every one of them.
- **`sheleg-dev`'s rule stops saying "paid"** (XF-13). The opening sentence
  framed the whole pack as "the integration layer under a paid product" while
  `error-tracking` and `frontend-performance` are unconditional — a free
  product still throws errors and still loads slowly — and the WHEN cell never
  carried the word. Now the text and the cell agree.
- **The double-fire comment on «аудит проекта» justifies itself honestly**
  (XF-09). It claimed both routes fire because "the work changes the
  repository" — false by project-audit's own rule, which says the audit is
  read-only and writes nothing. Re-justified: the findings leave as proposed
  board rows, and the pipeline is how a row that gets picked up reaches the
  repository — diagnosis and delivery, not two claims of the same write.

## v1.10.0 — nine members re-pinned in one pass, and ReAct routes by its phrase

The 2026-08-29/30 audit waves released every member; this pass makes the umbrella
serve what they shipped. Nothing here edits a member — pins, one role cell, and
one routing source moved.

- **Nine pins in one commit** — make-skill 0.24.0 → **0.25.1**, telegram-dev 0.1.8 →
  **0.1.9**, agent-stack 0.16.0 → **0.17.0**, seo-aeo-audit 0.25.6 → **0.25.7**,
  sheleg-dev 0.10.4 → **0.11.0**, super-ux 0.49.0 → **0.50.0**, sheleg-design 1.54.0 →
  **1.58.1** (1.58.0's front matter was not valid YAML — the umbrella's pin gate caught it, the member hotfixed and grew its own YAML-parse guard), agent-sync 1.18.4 → **1.18.6**,
  task-pipeline 1.78.4 → **1.79.1** (pinned only after the tag landed on npm — never
  by inference; its release burned v1.79.0 on the repo's own probe and survived two
  rebase-merge lessons its retro records). Each submodule sits on its annotated
  release tag; `skills.json` and the README table carry the same nine strings the
  validator counts.
- **`sheleg-dev`'s role cell says errors now** — `integrations: money in, tracking,
  errors, sign-in, speed`, the exact string the member's regenerated social card
  encodes (`test/site_test.js` compares the pixels byte-for-byte, so the cell and the
  card move together or not at all).
- **The ReAct residue from B-113 is closed** — agent-stack v0.17.0's description
  advertises the phrase forms, so `lib/triggers.js` now routes `react loop` and
  `react pattern` to `agent-stack`; «сделай форму логина на react» still reaches `[]`,
  and both directions are fixtures in `test/triggers_test.js`.

## v1.9.1 — the retro can be read in full again, and the last write outside the gate joins it

Three findings of the 2026-08-29 family audit (UM-01, UM-06, UM-07), shipped as one
maintenance pass. Nothing here changes a description, a trigger or the routing block.

- **The retrospective's standing contract is completable again.** `docs/evidence/retro.md`
  opened with *"Stage 0 of every run reads the standing instructions below in full"* and
  had grown to 155,084 bytes — 78% of it 30 dated run-record headings (2026-08-06 through
  2026-08-17) frozen below the in-force sections, so a full read (~38K tokens) could not
  complete in one 25K-cap tool call. The records moved **verbatim** to
  `docs/evidence/retro/2026-Q3.md`, the archive created for exactly this rotation: no id
  changed, no sentence reworded, SHA-256 of the moved block computed before the cut and
  re-computed from the archive after the append (`5bc1106a…d848`, both halves in the
  verification ledger). `retro.md` ships at 35,749 bytes — 34,465 at the cut, plus this
  release's own run stamp — standing instructions, Retired, and the Run stamps table as
  the index, with an end marker saying where "see below" went.
  The archive joins `test/validate.py`'s `LEDGER_DOCS`, so its 2 dead citations stay
  counted and disclosed on every run instead of vanishing with the move.
- **The one write path outside `protect()` now goes through it.** The
  `obsidian-wiki setup` restore in `hooks/post-tool-use.js` rewrote
  `~/.obsidian-wiki/config` with no copy of what it was about to overwrite — the second
  write path `CLAUDE.md`'s invariant says must not exist (UM-06). It routes through
  `protect()` now: the pre-write copy is taken **after** the pre-run snapshot is already
  in hand, and a copy that cannot be taken cancels the restore with the remedy and the
  snapshot path in the note, instead of degrading to "wrote anyway". Two e2e fixtures run
  the real hook as a process — both watched failing against the pre-fix hook — and the
  e2e HOME is realpath'd, because macOS's `/var → /private/var` symlink made the fixture
  compute a different backup key than the hook does and `latest()` found nothing.
- **B-07's waiver measurement re-stamped.** It said *8 commands, measured 2026-08-16*;
  the launcher has 12. Re-measured 2026-08-30: all 12 named by a fixture, the waiver
  holds, and both measurements stand in the row.
- Gate: `npm test` green at **45 suites / 760 fixtures** (+2, the restore-path e2e), the
  DOCMAP ratchet marker re-derived from the run — and the prose beside it, which had been
  hand-carrying 751 against a marker at 758, now restates the counted pair.

## v1.9.0 — the refusals the block advertised and the hook never parsed

The 2026-08-29 family audit measured the routing surface against the live matcher, and
four of its findings land here. Every "measured" below is a `node -e` run against
`lib/triggers.js` at `305d58e`, kept as a fixture so it cannot un-happen silently.

- **`sheleg-dev` now declines as "no wiring" / «без обвязки»** — the advertised
  «без интеграций» could never work: `интеграция` is `task-pipeline`'s own trigger and
  the stemmer fires it inside the refusal (`matches('без интеграций', 'интеграция')` →
  true), so «оплата подпиской, но без интеграций» routed to **both** task-pipeline and
  sheleg-dev instead of opting out. Same resolution as `project-audit`'s «без
  диагностики»: decline by another name, and the refusal line in the block now says why.
  The raw-containment clash fixture could not see a stem-level collision, so a
  **match-level clash check** now runs beside it — every refusal held against every
  trigger the way the runtime reads them.
- **Every advertised English refusal now opts out.** Eleven routers declared an English
  alias ("no brand", "no design", "as is", "draft it", "no docs", "on my word", …) that
  `REFUSALS` never carried — measured: `optedOut('no brand')` → false, and
  `'rewrite this, no brand'` routed to two crafts. The telegram pair was missing in
  **both** languages. All are in, plus the toolkit protocol's "no tooling" /
  «без инструментов» — and a new fixture reads the registry's own refusal lines (and the
  rendered protocol region) so a router gaining a phrase without teaching the matcher
  fails in the same change.
- **`error-tracking` is routable** — the pack's seventh skill sat in the map table with
  no router clause, no WHEN word and no hook source (the recorded B-81 shape, on one
  skill): `add Sentry` and «подключить Sentry» both reached `[]`. Now: the `sheleg-dev`
  router text enumerates it, the WHEN cell reads *money, tracking, **errors**, sign-in or
  speed*, and a hook source carries `sentry`, `error tracking`, «подключить sentry»,
  «трекинг ошибок» — zero description edits, every trigger already advertised. The
  coverage probe grows 85 → 88 prompts, 71 → 74 named.
- **The bare `react` trigger is out of `agent-stack`** — it meant ReAct and matched the
  framework: «сделай форму логина на react» → `["agent-stack"]`, measured. A lowercasing
  matcher cannot split the homograph, so the word is removed; the phrase forms wait on
  `agent-harness` advertising one, which is agent-stack's own release.
- **The launcher's README now documents all twelve verbs.** `signature` (shipped v1.7.0)
  and `humanizers` (shipped v1.8.0 riding `c888696`) had zero README mentions — this
  section is also `humanizers`' first CHANGELOG documentation as a command: it prints
  which anti-AI-writing skills this machine can reach, which modes each declares, and the
  false-positive caveat (>60% on non-native English writers — Liang et al., 2023) that
  prints whether or not one is installed. And `cmdHumanizers`' header comment claimed the
  humanization doctrine "ships in the block" — no router text mentions it, deliberately:
  the pass lives in `copywriting`'s own Humanize mode. The comment now says what is true.

## v1.8.0 — the thirty-eighth design, and the terrain is mapped

- `sheleg-design` advances to **1.54.0**. The `surveyor` pack, measured off an
  AI-visibility tracker: warm peach paper where an unseen terrain is mapped in
  contour lines, flat shadowless cards, a teal whose text-bearing steps climb the
  reference's own hover ladder, a pink that answers but may not speak, and the
  product appearing only as flat portraits. The catalogue link's pack count
  follows its glob and now reads 38.
- Also ships `c888696` — *feat(humanizers): a registry of anti-AI-writing skills,
  and the caveat that binds them* — which landed on main after v1.7.0 and rides
  this release; its own commit message is its record.

## v1.7.0 — a report can be screenshotted and still say where it came from

- **`npx sshlg-skills signature --used "<skill>=<what it did>,…"`** prints a one-line
  header and a short footer: what ran, where each skill lives, and one ask. `md`, `html`
  and `text`; `--no-star` for a report written inside the family's own repositories.
- **The links are looked up, never typed.** `evidence-docs` and `project-audit` live in the
  `task-pipeline` repository, `sheleg-design` in `sheleg-design-skill`,
  `agent-orchestrator` in `agent-stack` — an agent told to "link the skills you used"
  composes `github.com/ssheleg/evidence-docs` from memory and it 404s. The only thing a
  caller writes is what each skill DID. A plant that builds the URL from the member name
  instead of reading the declared `repo` is refused.
- It stays a **label**: one line up top, at most twelve at the bottom, no badges and no
  images — asserted, because a signature that announces itself louder than the finding is
  the one people strip out, and then it carries nothing at all.
- Two defects the fixtures found while being written: an unrecognised id **dropped the note
  the operator wrote for it** — we may not know the skill, but what it did is still their
  statement and the only usable part of that row — and the html arm needed its own escape
  test, because a note is free text landing inside markup.

## v1.6.1 — the star ask was wrong in three ways at once

Reported from a live session, and every clause below is a defect that session hit.

- **It fired where the family had done nothing.** The operator was killing stray Chrome
  processes; no family skill had run. The boundary said *"the work is substantial"*, which
  a long session of process cleanup satisfies — it never said *this family did the work*.
  Now: only if a family skill actually did, and explicitly not when the used-skills list
  the same region already requires comes out empty.
- **It named no repository.** The reply was *"which project?"* — an ask nobody can act on
  without a second turn. The address is in the line now.
- **It asked the author to star their own repository.** Nothing excluded the machine the
  family is developed on. Now it is silent inside the family's own repositories.

The bound that was already there — once per session, never repeated — stays, and for the
same reason: repeated per task it becomes the line a reader learns to skip, which costs
more than the ask is worth. Three plants, one per clause, each watched refusing.

## v1.6.0 — the installer says how the next version arrives

- **Install and update now close by naming the update model.** An installer that never
  mentions updates has still chosen one, and the model is *never*: the operator installs,
  the packs drift, nothing says so. The last line is now
  `npx sshlg-skills@latest update`, with the reason auto-update is off beside it.
- **Auto-update is off for this family on purpose, and the notice says so.** Claude Code
  carries a per-marketplace `autoUpdate` flag in `known_marketplaces.json` that is **not in
  the documented settings surface** — `/plugin` writes it, third-party installers write it
  directly, and `claude plugin marketplace add` never does. Measured 2026-08-28: of 20
  marketplaces on one machine, 2 carry it and 18 do not, ours among the 18. Turning it on
  would move each of the nine on its own clock and leave a combination nobody tested, which
  is the same reason this launcher takes no member argument.
- `lib/updatemodel.js` **reports and never writes.** That file belongs to the operator and
  to Claude Code; a launcher that flipped somebody's setting to match its own opinion is
  the class of act that destroyed `~/.claude/CLAUDE.md` twice. A fixture asserts the file is
  byte-identical after the notice runs, and a missing or corrupt file reports nothing and
  throws nothing — an install must not fail over its own closing note.
- `make-skill` advances to **0.24.0**, carrying the same reasoning as doctrine for every
  skill built after this, plus four plugin features that landed after it last read the docs:
  `archive` and `command` sources, entry-level `headersHelper` (which needs `strict: false`,
  and is a different field from the MCP one), and a `skills` path of `"."`.

## v1.5.0 — the whole family, on npm

- **All nine members advance**, and eight of the nine advance for the same reason: the
  `skills.sh` badge and the canonical `homepage` had landed on each member's `main` in an
  earlier cycle and stopped there. npm serves README and metadata from the last **publish**,
  so every package page still showed a badge-less README and a homepage pointing at GitHub.
  Found by auditing what each member had committed *after its own tag* — a dimension version
  numbers alone cannot show, because `pkg = npm = tag` was true for all nine while the
  content behind the tag was stale.
- `agent-stack` **0.16.0** carries the memory work: `memory-architecture.md`,
  `memory-lifecycle.md`, `memory-landscape.md` — the forms/functions/dynamics taxonomy, the
  four-stage retrieval pipeline the pack had two mentions of across 1,938 lines, the write
  path with each formation operation's cost stated, and the landscape with benchmarks and
  frontiers marked as frontiers.
- The rest are metadata releases with no behaviour change: `super-ux` 0.48.4,
  `task-pipeline` 1.78.4, `agent-sync` 1.18.4, `make-skill` 0.23.5, `seo-aeo-audit` 0.25.6,
  `sheleg-dev` 0.10.4, `telegram-dev` 0.1.8.

**What the audit cost, recorded because the next one will hit it again.** Bumping the three
obvious version files was not a release. Every member enforces its own re-confirmation:
`SKILL_VERSION` in seven scripts, a ledger section quoting the validator's *actual* output,
a `SKILL-CARD.md` row, a `## Shipped state` block, a changelog heading whose `v` prefix one
parser rejects, and a retro stamp. `task-pipeline` refused its own tag until v1.78.4 was
declared in *"Releases that carry no stamp"* — and that check fires only in `release.yml`,
because `validate.yml` ignores tag pushes and cannot see a tag that does not exist yet. A
fully green pull request still failed at release, which is exactly what that split is for.

## v1.4.3 — the same release, on a tag the guard accepts

- No content change against v1.4.2. That tag was pushed **lightweight**, the release
  workflow's B-93 guard refused it ("a lightweight tag hides the release"), and the
  tag ruleset forbids deleting or moving a `v*` tag — so v1.4.2 is a ghost the way
  sheleg-design's v1.51.0 is: nothing ever shipped under it, and this entry is where
  a reader learns why. The sheleg-design 1.53.0 pin ships here, on an annotated tag.

## v1.4.2 — the thirty-seventh design, and the demo drives itself

- `sheleg-design` advances to **1.53.0**. The `test-drive` pack, measured off a
  revenue-analytics front page: the live product embedded in drawn browser chrome as
  the page's set piece, a founder's handwritten margin, one coral split into two
  tokens because the reference's own CTA fails AA under white, controls lit by a
  four-layer shadow in their own hue, and a machine ladder that ignores the theme.
  The catalogue link's pack count follows its glob and now reads 37.

## v1.4.1 — agent-stack learns where agents come from

- `agent-stack` advances to **0.14.1**. The orchestrator gains
  `provider-lifecycle.md` — produced-once/bound-many, the production pipeline
  with its named-consumer gate, knowledge packs whose traps become planted
  fixtures, canary bindings with recorded promotion, the two-extension-mechanisms
  law, workspace lifecycle with the dependency projection, and fleet budgets
  with the run scheduler. `patterns.md` adds workspace-scale memory: the journal
  spine, projections carrying embedding-model versions, isolation at the API,
  promotion with decay. The harness audit's tools track now asks required /
  installed / loaded. Distilled from the Passion Code fabric design review of
  2026-08-27. (The member's v0.14.0 tag was burned unreachable by branch rules;
  the same content ships as 0.14.1.)
## v1.4.0 — look at the toolbox before reaching into it

- **`npx sshlg-skills toolkit` — what this machine can actually reach.** An agent picking
  tools for a task was picking from the routing block, and the block names nine packs. On
  the machine this was written on that is **28 of 494** reachable skills: 363 plain copies
  plus 129 from 21 enabled plugins. The other 466 were invisible rather than considered and
  rejected, so a task wanting somebody else's `pdf` or `xlsx` reached for a router or for
  nothing.
- It is an **index, not a dump** — providers with counts, opened one at a time with
  `--expand`, because printing 494 descriptions costs more than the work it informs.
  `--for "<task>"` adds a shortlist ranked by term overlap against each skill's own
  advertised description, and **the output says in its own words that this is a shortlist
  and not a decision**: a ranked list reads as an answer, and this one cannot tell two
  senses of a word apart. Its first run found a foreign `seo-audit` ranking above the
  family's own `seo-aeo-audit` — the collision the family had no way to see.
- The walk is **not** reimplemented. It imports `conflicts.readSkills()`, and a fixture
  asserts the two exports are the same function: two walks answer "what is installed"
  identically until somebody fixes one of them.
- **The routing block gains a `PROTOCOL` region**, and it is doctrine rather than a hook on
  purpose. A hook injecting this per task is the mechanism the block already warns about two
  paragraphs above it — `superpowers` prints its skill from a `SessionStart` hook and
  outcompeted this family's routing in live sessions, which is why it is disabled on the
  machine this was written on. The block is already loaded, so doctrine placed in it costs
  nothing extra, and a family that answered its competitor's problem by copying its method
  would deserve the same treatment.
- What the region asks for: measure before choosing, **print the plan and carry on without
  waiting for approval** — it is stated so the route can be corrected, not confirmed — and
  when the work is finished print what was **actually** used, family or foreign, so a
  repeated collision becomes visible to a retrospective that would otherwise keep proposing
  the same map. The star ask is bounded to **once per session**: repeated per task it becomes
  the line a reader learns to skip, which costs more than the ask is worth.
- **It states no count of its own.** The first draft read *"490 against 28, where the text
  was written"* — true of one machine, written into a file on every other. How many there
  are belongs to the command, and a fixture fails on any two-digit number returning to the
  region.
- Both upgrade paths are covered, because the map shipped once with only a refresh and every
  existing machine silently stayed on the old block: a block carrying the map but not this
  one arrives at the right place, a block carrying neither gets both in order, and three
  consecutive writes leave exactly one copy in a file that has no version control behind it.
  Four plants were watched refusing.

## v1.3.6 — the ledger for the pass, and one hub stated everywhere

- `sheleg-design` advances to **1.52.0**. Its published catalogue no longer opens on a
  menu: the front door IS the pack gallery, behind a tab strip of three real screens
  (Designs, Audit, Method), each a URL of its own with its whole content in the HTML.
- That release also carries the machine layer the catalogue was missing — an `ItemList`
  of all thirty-six packs with per-pack anchors, one publisher node every page points at
  by `@id`, a 404 and a sitemap of only indexable screens — plus two defects the pass
  found in the pages it replaced: a page emitting its canonical twice, and a dark-field
  count that was wrong because the gallery could not parse `oklch()`.
- Two shipped packs were corrected in the same release, both for pairings no structural
  gate can see: a card that painted white on white inside an inverted section, and two
  focus rings that disappeared entirely in a browser without `color-mix()`.

- **`docs/evidence/verification.md` gains the SEO section this work owed it.** Thirteen
  rows, and three of them are corrections rather than shipments: the previous audit
  recorded Search Console as having *no credential* when the credential existed and the
  gates were a quota project plus a domain property; this pass shipped a stripper into the
  generator that bled a Russian keyword list into `/skills/seo-aeo-audit/` and caught it by
  asserting the shape of all 28 briefs rather than by reading them; and a finding raised at
  med-high — the umbrella's `skills.sh` 404 — was **retracted**, because the umbrella
  tracks no skills and a listing would advertise an install path that does not exist.
- The counted-claims registry refused the section before it could ship with the wrong
  arithmetic: `ledger rows` said 435 against a tree of 448. The pair is recomputed, which
  is the whole point of registering it.
- **`homepage` now names the same hub on every surface.** Nine of the ten packages sent an
  npm reader to GitHub and the tenth sent them to the site, while all ten GitHub
  repositories already declared `skills.sshlg.me`. `repository` still names the source and
  is unchanged. All ten targets were resolved before the field was written. **No member
  version moved for it** — the field only takes effect on publish, so it travels with each
  member's next release rather than justifying nine cut for one line.
- `task-pipeline` advances to the pin carrying the `skills.sh` badge, completing it across
  all nine members. Its own `validate` is 444 steps and took **1h18m** twice — once for the
  badge and again for the homepage after the rebase — which is why it landed last both times.
- **`scripts/check-traffic-token.sh` asks whether a token actually works before it becomes a
  secret.** Repository traffic is admin-only, and a fine-grained PAT grants it only with
  `Administration: Read-only` on *each* of the ten repositories — a token that reads every
  repo's code perfectly still returns 403 here. Inside CI that failure is reported per
  repository but reads like a quiet week, so the token is tested against all ten first. The
  value is read with `read -rs`, never reaches an argument, an env file or the shell history,
  and nothing is written.

**What v1.3.5 actually carried, stated here because its own notes did not.** That section
describes one style pack, and the tag swept up four commits nobody had written notes for:
the pack pages that began saying what each skill they ship does (prose share 35.2% → 41.8%
at worst, 58.6% → 76.1% at best, measured on the served HTML), the family traffic
instrument and its ledger, the 2026-08-27 audit and plan, and eight member pins. Two
sessions were releasing at once — the condition `docs/AGENT_SYNC.md` was written for — and
the tag won the race against the notes. Nothing shipped that should not have; the record of
*why* was simply thinner than the release. It is corrected by naming it rather than by
rewriting that section.

## v1.3.5 — the thirty-sixth style pack reaches the shelf

- `sheleg-design` advances to **1.51.1**, which adds `deskmate`: a warm beige
  field lit from one source above the top edge, one four-stop ramp doing three
  jobs, a 56px pill against 32px slabs, and a framed transcript whose quoted chat
  client keeps its own face, ink and status colours in a namespace of their own.
  For products sold as a colleague rather than a tool.
- The catalogue link on this shelf counts the packs from the member's own tree, so
  the number it advertises moves with the pin rather than with a hand-typed tally —
  36 now.
- `v1.51.0` of that member is a ghost tag: it was pushed before its branch, the
  member's release workflow refused it on reachability, and a `v*` tag cannot be
  moved there. Nothing was ever published under it; the pin names 1.51.1.

## v1.3.4 — the public shelf becomes one system

- Every member now opens with one promise, one install command and one concrete
  invocation; each also ships a root `SKILL-CARD.md`, schema-validated trigger
  and scenario fixtures, and a committed 1200×630 social card.
- The umbrella owns a shared public voice pack and generates version-independent
  social cards for all nine members. Its site test compares every committed card's
  decoded pixels with the generator output, remaining strict across zlib runtimes
  that legitimately encode those pixels with different bytes. A change to that
  gate now retriggers Pages, so repairing a failed page build cannot leave the
  corrected site undeployed.
- Member CI now runs the pinned make-skill house audit plus eval and social-card
  guards. The member pins advance to the nine patch releases carrying that
  contract.

## v1.3.3 — the two most quotable pages had an entity attached to nothing

With the walker repaired, the post-deploy probe reported what v1.3.2 could not
see: on `/agents/` and `/routing/` the publisher node stood alone. Their structured
data was a `FAQPage` and a `BreadcrumbList` — and a breadcrumb says where a page
sits, nothing about what it is or who stands behind it — so every content node on
the two pages an answer engine is likeliest to quote was **anonymous**, with a
`Person` beside it that nothing referenced.

`/routing/` now carries a `WebPage` node of its own, the `FAQPage` and the front
page's `ItemList` name their author, and all three reference the one `@id`.

**The fixture's own `refsSeen > 0` was counted for the whole site, so it was green
throughout.** One page with a reference satisfied it for all thirteen. Counted per
page now — and moving it inside the loop immediately found a third page,
`404.html`, which is the point of the change.

**The 404 is `noindex` now**, on its own merits: GitHub Pages serves it with a real
404 status, but a host serving that body with 200 during a migration would put a
page reading *"That page is not here"* into the index under the site's own name.
The authorship rule exempts it — keyed on the **declared** `noindex`, never on the
filename, because an exemption spelled `rel !== '404.html'` is a rule with a hole
named after one file and the next such page arrives unexamined. The exemption is
asserted to cover exactly one page.

Six plants across this version and the last, each watched failing. One of them
planted nothing on its first run and said so rather than counting as a pass — the
`assert` that the source actually changed is why.

## v1.3.2 — half of yesterday's fixture could not run, and the live page said so

v1.3.1 shipped a check asserting that every `Person` reference carries `@id` and
nothing else. **That half of it was unreachable.** A reference is `{"@id": …}` with
no `@type`, and the walker collected only nodes where `@type === 'Person'` — so it
never saw a single reference, and the id-match assertion was dead code. A wrong id
in an author reference would have passed.

Found by the live page, not by reading it: the post-deploy probe printed `refs=0`
on all five templates, which is impossible for a site that emits two references per
page. The count was the walker, not the site.

The walker now also collects the value of any `author`, `publisher`, `creator` or
`maintainer` key, and the check ends with `refsSeen > 0` — because without that line
it passes on a site emitting no references at all, which is exactly the state that
hid the defect. Three plants, each caught: a reference pointing at a **different**
person id (the one v1.3.1 could not see), a reference that re-describes the person,
and every reference deleted.

Two versions in a row where the finding was in the instrument rather than the
subject. That is now written into `docs/evidence/retro.md` as a standing
instruction: **a probe reporting zero is a claim about the probe until the probe has
been shown finding one.**

## v1.3.1 — the pass shipped the defect it was about, and the check that finds it did not exist

Post-deploy verification of v1.3.0 found **two `Person` nodes on the front page**
with no id linking them: the layout's publisher, plus an inline copy under
`WebSite.author` and another under `SoftwareApplication.author`. That is not one
entity stated twice — it is two candidates a consumer has to guess are the same,
which is precisely what v1.3.0 shipped to fix. One `@id` now
(`https://skills.sshlg.me/#person`); every other reference is `{"@id": …}` and
describes nothing.

**`test/site_test.js` had thirty checks and none of them parsed the structured
data.** That is why it shipped. Two fixtures now `JSON.parse` every `ld+json` block
on every built page and walk the objects: one asserts each page carries an
identified publisher, the other that exactly one node *describes* the person and
every other reference carries `@id` and nothing else. Both were watched failing
against planted defects before being kept — re-describing the person fails one,
removing the `@id` fails two.

**The instrument note, recorded because it is the more useful half.** The first
post-deploy check reported the entity missing from all four pages, and it was
wrong: the pattern had a space in `"@type": "Person"` and the served JSON is
minified. **The grep was broken, not the site.** A check that greps rendered HTML
for a formatted substring is testing the formatter — which is also why the new
fixtures parse rather than match. It re-opens yesterday's `faq-schema-partial`
disagreement as less certain than it was recorded: an instrument that disagreed
with a hand-check was resolved in the site's favour once today, and the cause was
the pattern.

## v1.3.0 — the page most likely to be quoted was the one saying least about itself

An audit of the live site, measured rather than recalled. Two leaks and one gain
shipped; one gain is written down and deliberately not taken.

**The author entity was on two of four templates.** `/` and `/skills/{slug}/`
carried it; `/agents/` and `/routing/` carried a `BreadcrumbList` and nothing else
— so the page that exists to answer *"does this run in my agent?"*, the one an
answer engine is likeliest to quote, told it nothing about who publishes it. The
`Person` node with its `sameAs` set is now emitted by the **layout**, which is the
only place a new template cannot arrive without it.

**`/agents/` repeated the front page's whole nine-card grid.** Its job is one
table; the trailing duplicate diluted it and cost 378 words of link text. Replaced
with a chip row and one link to the descriptions. Measured effect on the read
budget — the share of the first ~5700 characters that is content rather than link
markers, which is one engine's median window and so a `FIELD` tier finding:
**54.5% → 78.4%**, and the `high` severity is gone.

**The answers had no questions.** Five questions the page actually gets asked are
now visible text on it, and the `FAQPage` node is built **from the same array the
page renders** — markup over content a reader cannot see is the thing the audit
skill refuses, and building both from one source is what stops them drifting.

**`/` is still at 47.9% and that is on purpose.** The driver there is the same card
grid — but on the front page that grid *is* the page's job. Moving it below the
install block would trade an engine's first read against the reader's, which is a
content decision with a real cost, so `docs/seo/plan-2026-08-26.md` records it as
open with the two options rather than taking it unilaterally.

**One instrument disagreement, recorded rather than argued away.** `page_audit.py`
reports one of five declared answers as missing from the served body. Under the
rule the script documents — first 60 characters, collapsed, lowercased — all five
match, reproduced against the built file, and the page is 32 KB so truncation is
not the cause. The property that matters was verified independently and holds:
every marked-up question and answer appears verbatim in the body. The page was not
mutated further to satisfy an instrument whose disagreement could not be
reproduced.

`docs/seo/audit-2026-08-26.md` also names what could **not** be checked: no Search
Console, no second engine, no analytics, no crawl export — so orphans, click depth
and declared-vs-indexed are unknown, and nothing here claims an engine behaved
differently. Only that the page offers it more.

## v1.2.1 — the pin catches up with what the run printed

`task-pipeline` **1.77.0 → 1.78.0**, published and serving. The member release
removed a person's name from the two lines the pipeline prints at run time — the
banner before its first question and the sign-off — and put the repository and the
site in the sign-off instead. Its flow diagram also reads top to bottom now and
carries a linear-curve directive, because GitHub's mermaid was failing the two long
dotted returns with *"could not find a suitable point for the given distance"*.

**The pin moved only after the registry served it, by identity rather than by
recency.** A watch on `--limit 1` answers about whatever finished last, which is
standing instruction #9 and the reason this one polled the run for its own tag and
then read `dist-tags.latest` from the registry directly.

## v1.2.0 — the site is built from one of the packs it sells

The design was decided by `sheleg-design`, not by taste, and the pack it picked is
**`workbench`** — its token layer copied verbatim from `tokens/workbench.css` and
consumed as `var(--…)`. Measured after the change: **18 hex values in the
generator's CSS, 18 of them inside a token declaration, 0 ad-hoc.** That is the
craft bar's first rule, and it is now checkable rather than claimed.

**The pack whose register matched was refused, on its own words.** `field-notes` is
for *"an open-source or developer product sold on auditability"*, which is this
family's entire pitch. Its palette section also says the dawn gradient has no dark
twin and **"do not ship the hero in dark"** — and this site is dark. The register
lost to the constraint, and the `sheleg-design` page now says so in public.

Seven weaknesses were named from a screenshot of the live page before anything was
touched, and each has a fix that can be pointed at:

- **the right 40% of the viewport was empty at every width** → the hero is a two-column
  grid, and the right column is the **signature element**: the commands that prove
  what the page claims, opposite the claim. `workbench` is the `core` contract and
  declines `## Signature element`, so that is authored and declared, not inherited.
- **`--bg` and `--surface` were one value apart** (`#0e0f11` / `#141519`) → the pack's
  three-step ladder `#0f1218 / #161b24 / #1b212c` separates the sections without the
  hairlines doing all the work.
- **nine identical cards** → differentiated by structure and a word — each card's foot
  names the route it owns, `/task-pipeline`, in mono. Not by hue: the pack bans a
  semantic colour used decoratively, and the amber role line was exactly that.
- **the strongest claim looked like the weakest** → `0` dependencies takes `--ok`,
  which is a *state*, not decoration.
- **card copy ended mid-phrase** — *"every distribution…"*, *"with fallback and…"* →
  the cap now prefers a sentence boundary and never ends on a dangling conjunction.

**Amber came back in through the side door and was removed again.** Mapping the social
card's palette onto the token layer put the eyebrow on `--warn`, which is the pack's
banned use. `--warn` is now absent from the card generator entirely, so it has no way in.

The `sheleg-design` page shows the eight tokens this page consumes, and states both
decisions the `core` contract required saying out loud.

Rendered at 1440, 768 and 390 before shipping. The 390 shot appeared to overflow; a
real engine measured `scrollWidth` 390 against a 390 viewport with zero overflowing
elements — the screenshot path was wrong, not the CSS, which is standing instruction
#11 doing its job.

## v1.1.0 — a page that answers "will this run in my agent?"

The one question a reader arrives with had no page. `/agents/` answers it: every
named agent, the channel the skills reach it through, **the path that agent
actually reads**, and the thing worth knowing about each — because "it did not
show up" is nearly always a path question.

Fourteen agents named, and the roster is **data in `skills.json`**, not a table
typed into a template: a hand-kept list is the first thing to go stale when the
launcher's default set changes, and the site already learned that lesson from a
pack count it wrote by hand.

**DeepSeek Harness gets its own section**, because it is the one that surprises
people: nothing to install beyond the ordinary command and no plugin to write, the
two commands that establish it rather than assert it, the six discovery roots with
their ranks, and the consequence nobody expects — a project-local `.dsh/skills`
**outranks** the installed copy, which is the same shadowing trap Claude Code has.

The page carries its own social card, is in the sitemap and the navigation, and
`llms.txt` gained an agents section, since "which agents support this" is exactly
the question an answer engine gets asked.

## v1.0.2 — sheleg-design 1.50.0

`onionskin`, the thirty-fifth pack: two bases where everything quiet is an alpha of one,
so the pack ships no grey ramp at all — and at 96.5% zero radius, the squarest page in
the library.

## v1.0.1 — the pin guard called a tagged commit collectable, in the one job that clones shallow

The v1.0.0 release went red on its own structural validator while the identical
check passed in `validate`. Two causes, both in the guard rather than in the
tree:

- **A tag is a permanent ref and the guard did not count one.** It read
  `refs/heads` and `refs/remotes` only, so `telegram-dev` pinned at its own
  `v0.1.3` looked reachable from nothing — correct by the letter, wrong by the
  reason it states, which is collectability. `refs/tags` is in the list now, and
  the CI plant reads the same three namespaces so it cannot claim a plant failed
  to land for a commit the guard would rightly accept.
- **A shallow clone cannot answer the question at all.** `release.yml` clones
  submodules at depth 1 and `validate.yml` at depth 0, which is exactly why one
  job failed and the other passed on the same commit: with no history fetched,
  no ref can be shown to contain HEAD and every pin looks orphaned. That case now
  discloses instead of failing — a check that cannot look must not read as one
  that looked.

The plant still refuses the real defect: an empty commit on a detached HEAD held
by no branch, no remote and no tag is rejected, watched locally before this
shipped.

## v1.0.0 — the family runs in DeepSeek Harness, and it needed no plugin

`dsh` reads the Agent Skills standard directly. Its local provider scans
`<agentsHome>/skills` at **rank 500** — which is `~/.agents/skills`, the
directory the vercel skills CLI has been installing this family into since the
first release. Verified on this machine on 2026-08-25:
`~/.agents/skills/<name>/SKILL.md` resolves with its `references/` and
`fixtures/` beside it, for all 28 skills — and the subsystem that reads them is
in the harness's **default** profile rather than an optional add-on:
`dsh --profile web --dump-default-config` lists `@deepseek-ai/dsh-skill`,
`dsh-skill-filesystem` and `dsh-tool-skill`. **Nothing was built. The work was
finding out that nothing needed to be, and then proving it twice.**

What is recorded rather than assumed, from the harness's own skills-subsystem
document read the same day:

- **Discovery is layered and nearest-wins:** `<projectRoot>/.dsh/skills` (100),
  `<projectRoot>/.agents/skills` (200), `customSkillDirs` (300),
  `<dshHome>/skills` (400), `<agentsHome>/skills` (500), bundled (600). A
  project-local copy **overrides** the installed one — the same shadowing trap
  Claude Code has, and the same remedy this repository already automates: one
  channel per skill.
- **`disable-model-invocation` and `user-invocable`** are the two front-matter
  keys it reads, both defaulting to `true`. This family ships neither, so every
  skill is model- and user-invocable there without a change.

**A skill is not a `dsh` plugin, and the README says so.** In that harness a
plugin is a Cordis module exporting `apply(ctx)`; skills are loaded *by* one,
`dsh-skill-filesystem`. All ten repositories now carry the **`dsh-plugin`**
topic, which is the discovery channel the project asks for, and **`dsh-skill`**,
which is what they actually are — 11 651 repositories carry the first and 119
the second, so the accurate tag is also the one nobody would find them under
alone.

The version is 1.0.0 because the claim on the tin is now true everywhere it is
made: nine members, twelve routers, four instruction files, a public site and
two harnesses that load the same directory.

## v0.99.0 — a ninth member: Telegram, split by the API each surface speaks

`telegram-dev` v0.1.1, three skills. Telegram is three products behind one brand
and the expensive mistakes come from treating them as one, so the pack draws the
line first and puts each seam on the correct side of it.

- **`telegram-bots`** — the official HTTP Bot API. `update_id` is the only
  idempotency key an update carries, and a webhook retry, a poller redelivery or
  a crash between "work done" and "offset confirmed" all produce the same event
  twice. Measured across eight live Telegram bots on this machine on 2026-08-25:
  **zero of eight deduplicate on it.** Also the `allowed_updates` default that
  subscribes you to everything *except* `chat_member` and the two reaction types
  while answering `ok: true`, and Telegram Stars, where `answerPreCheckoutQuery`
  has **ten seconds** and the grant belongs to `successful_payment`.
- **`telegram-userbots`** — MTProto and Telethon. A session file is a logged-in
  person: full access, no password, no 2FA prompt, and an account that can be
  banned in a way a token cannot. The skill opens with whether a user account is
  needed at all, because a 21 MB file is a local Bot API server rather than a
  permanent liability. Measured here: **three of six** Telethon projects handle
  `FloodWaitError`; five of five gitignore the session and none has one tracked.
- **`telegram-miniapps`** — the web layer, whose entire security model is one
  signed query string. The verification algorithm ships as a **runnable fixture**
  with nine checks that watch it refuse a tampered user id, a stale `auth_date`,
  a re-serialised `user` field and a key derivation applied backwards.

The twelfth router carries it, and the trigger table can name it — a member in
the map and not in the routes is how `agent-stack` went five days unrouted, and
`test/route_coverage.js` exists because of that.

**A count typed by hand goes stale on the ninth member.** Every member README
said "all 8 skills"; the number is gone rather than corrected, in all nine.

**The plant sweep had a hole, and the ninth member found it.**
`test/advertised_plants.py` removed the phrase case-sensitively, and
`telegram-dev`'s description says *"auditing a Telegram bot"* in prose while
listing `"telegram bot"` as a trigger. The quoted one went, the prose one stayed,
the member's guard correctly reported the phrase as still advertised — and the
sweep read that as the guard failing to fire. It now removes every occurrence
regardless of case, which also moved which trigger two other members are planted
with. Nine of nine refuse the drop.

Ratchet: 38 suites, 662 → 667 fixtures, 8 → 9 pinned members.

## v0.98.1 — the site has its own address

`skills.sshlg.me`. A `CNAME` to `ssheleg.github.io`, deliberately **DNS-only**: GitHub
issues the certificate by resolving the name itself, and an orange-cloud proxy in front of
Pages' enforced HTTPS is the documented way to get a redirect loop. Certificate approved,
HTTPS enforced, the old `ssheleg.github.io/sshlg-skills` URLs redirect.

**The host is one constant, and the base path is derived from it.** `scripts/site.js`
computes `BASE` from `SITE` — `/` on a custom domain, `/<repo>/` on a `github.io` project
site — because the 404 page is the only page that cannot use relative links, and a
hardcoded `/sshlg-skills/` there turns a working 404 into a 404 with dead links the day
the domain moves. That is now a fixture rather than a comment: the 404's links must start
at the base `SITE` implies, whatever `SITE` says.

Eight member READMEs and nine repository homepages follow. A redirect is a fact about
today; a link is a promise.

## v0.98.0 — the family gets a front door, built from its own manifest

Eight skill packs with nothing a person could read without cloning a repository. There is
now a site — one page per member, one page carrying every routing rule verbatim, an
`llms.txt` for the machines that will quote it, and the two calls to action that were
missing everywhere: follow the author on X in one click, and get the packs on GitHub.

**It restates nothing.** `scripts/site.js` renders `skills.json` and
`lib/routers-registry.js` — the same two files the launcher and the operator's routing
block are generated from. A version, an install identifier, a routing rule, a refusal
phrase: read at build time or not on the page at all. A site that retyped any of it would
be the ninth home of a fact this repository already keeps in one place, and the ninth home
is the one that goes stale.

**It is never committed.** `.github/workflows/pages.yml` gates on the whole `validate`
suite through `workflow_call`, then builds and deploys. A generated page in git drifts
from the data it claims to render; a page built from the tree cannot. The workflow reads
the artifact twice more before it ships — every internal address must resolve in the bytes
being uploaded, and nothing may be fetched from another host, because "no services, no
telemetry, no API keys" is the pack's own claim and a CDN on that page refutes it.

`test/site_test.js` — 28 fixtures, the 37th suite — is the half that runs here. It builds
into a temp directory and fails when a page states a version `skills.json` does not pin,
when an internal link does not resolve, when a page hands a reader a launcher command
`bin/sshlg-skills.js` does not dispatch (`doctor` reads exactly like the real ones and
exits 2), when a copyable command exists only inside its Copy button, when a follow
control has no working `href` for a reader with JS off, or when the build is not
byte-identical twice from the same tree.

**The follow button is an enhancement, not a requirement.** The anchor carries the real
`x.com/intent/follow` URL, so with JS off, on a narrow screen, or with the popup blocked,
the click is an ordinary navigation and the dialog still opens. The popup only wins when
`window.open` actually returned a window — `preventDefault` is conditional on it — and
`original_referer` is added in the browser, because only the browser knows which page the
reader clicked from.

**Pinned with this release:** `sheleg-dev` **0.9.2 → 0.10.0**, published and tagged — the
cancel-flow save offer. Stripe's customer portal shows a coupon card when the session
carries `flow_data[subscription_cancel][retention]`, and two things about it are money: a
`duration=once` discount is removed from `subscription.discounts` the moment its invoice
finalizes, so asking Stripe whether this customer was already discounted answers no every
cycle; and under flexible `billing_mode` a portal cancellation sets `cancel_at` and leaves
`cancel_at_period_end` false, so a banner reading that boolean tells a customer who
cancelled ten seconds ago that their plan renews.

**A count on a published page is derived, and derived from the right files.** An
`extraLink` label may carry `{n}` with a `countGlob` and a `countExclude`;
`scripts/site.js` counts the member's own tree at build time and refuses to build when it
cannot. Three readings were needed to get one number right: the label said **34** by hand,
the naive glob counted **35**, and the directory holds the template a pack is written from
beside the packs. Only reading the two published pages against each other showed it.

Ratchet: 36 → 38 suites, 620 → 662 fixtures.

## v0.97.0 — a README may name a command, not claim one

Seven members move together, and one new guard holds the reason.

Measured against the published tarballs on 2026-08-25: `task-pipeline-skill` and
`@ssheleg/agent-sync` both told a reader to run `npm test`, and neither ships a `test/`
directory — `npm pack` lists 96 and 32 files with nothing under it. Six of the eight members
presented such a command in a fenced block. So this family's own dead-address rule was being
broken inside its own distribution, by the documents that state the rule.

Shipping the suite does not fix it: the plants live in `.github/workflows/`, and no packaging
npm can express puts a workflow in a tarball. The READMEs name where the command runs instead,
beside a marker, and `check_a_shipped_readme_does_not_claim_a_command_the_package_cannot_run`
refuses a member that claims one without it. Scoped to fenced blocks deliberately —
`make-skill` and `super-ux` describe `test/validate.py` and ask nobody to run it, and a guard
that fires on correct documents teaches a team to satisfy it without reading why. Watched
failing with the marker stripped from `agent-stack`.

What the members carry with them:

- **agent-sync 1.17.0** — the SessionStart hook had never once established a session identity:
  it required the id in its ENVIRONMENT while Claude Code delivers it on stdin as JSON. So the
  `shared` fallback that makes an expired lease unattributable was not a fallback, it was the
  only path. Also: the ledger's own guard demanded every dated row quote the CURRENT version,
  so each release rewrote history to satisfy it — two rows restored from git.
- **task-pipeline 1.77.0** — a version MENTIONED in the release-gap section counted as a
  declaration that the release carries no stamp. Declarations are bold now.
- **make-skill 0.23.1, seo-aeo-audit 0.25.1, agent-stack 0.13.2** — the residue scan read the
  shared `$TMPDIR` by prefix, so another session's trees and an earlier run's deliberately kept
  evidence both read as this run's leak.
- **sheleg-design 1.49.1, sheleg-dev 0.9.2** — the README scope statement.

Guards: 27 → **28**.

## v0.96.4 — sheleg-design 1.49.0, and sheleg-dev's half-landed release completed

`rimlight`, the thirty-fourth pack: elevation made of coloured light rather than
shadow — a sixteen-layer rig, six layers lit and ten held at alpha 0 — measured off a
design studio's own service page.

**`sheleg-dev` was pinned at 0.8.0 with its submodule at v0.9.1**, so a released
version carrying a whole new skill (`error-tracking`) was invisible to `list`, to
`update` and to the family table — which is the exact failure the catalogue rule
exists to prevent. Pin, submodule, `skillNames` and the README row now agree at 0.9.1.

**And `check_desc_moves_with_skills` was asserting a proxy rather than its own
intent.** It compared `desc` against `HEAD~1` and failed when `skillNames` moved while
`desc` did not — which is wrong whenever the two halves land in different commits, as
they did here: the desc gained "Sentry error tracking" in one commit and the skill name
followed in the next, with the registry correct at every step. It now asserts the
property it wants — every newly added skill is **named** in the description — and the
`desc unchanged` escape is gone, because a desc that moved without naming the new skill
is the same defect wearing an edit. Verified by planting: strip the mention and keep the
name, and it fires.

## v0.96.3 — sheleg-design 1.48.1

The assembly rule for adding a style pack is now written where each part already
lives — `STYLE_PACK_TEMPLATE.md` rules 7 and 8, both shipping inside the bundle, and
`CONTRIBUTING.md` step 8, the browser render. That step caught a defect within the
hour of being written, which is the argument for having it.

## v0.96.2 — the pin moves because the published document was wrong

`task-pipeline` 1.76.1. Nothing in the skill changed: the README it publishes put
its reference count at twenty-three where the tarball shipped 36, and the figure
had been wrong since the `1.76.0` tag. npm served it; a checkout of this umbrella,
whose pin points at the branch tip, served the true one. One version string, two
documents — the class this family calls defect (1), and the only way to see it is
to compare trees, because `npm view` answers the same number for both.

Found by a sweep of all eight members: five had commits after their tag, and for
four of them nothing a channel serves had changed. Naming that difference is why
the sweep is worth running — a tag that has moved is not automatically a divergence.

Verified on the artefact rather than the repository:

    published README                      all 36 references
    references in that same tarball       36

## v0.96.1 — sheleg-design 1.48.0, the thirty-third pack

`sheleg-design` moved 1.47.0 → **1.48.0**: `nameplate`, extracted from
`brandpush.co` — a page square on 87% of its rendered elements where the one round
shape is a white bordered plate carrying somebody else's publication name as type.

Pinned here because a release this catalogue does not name is a release nobody
installs: `npx sshlg-skills list` reports what `skills.json` says, not what npm
holds. Submodule pointer moved to `v1.48.0`, the README row carries the same number,
and all three agree — which is what the validator compares.

## v0.96.0 — the conformance register closes, and every row closed by measurement

**47 active rows, 0 open, 47 verified.** The register that has tracked this family
against the Proof of Done manifesto since 2026-08-18 is empty of open work, and
not one row closed on an argument.

**Thirteen rows closed in one pass, and none was what its row described.**

* The register **could not be parsed by anything** — three parsers pointed at it
  produced three answers. The header declared six columns while ten rows carried
  seven, because a verdict cell was added on verification and the header never
  gained it, so every reader of `state` got `done when`. Two rows carried genuine
  unescaped pipes, and `_one_board` — the guard written for exactly that — had an
  id shape of `[A-Z]{1,3}` and could not see `ALL-49`, the one row in the family
  with three of them.
* **A guard was mandating the rotting form.** All fourteen citations into the
  manifesto had gone dead — eight off by twenty lines, one by fifty, one pointing
  at a closing code fence since the day it was written — while every rule they
  named was intact. The check that policed them *required* `manifesto.md:<line>`.
* `SE-04`'s scalar was on **eight** live surfaces, not four; the row said four
  because the earlier sweep grepped `plugins/` alone.
* `ALL-49` was 160 temp trees a run and 0 removed — and the leak was never the
  defect. Nothing said so, which is what would have made the next leak invisible
  identically.
* `PM-07` needed a registry `CLAIMS` could not express: a permalink at a fixed SHA
  has no current state, so what rots is the figure moving while the link stays.

**Five rows had closed on the day they were filed** and the register never said so.
**Two carried stale numbers that were the auditor's, not the register's** — a
historical paragraph read as a live claim. **One dependency I filed was wrong**:
`ALL-26` did not need 36 CI steps wired, because the runner decides landing
centrally, and the measurement said so after I had refused to push the diff.

**And `ALL-44` closed because it happened.** The family's structural weakness —
nine repositories, overlapping doctrine, aligned by whoever happens to look — was
a sentence for six days. One runner copied into two members met three vocabularies
for "this plant behaved" (`OK:`, `ok:`, `rejected, as it must be`) and reported
**twenty healthy guards as broken**, invisibly, because the assumption was never
written down. `check_a_copied_mechanism_declares_its_divergence` now refuses an
undeclared difference across 19 copies of 5 mechanisms — and refuses a declared one
that is not real. It does not compare texts: copies are allowed to differ, and
demanding otherwise would either freeze the family or be ignored.

**The first tag of this release failed CI, on the check this release adds, over a
file this release annotated.** The umbrella's own `test/plant_guard_test.py` and
`test/residue_test.py` carried the declaration in the working tree and not in the
commit: the release staged files by name and missed two. My local gate read the
working tree; CI read the commit. That is standing instruction #10 — *a check that
reads a working tree reports a state no clone can reproduce* — arriving on the
release of the guard whose whole subject is an undeclared seam.

Nothing shipped: npm stayed at 0.95.0 and no GitHub release object exists, so the
tag was re-cut rather than superseded.

Pins: `agent-sync` 1.15.0 -> **1.16.0**, which closes one version string over two
trees — npm served 4344 lines where the marketplace served 4575 and all three
channels said 1.15.0. Re-measured after publication: 4575 and 4575.
`seo-aeo-audit` 0.25.0, `agent-stack` 0.13.1, `task-pipeline` at 1.76.0.

## v0.95.0 — the eleventh router, and the question none of the ten answered

**`project-audit` joins the routing block**, requiring `task-pipeline` — the
same shape `copywriting` has had against `super-ux` since v0.31.0. It answers
*what is actually true of this project right now*, which is the question an
operator has when they open a repository they have not touched for a month and
which none of the ten existing routers takes: `task-pipeline` owns how a change
reaches the repository, and this owns the diagnosis before any change is
proposed.

**The refusal phrase is «без диагностики», not «без аудита», and the reason is a
constraint rather than a preference.** `аудит` is `task-pipeline`'s own trigger —
kept deliberately after B-82 re-derived the premise and found the prediction
correct — and `triggers_test.js` refuses any refusal phrase that contains a
trigger, because saying it would fire the hook it exists to silence. Every
phrasing built on the word collides, so the router declines by the other name its
own text uses. Verified against the live hook: `optedOut=true`, `routes=[]`.

**Triggers are phrases, never the bare word.** `проаудируй проект` reaches
`project-audit` alone; `аудит проекта` reaches both, which is right — the work
changes the repository *and* its subject is the whole project, and
`route_coverage.js` has said since v0.71.0 that the hook may name more than one
craft for one prompt. Six cases join that file and all six hit.

**Ratchets 615 → 620**, recounted by `npm test` rather than carried: five
fixtures and no new suite, because `project-audit`'s own 43 cases are a gate in
`task-pipeline`, where the code they exercise ships.

`skills.json` declares the third skill and its `desc` moved in the same commit —
B-48's co-edit guard refuses one without the other, and it fired here.

## v0.94.0 — 2026-08-22 — a reference with no tokens, and the three layers a media query cannot reach

`sheleg-design` **1.47.0**. The library's thirty-second style pack, `patchbay`, read off
<https://nautilustrader.io/> — and the first one whose reference **declares no CSS custom
properties at all**. It is Material UI with Emotion, so there was no token layer to lift and
every value was read off a painted element with `getComputedStyle`.

**Named for its register, not its source.** ADR-0001 has required that since the seventh pack and
requires answering such a request by pointing at the ADR before writing a file. `schematic` was
rejected for colliding with `blueprint` in the drawing-name family, `switchboard` for the
`scoreboard` suffix, `engine-room` for being a good metaphor for one product and a bad one for
the register. The same commit records that the ADR was **broken twice** — `outrank` and
`babylove` both shipped under their source brands on 2026-08-21 with no entry — and renames
neither, because the ADR's own Consequences make a pack name a public API across four channels.

**The signature is measured, not admired.** 21 cords carrying 32 particles, distributed 12 / 7 /
2 at one, two and three particles each, and every multi-particle cord divides its own period
**evenly**: seven pairs at exactly half (1.25s on a 2.5s cord) and both triples at a third. Cords
start 0.1s apart, so the board has no visible beginning. Each is an inline `<svg>` driven by
`<animateMotion>` — no JavaScript, no library, one element per dot.

### The finding that left the pack and became doctrine

`MOTION_DOCTRINE.md` §9 said an animation without a reduced-motion path is a bug and stopped
there. The usual remedy is one rule that zeroes every duration, and this page demonstrates
**three layers it cannot reach**, all three live on it at once:

- **SMIL.** `<animateMotion>` is not a CSS animation and does not read `animation-duration`. All
  32 particles keep moving with the preference on. `pauseAnimations()` is the fix and has to be
  wired by hand.
- **Script.** The reveal writes `opacity` and `transform` inline per scroll frame across 48
  wrappers, so zeroing durations only makes the hidden state arrive faster — with the preference
  on the content is still hidden until scrolled.
- **A loop that does not end where it began.** Collapsing to `.01ms` jumps to the final keyframe.
  It is safe on this page only because all four ambient loops are written `0%` == `100%`.

**The query is a signal, not a mechanism.**

### Three corrections and three stale numbers

The reference paints two muted greys and only one is legible — 4.86:1 against **3.23:1** — and
there is no room for a corrected third step, so the pack ships one tier and says which token
replaces the other in each of its two uses. Its diagram group labels are **2.70:1**, corrected to
a value already on its own ladder at 5.19:1. The derived status set had to clear a constraint
most packs never meet: the accent is a mint-cyan, so `instrument-console`'s green separates from
it by **3.51** under simulated CVD against a floor of 8.

Beside the change, three numbers were already stale and none was that run's regression — a count
that named no noun (`the twenty-nine are`, over thirty-one), `sixteen` role declarations against
a tree of nineteen, and `ten` theme twins against a derived eleven. The widened remainder in
`SKILL.md` went stale for the **third consecutive release**, and the gate written for exactly
that caught it.

## v0.93.0 — 2026-08-22 — the day's findings become doctrine, and one of them fails on its own release

`task-pipeline` **1.75.0**. Nothing new ships behind a flag: what ships is the doctrine the
previous release earned, written where the next run reads it.

**`documentation.md` canon 2 gains its dual.** *Numbers are computed, never restated* had a
half nobody had written down — **an example that instantiates a number IS one.** A release note
explaining that a count was written in the wrong shape, with the digits in it, places a second
readable count in a section a gate reads: the probe removes the real one, the narrative still
matches, the guard reports green over a section that states nothing. Measured three times in one
hour, each time inside prose about this very failure. The umbrella already said it for commands.

**`gates.md` gains three sections** — probe rot (an anchor pinned to a literal the guarded thing
moves; a precondition inherited from the tree that evaporates *when the system works correctly*),
ratchet pricing (assert once per subject examined, not once per exception, or the correct
remediation lowers the count), and the local-suite rule, which is also standing instruction
**R-010**.

### And R-010 failed on its own release

The local suite was green and CI was not. One precondition asked `os.path.isdir(".git")`, and in
a **submodule** checkout `.git` is a file holding a gitdir pointer — so the release-gap check had
been switching itself off in the only checkout this family is developed in, since the day it was
written, with no line of output. It ran in CI alone.

The class was already recorded **twice** in that repository, both times naming that same wrong
question, and this instance was missed both times. Knowing a class is not sweeping it — which is
standing instruction R-003, also already in force.

Two fixes, the second general: ask `exists`, never `isdir`, of anything named `.git`; and **a
precondition that fails must disclose rather than skip.** A check guarded by a bare `and`
evaporates without output, and it evaporates most reliably in the environment its authors use.
R-010 now carries the half it learned by failing: a green local suite is not evidence until you
know which checks looked.


## v0.92.0 — 2026-08-22 — three members ship, and the release itself was the sharpest instrument

`sheleg-design` **1.46.0**, `super-ux` **0.48.0**, `task-pipeline` **1.74.0**. Three days of
work reaches an installed agent, and the three tags took four CI rounds between them — every
refusal correct, and two of them naming defects nothing else could have found.

### What shipped

**A three-tier certification for `task-pipeline`.** A node is closed by three independent
readings at escalating visibility — the changed code, everything that can reach it, and the
product around it — dispatched blind and in parallel, all three required to pass. `close`'s
contract is unchanged; what changed is that the verdict is assembled from three readings at
different distances instead of written from one. Its **first live dispatch found five `breaks`
in work that had shipped green through a single verdict hours earlier**, including a gate that
matched durations by name and missed thirteen tokens, and a ratchet that priced exceptions
rather than the rule.

**Two production references, measured and packed.** `outrank` and `babylove` are the same
product category in the same year and answer *how much system do you need* with **536 custom
properties over two borrowed design systems** and with **seven over Tailwind's defaults**. The
library carries both ends priced. Six corrections between them, each the smallest the rule
permits — including a brand orange that fails as text in both directions, on a site whose own
hero CTA is black for exactly that reason.

**Twenty-six practices** in `super-ux`: dashboards (BP-216..227), the long SaaS landing measured
end to end (BP-228..234), and products whose value takes months (BP-235..241). Three older
entries now say where they stop, because a newer practice that quietly disagrees with an older
one leaves an auditor applying whichever they read first.

### What the release found that the work did not

* **A `with:` key had leaked into `release.yml`'s script block.** `fetch-depth: 0` sat inside a
  `run:`, where bash tried to execute it and exited 127 — after the ancestry check it followed
  had already passed. It parses perfectly as YAML, which is why nothing saw it.
* **A tag with no run stamp is a release the cold-retirement trigger cannot count**, and only
  the tag run can catch it: `validate.yml` ignores tag pushes, so a branch run cannot see a tag
  that does not exist yet. Writing the stamp then hit the ten-stamp cap and taught the table's
  ordering the hard way — newest-first, so appending put the newest where the oldest belongs.
* **`NUMBER_WORDS` stopped at thirty, and a second copy of it stopped there too.** At the
  thirty-first pack the first turned every count check red, loudly and correctly, and the second
  **went quiet on exactly the sentence it exists for**.

Nothing here was found by reading. Each came from pushing a tag and reading the verdict.
## v0.91.0 — 2026-08-20 — the truth pass: nine repositories, and the gates that were green over nothing

Every member moves at once, because a family that ships one member at a time is a family
whose combination nobody tested. This release carries a pass whose subject was **checks that
reported green over something they had never read** — found by asking, per repository, what
it asserts that nothing recomputes.

**In this repository.** The commit gate could be walked past by `git add -A && git commit`:
ownership was decided by asking the index at PreToolUse, before the command ran, so nothing
was staged at decision time and the suite never spawned. Reproduced, then refused across
three compound spellings. The route gate had been silent for six days, because `runOpen` read
*the file exists* where the ledger said `stage: 10 acceptance — verdict pass`. Four numbers
this repository stated about itself were false — 20 plants against 25, 119/113 ledger rows
against 419/413, 32 register rows against 42, 32 suites / 562 fixtures against 36 / 615 — and
a registry recomputes all six now, with a pattern that matches nothing FAILING rather than
passing. A submodule detached on a commit no ref holds is an error, not a disclosure. All
nine newest tags were lightweight, so `git submodule status` named every member at its
previous version; the release refuses a non-annotated tag at the one moment the fact is
decidable. And 2536 temp trees on this machine came from suites that said nothing about what
they left.

**In the members.** An assertion could be neutered while the money self-test printed *"each
watched failing"* with exit 0 — including the PII guard a reference advertises by name
(`sheleg-dev`). A made-up public figure passed the check that exists to catch it, because the
sourced corpus was one concatenated string and any substring of it counted (`super-ux`).
Eleven documented facts were false while the gate was green (`seo-aeo-audit`). Four style
packs contradicted the token layers shipped beside them, and six new sweeps found 24 more on
their first run (`sheleg-design`). An audit refused a score and computed one, with a formula
where `3 × 1 / 3` and `1 × 1 / 1` both print 1 (`agent-stack`). A claim tag could outlive its
lease with no command able to reach it — GitHub issue #5 (`agent-sync`). A ledger said
*unshipped* over its own release commit (`make-skill`). And the claim class registered for
*exactly* the incident it was written for printed `dormant` while the false number shipped in
three surfaces (`task-pipeline`).

**Pins, all eight bumped:**

| member | version |
|---|---|
| `super-ux` | 0.46.0 | 
| `task-pipeline` | 1.73.0 | 
| `agent-sync` | 1.15.0 | 
| `make-skill` | 0.23.0 | 
| `sheleg-design` | 1.45.0 | 
| `seo-aeo-audit` | 0.24.0 | 
| `sheleg-dev` | 0.8.0 | 
| `agent-stack` | 0.13.0 | 

**Found by releasing, not by reading.** Four members' guards made their own version-bump
commit impossible — a release cannot exist before the commit that bumps to it — so *ahead of
the newest tag* is a disclosure now and only *behind* it fails. A tag push could cancel its
own release through a shared concurrency group, skipping the publish while the run list
showed a green validate beside it; measured live, `tags-ignore` in three members. Two plants
were pinned to the literal of the fact they measure, so they stopped landing on every release
— a plant that does not land is a check nobody ran, reported green.

`npm test` → 36 suites, 615 fixtures, exit 0. Program register: 33 verified · 11 open, from
19 · 21 at the start of the pass.

## v0.90.0 — the conformance release: eight members, one manifesto, and what the audit could not see

Every member moves at once, because a family that ships one member at a time is a family
whose combination nobody tested. This release carries the result of auditing all nine
packs against the **Proof of Done manifesto** — 61 requirements extracted from the
document, one auditor per member, then a programme of 44 rows to close what the audit
found.

| member | version | what it closed |
|---|---|---|
| `task-pipeline` | 1.72.0 | a node states its own completion check — the last of four gaps the manifesto named against this family |
| `super-ux` | 0.45.0 | the requirement layer can finally see a requirement with no observable; a shipped scenario stops counting as a validated one |
| `sheleg-dev` | 0.7.0 | the security document stopped describing a different skill; a credential boundary; a manual gate that refuses; money invariants as fixtures |
| `seo-aeo-audit` | 0.23.0 | the report can separate `pass` from *never looked*, and every payload says which run produced it |
| `sheleg-design` | 1.44.0 | *degrade to calm* gained an observable; a hyphenated count is no longer invisible to the gate that counts it |
| `agent-stack` | 0.12.0 | three places the pack disagreed with the manifesto it is built on |
| `agent-sync` | 1.14.0 | expiry ended a lease and left the file, and every reader folded that away |
| `make-skill` | 0.22.0 | the gate left 47 MB in `$TMPDIR` and never said what it left |

### What the audit measured

Nine members, 61 requirements, `path:line` evidence. The family scored strongest on the
manifesto's hardest requirement — *the checker needs proof too*, 7 of 9 members enforcing
it with planted defects — and weakest on its cheapest: stamping a policy version, labelling
a judgment as judgment. **Depth was bought; bookkeeping was not.**

### What only running it could find

Eight rows came from executing the programme rather than reading the code. The repository
gate is bypassable by `add`-then-commit, because it decides ownership from the index
*before* the command fills it — and deadlocks submodule commits when the index is dirty, a
regression of a defect the retrospective already records as fixed. A close was nearly
garbage-collected on a detached HEAD. Residue is 6 leak sites and 5.4 GB. **Nine
repositories share doctrine and nothing checks that they agree.** A permalink resolves
forever, so resolution alone cannot detect a receipt gone stale.

And three times in three days, a plant died *upstream* of the `PLANT DID NOT LAND` assert
written to catch it — including one that blocked its own release, correctly, by refusing
rather than passing. **A plant is code, and code that throws is not a verdict.**

### The manifesto

`podmanifesto.org` no longer claims four requirements are open. It names all four as built
with the commit for each, and names what the failure taught: *a citation that resolves is
not the same as a citation that is current.* The check that enforces that distinction now
exists, failed correctly on its first live run, and certifies its own subject.

## v0.89.0 — one member moves, and the pin is the whole point

**`sheleg-design` 1.42.0 → 1.43.0.** No other member moves. The release adds
**`bulletin`**, the twenty-ninth style pack, measured off
[socialchamp.com](https://www.socialchamp.com) by enumerating all 748 URLs in its page
sitemap, fetching every one, and reading the 58 distinct stylesheets they resolve to plus
the shared layer its theme ships.

The pack's own note is worth repeating here because it is the kind of thing a pin carries
silently: the reference's primary CTA is white on `#ff6900` at **2.89:1** on every one of
those 748 pages — under WCAG AA for body text and under the large-text floor as well, so
no type size rescues it. The pack keeps the measured hue and darkens it in oklab until
white clears AA, and marks the value DERIVED at its declaration. Two more corrections
travel with it: secondary body copy set at 3.52:1 in 176 declarations, and in-content
links at 2.91:1.

**Order, per the convergence rule.** The child published first — `v1.43.0` tagged, the
release workflow green, `npm view sheleg-design-skill version` returning 1.43.0 — and only
then did this repository move its pointer, bump `skills.json` and the README table, and run
its own gate. `python3 test/check_pins.py` reports every pin matching its release.

### Changed

- `skills.json` and the README pin table: `sheleg-design` 1.42.0 → **1.43.0**.
- Submodule pointer `skills/sheleg-design` → `v1.43.0`.

## v0.88.0 — nine issues and a pull request, and four of them were one class

**Five members move at once**: `super-ux` 0.43.0 → **0.44.0**, `task-pipeline` 1.69.0 →
**1.71.1**, `agent-sync` 1.12.0 → **1.13.0**, `make-skill` 0.20.0 → **0.21.0**,
`sheleg-design` 1.40.0 → **1.42.0**. Every open issue in the family is closed and the one open
pull request is merged.

**`sheleg-design` moves two versions, and only one of them is this run's.** A second session
released **1.42.0** — *proscenium, the twenty-eighth pack* — one commit above the 1.41.0 this
run cut, while this release was in flight. That is `B-75` again. It was **not** chased blindly:
the tag is published rather than still moving, so the pointer was moved to it, `npm view`
confirmed the version, and this repository's own gate ran green against the tree before the pin
was committed. Standing instruction #5 is about not chasing what is *still moving*, not about
refusing what has landed.

### The four that were one class

`task-pipeline` #48, #49, #40 and #39 all describe **a signal that reports success while
checking nothing**, and none is visible to inspection — the command reads correctly, the test
name is accurate, the document's rows look settled. `gates.md`'s false-success table gains two
shapes and its rules go from two to four:

- **Read a gate's own exit code, never a pipeline's.** Actions runs `run:` under `bash -e`
  *without* `pipefail`, so `npm test | tee` concluded `success` over its own `# fail 55`. The
  least visible entry in the table, because `check.sh | grep FAIL` reads as diligence — and it
  bit this session too, when `release_preflight.py | tail` reported `exit=0` under a printed
  `BLOCKED`.
- **An absence assertion needs a subject that exists somewhere.** The complement of *watch the
  green fail against a planted defect*: that finds a check which cannot fail, this finds one
  which cannot succeed meaningfully.

Plus: **a check with a wrong premise can still be the thing that finds the defect** — separate
the premise from the observation before touching either — and **a hand-corrected document
drifts back within one run**, because a document's claims are never executed and nothing
distinguishes a row that *is* true from one that *was*.

### Closed by measurement rather than by code

`agent-sync` #1 was filed against **1.3.5** and fixed by **B-42** on 2026-08-14 without anyone
connecting the two. Re-run against the current version on the exact board shape it names — a
`depends` column where two rows cite a third — the claim lands in the cited row alone.

`seo-aeo-audit` **#8** had been stacked on #7 since 2026-08-14; #7 merged that same day.
Verified before merging rather than assumed: neither the audit document nor `B-16..B-23` exist
on `main`, `main`'s highest board id is `B-15` so the range continues cleanly, and a test-merge
produced zero conflict markers.

### The rest

- **#5** (`make-skill`) — a gate's self-test runs in **both** directions. A false positive does
  not arrive as a bug report; it arrives as an argument about your gate, from someone whose code
  was fine. It went to `authoring.md` rather than the body because `SKILL.md` measured **4738 of
  a 4750 working limit** and every inline draft failed the budget check.
- **#6, #7** (`super-ux`) — `U055`/`U056` make a `Coverage` claim falsifiable, `U057` reports the
  flows whose verdict can only be **inherited**. The linter goes 43 → **54** fixtures. The path
  pattern is narrow on purpose: a wider one flagged three correct prose entries.
- **#4** (`agent-sync`) — the file carried two notions of *held*. `acquire` knew a TTL runs out;
  `release` read any lock as held. Measured in the field at **604×** its TTL with no command able
  to clear it.

`python3 test/check_pins.py` → exit 0 on all eight pins and this repository's own tag.

# Changelog

## v0.87.1 — the check that detects an unshipped tag shipped by causing one

> **Never published, and the reason is an ordering error rather than an outage.** The
> `запиши решение` trigger was committed to `lib/triggers.js` **before** `task-pipeline`
> shipped the description that advertises it, so this tree fails `triggers_test.js` —
> *"`запиши решение` not in task-pipeline/evidence-docs's description"* — and no re-run
> can change that. **The child must ship first**; this commit is the counter-example.
> Everything below shipped inside **v0.88.0**, whose pins are correct. The tag is left
> where it is: this repository decided at v0.82.1 that a burned tag gets a successor
> rather than a rewrite.

**v0.87.0 is tagged and was never published, by its own new check.** `check_pins.py` gained
exit **3** — *this repository's own newest tag is not on the registry* — documented as
non-blocking. `validate.yml`'s step ends in `exit "$code"` and had never heard of 3, so the
tag run went red, `publish` was skipped behind it exactly as `B-79` describes, and npm stayed
on 0.86.0.

**During a release the condition is always true.** The tag exists; `publish` has not run yet.
A gate on that makes the check produce the state it detects — which it did, on the first
release after it was added.

The step now treats 3 as a warning with a run-summary note. **The `exit "$code"` default is
kept on purpose**: an unrecognised verdict passing silently is how a check stops being one.
What was missing is that the exit codes are a **contract with a second file**, and nothing
said so — the script listed four codes and the workflow named three. Both halves say it now.

v0.87.0's tag stays where it is. This repository decided at v0.82.1 that a burned tag gets a
successor rather than a rewrite.

**Filed and closed as `B-88`.**

## v0.87.0 — the assertion existed and could never reach the case it was written for

**`B-79` closed, and half its premise was wrong.** The row said nothing asserts that a pushed
tag reached the registry. `release.yml` has carried exactly that assertion all along — *"The
registry must actually serve it"*, polling `npm view` for three minutes and failing the run.

It lives inside `publish`, which is `needs: release`, which is `needs: validate`. So the one
case it exists for — a run that never reaches `publish` — is precisely the case it cannot
report. v0.82.0 went red on `validate`, `publish` was skipped behind it, and the tag sat
unshipped for a day while the assertion never ran. **A guard downstream of the failure cannot
report the failure.**

### The fix had to be outside CI, and it is one exit code

`test/check_pins.py` already answered two questions about the members. It now answers a third
about this repository, reusing `classify()` rather than inventing a second notion of
*published*:

```
0  every pin names the latest published release
1  a pin names a version that was never published — the commit is wrong
2  every pin is real, some are not the newest — the world moved
3  this repository's own newest tag is not on the registry
```

**Exit 3 is deliberately not blocking.** A release in flight is indistinguishable from a
release that failed — the registry's read replica lags the write master by a minute or two —
so the output says so and the caller decides, rather than the script guessing.

**Watched working in both states, minutes apart.** While v0.86.0 was publishing it printed
`TAGGED BUT NOT SHIPPED: sshlg-skills v0.86.0 … registry serves 0.85.1`, exit 3; when the
release landed, `ok sshlg-skills 0.86.0 (newest tag, on the registry)`, exit 0.

### Its first draft passed by failing to run

`repository` in this manifest is `github:ssheleg/sshlg-skills` — npm's shorthand, carrying no
hostname. A regex anchored on `github.com` matched none of it, the resolver returned nothing,
and the check printed `skip` and passed. **A check that cannot run is not a check that
passed**, so `repo_slug()` handles all five spellings npm accepts, an unresolvable field is a
loud `FAIL` rather than a skip, and eight fixtures pin every form. The self-test summary line
now counts its cases instead of restating them — it said *5 cases* the moment eight joined it,
which is the failure this board keeps re-finding in its own files.

## v0.86.0 — a reference sweep wired to three MCP servers, documented twice, and unaskable

**`super-ux` 0.42.0 → 0.43.0, `sheleg-design` 1.39.0 → 1.40.0.** The probe grows to 79
prompts and reads **64 named / 15 reaching nothing**, from 56/15.

Asked whether the routing reaches design-reference and style search, the answer was **13 of
15 prompts reached `[]`** — and the two that landed did so through unrelated words
(`палитра`, `пейволл`). Meanwhile the capability is not merely present, it is precise:
`sheleg-design/DESIGN_SYNC_BRIDGE.md` §4 tells the three connected servers apart by what each
returns — Lazyweb web products and growth mechanics, Mobbin evenly-spaced preview images per
step, Refero visually similar screens and flows as structure — and `ux-flows` carries the
parallel rule with `funnel-research.md` FR-01 behind it. **Third instance of the same shape
in one day**, after the growth vocabulary and the tenth router.

### The split is the pack's own sentence, not a routing preference

`DESIGN_SYNC_BRIDGE.md` §4 opens: *"A reference sweep answers what a good version of this
screen contains — sections, hierarchy, content order. It never answers what it looks like."*
Structure is `super-ux`'s ground by the block's own boundary, so:

| Trigger | Router | Cost |
|---|---|---|
| `reference screens` / `референсы` | `super-ux` (`ux-flows`) | the funnel clause rewritten shorter; 893 → 940 |
| `visual reference` / `визуальные референсы` | `sheleg-design` | 42 chars, two clauses compressed |
| `style pack` | `sheleg-design` | **zero** — already in *"Product UI through its style packs"* |

`нужны визуальные референсы` now raises **both**, which is the wanted answer rather than a
collision.

### What an operator actually types was refused, and the refusal is the measurement

`подбери стиль` reaches nothing and stays that way. Each candidate was run against ten
control sentences from this machine's own vocabulary before the decision:

```
стиль            → fires on «стиль кода», «стиль коммитов»
подбери стиль    → fires on both (the matcher tolerates a qualifier between the words)
pick a style     → fires on "pick a style guide for python"
вдохновение      → fires on «вдохновение закончилось»
```

All four left unrouted: reaching nothing beats reaching the wrong craft. `мудборд` /
`moodboard` measured **clean** and was still not added — neither description has the ~26
characters, which is `B-66` binding for the third time today.

### Two fixtures caught two mistakes of mine, by name

Compressing `sheleg-design`'s description to pay for the addition took *"heroes"* out of it,
and `triggers_test.js` failed with *"hero not in sheleg-design's description"* — `hero` is a
routed trigger. And the `.cursor/` byte-identical mirror drifted twice; the member's own gate
named the file both times. Neither was found by reading.

**Filed: `B-86`** — `pencil`, `google_lens`/`google_images` and `higsfield` are connected here
and named by no pack, with no recorded decision either way, so an agent cannot tell
*considered and refused* from *never looked at*. **`B-87`** — `funnel-research.md` FR-01 says
*"open a competitor's ad, click through"* and names no tool, in a session where
`claude-in-chrome` and `chrome-devtools` are both connected and a sibling skill already uses
the second.

## v0.85.1 — one of B-84's three defects is fixed and two are refused, with the numbers

**A hyphen inside a trigger was load-bearing and should never have been.** `agent-interop`
advertises `MCP-сервер`, the route carried it, and `подключи mcp сервер` still reached
nothing — `phrasePattern` split a trigger on whitespace alone, so the hyphen had to be typed
exactly. The `gap` between a phrase's words has always accepted `[\s\-–—,:;]`, so only one
half of that seam was ever exercised. Triggers split on hyphens too now, and both spellings
match in both directions:

```
подключи mcp сервер   →  [agent-stack]     (was [])
подключи mcp-сервер   →  [agent-stack]
нужен суб агент       →  [agent-stack]
без make skill        →  []                (the refusal survives the split, in both forms)
```

`test/route_coverage.js`: **55/16 → 56/15**. `lib/conflicts.js` hit the mirror of this on its
first day, one release ago, and fixed it the same way — the two are one seam seen from
opposite sides.

### The other two are refused, and refused by measurement rather than taste

**Prefixed verb forms — refused.** `отрефактори модуль оплаты` reaches nothing because the
trigger is the noun `рефактор` and the pattern requires a word boundary before the stem. A
prototype allowing a closed list of ten Russian verbal prefixes was built and run: **1 new
win in 7 realistic prefixed imperatives, 0 regressions in 10 noise cases.** Six of the seven
already routed — `перенеси миграцию`, `доработай интеграцию`, `подкрути палитру`, `наладь
воронку`, `заверши фичу`, `развей анимацию` — because the prefix is part of the advertised
word or another trigger catches the sentence. One win does not pay for a permanent mechanism
in a pure module whose own header says *deliberately NOT a morphological analyser*, so the
prototype was measured and thrown away rather than shipped. The numbers are on the board so
the next run does not re-derive them.

**с/ш alternation — refused, and it is one word.** `запиши решение` misses the advertised
`записать решение` because `stemRu` cannot bridge `записа-` → `запиш-`. Implementing the
mutation means teaching a load-bearing stemmer a conjugation class for a single trigger; the
honest fix is that `evidence-docs` advertises the imperative, which costs characters in a
description with **124 free** — cheap, but it belongs to `task-pipeline`'s release, not to a
matcher change here.

**What is left in `B-84` is the seven absent triggers**, and they are blocked where they hurt
most: `task-pipeline` 964, `stripe-billing` 967, `make-skill` 965, `seo-aeo-audit` 959,
`sheleg-design` 948 against a 970 working limit.

## v0.85.0 — the map arbitrated one competing pack, and it was the disabled one

The block has carried a precedence paragraph naming **Superpowers** since v0.34.0. Its
`enabledPlugins` value here is `false`. Meanwhile `npx sshlg-skills conflicts`, new in this
release, reports **39 landings over 180 installed skills** — twelve `figma` skills against
`sheleg-design`'s Figma seam, `prowl-brand` and `prowl-design` against `copywriting` and
`sheleg-design`, `skill-creator` against `make-skill`, `mcp-builder` against `agent-interop`,
eight `stripe` skills against `sheleg-dev`. None of them was named anywhere, and the
criterion for arbitration was never *injects at session start* — it was *lands on ground a
router owns*.

### The rule ships, the roster does not

**Naming this machine's packs in a published package would be a fact about one laptop shipped
as doctrine.** So the paragraph became general — *the router decides the route and the other
skill is a tool it may reach for, never a second entry point; the routers answer WHEN and most
other packs answer HOW* — with Superpowers kept as the worked example that produced it, and
the roster moved behind a command. That is the same split `lib/injectors.js` made for the same
question a release earlier, and `docs/DOCMAP.md` now says so in one row.

```
$ npx sshlg-skills conflicts
  figma@claude-plugins-official
    figma-generate-library          → sheleg-design  (design system, design token, figma)
  …
  180 skill(s) scanned, 39 landing(s).
```

**It reports CANDIDATES, never offenders**, and refuses the judgement for the reason
`injectors.js` already refuses its own: overlap is not a defect, most of these answer HOW, and
a list of other people's packs presented as offenders is a judgement dressed as a measurement.
The lexicon behind it is hand-kept, short, and **says so in its own output** — territory
cannot be derived from a router's two table cells, and a generated lexicon would be a guess
carrying a machine's authority.

### Its first run over a real machine reproduced the family's oldest bug

Two thirds of the first report was words inside other words: `lease` matched *please*, `ux`
matched inside longer words, `seo` matched *Seoul*. That is `аудит` matching `аудитория`,
which `lib/triggers.js` has documented since v0.43.0, rediscovered from the other side — so
terms now match on word boundaries, with the three cases fixtured. Then the fixture caught the
mirror image: the term `mcp server` could not match the id `build-an-mcp-server`, which is
**`B-84`'s third case seen from the opposite direction**. A space inside a term now matches a
space, a hyphen or an underscore; the fix found one more real landing.

### And a third hand-kept copy of the router list

`lib/router-texts.js` destructured nine entries by hand and exported nine constants, so the
tenth router shipped without an `AGENT_STACK` export — invisible, because nothing consumed it.
Derived from the registry now, like `BY_MEMBER` beside it. With the README table (v0.84.0) and
a fixture's member list (v0.83.0) that is three hand-kept copies of one list found in one day.

**B-83 closed**, and its own proposed fix was withdrawn: the row said *one line per pack in the
map*, which is exactly the thing a published block may not contain.

## v0.84.0 — the description was the routing surface, and nobody had read it as one

**`super-ux` 0.41.5 → 0.42.0**, and with it fifteen prompts that reached nothing now reach
`/ux`. `node test/route_coverage.js`:

```
v0.82.1   39 named an expected route · 32 reached nothing
v0.83.0   44 · 27      (the tenth router)
v0.84.0   55 · 16      (the growth vocabulary)
```

**The knowledge was never missing.** `super-ux` carries 448 mentions of funnels, 499 of
onboarding, 493 of paywalls, 196 of retention, 171 of activation; `retention`, `onboarding`,
`paywall`, `winback`, `lifecycle`, `activation`, `virality` and `referral` are first-class
tags; `references/funnel-research.md` is 190 lines of method. The router text in
`lib/routers-registry.js` has promised exactly this ground since it was written — *"Not only
screens: product decisions, funnels, onboarding, payment steps."*

What was missing is that **a trigger may only be a word the skill's own `description`
advertises** (`test/triggers_test.js`, a literal substring check), and `ux-flows` advertised
flows, wireframes and task analysis. So the router claimed the territory, the pack held the
knowledge, and the mechanism that selects between routers could not say a single word of it.
`triggers_test.js` had always asked whether every trigger is advertised — soundness — and
nothing asked whether anything was reachable.

### Which word goes where is decided by the chain, not by convenience

`funnel-research.md`'s own `FR-07` already routes each finding to a file, so the route now
fronts two skills instead of one: `ux-flows` takes `funnel`/`воронка`,
`onboarding`/`онбординг`, `paywall`/`пейволл`, `activation funnel`/`активация`;
`ux-foundation` takes `user retention`/`ретеншн`, `churn`/`отток`. Neither could carry the
other's words honestly.

### The English half is phrases and the Russian half is bare words

Measured, not chosen. Bare `activation` and `retention` stem to `activat-` and `retent-`, and
the probe caught it at once: `activate the virtualenv`, `activate the feature flag` and
`retention policy for logs` all routed to `/ux`. As phrases, all three are silent and every
growth prompt still routes. «активация» and «ретеншн» stay single words for the same reason
`палитра` does — nobody here writes «активация» about a virtualenv.

### The README's routers table had been wrong for three days and two routers

It said *"Eight routers"* and listed eight, through `sheleg-dev` becoming the ninth on
2026-08-14 and `agent-stack` the tenth yesterday. Same failure as the family table one
paragraph above it in `test/validate.py`, never generalised. **A guard now reads the router
names out of `lib/routers-registry.js` and requires a row for each plus a matching count
word** — watched failing on two plants: a removed `agent-stack` row, and *"Nine routers"*
against a registry of ten. Only membership and the count are asserted; a cell's wording may
differ from the block's, or the check becomes a second copy of the registry.

**B-80 closed.** Four growth phrasings still reach nothing and are named rather than hidden:
`почему пользователи отваливаются`, `сделай реферальную программу`, `a/b тест на лендинге`,
`настрой аналитику продукта`.

## v0.83.0 — a tenth router, for the member that was in the map and in no rule

**`agent-stack` had been installed since 2026-08-06 and routable never.** It appeared in
the operator's file exactly once — in the map table, which lists what is installed rather
than deciding when to reach for it — and the registry, the block and the prompt hook had no
entry for it at all. Nine `SSHLG:ROUTER:` sections, none of them its.

**Measured before it was believed, and the probe ships.** `test/route_coverage.js` runs 71
prompts an operator would really type through the real `lib/triggers.js`:

```
before   39 named an expected route · 32 reached nothing
after    44 named an expected route · 27 reached nothing
```

Six of seven agent prompts reached `[]` — `напиши оркестратор агентов`, `сделай эвалы для
агента`, `add tool calling loop`, `sub-agent coordination`, `системный промпт для агента`.
Five of them now route; the sixth (`подключи mcp сервер`) is a matcher gap rather than a
missing router, filed under `B-84`: the pack advertises `MCP-сервер` with a hyphen and
`phrasePattern` splits trigger words on whitespace only, so the spaced form cannot match.

**`triggers_test.js` has always asked whether every trigger is advertised. Nothing asked
whether anything is reachable.** Soundness passed for eleven days over a table that could
not name half the family. The probe is deliberately **not** a `_test.js`, and not for the
reason `check_pins.py` is outside the gate — that one needs the network. This one is
excluded because its expectations are a judgement about what an operator means, and a
judgement that fails a build is a judgement nobody may revise.

### What the router costs, and what it did not cost

**No description was edited.** All four `agent-stack` skills already publish an explicit
`Triggers -` list, which is what made this the cheapest routing row on the board — and it
had to be, because `agent-orchestrator` sits at **1019 of 1024** characters, five from the
cap where the host truncates silently.

**The bare `агент` is deliberately absent from the table.** It is the word this household
uses for `agent-sync`, for subagents and for the assistant itself, so it would fire on most
sentences typed here; it is also inside the new refusal «без агентного слоя», and
`triggers_test.js` forbids a trigger that makes its own refusal unsayable. Every trigger is
a compound that carries no second trade.

**The block grows by ~340 tokens** (1326 characters over the repo's own ÷3.9 divisor), to
ten routers and ~2735 tokens of router text.

### Two fixtures were counting instead of deriving, and one of them proved the point

`router_texts_test.js`'s *"installing the whole family contributes all nine"* listed the
members **by hand and omitted `agent-stack`** — the same shape as the gap the router closes,
inside the fixture meant to prove the family is fully covered. It now reads `skills.json`.
`cli_config_test.js` asserted the switch list is *exactly nine*; it now reads
`registry.order().length`, because a hand-kept number is a second place every new router has
to be added and the tenth was added while that line still said nine.

**B-81 closed. `B-84` gains the `MCP-сервер` case.**

## v0.82.1 — the tag's tree satisfied the version claim and failed the composition check

**v0.82.0 was tagged and never published.** `npm view sshlg-skills version` still returned
`0.81.1` a day later. All three of its workflow runs — `validate` on `main` (32034181241),
`validate` on the tag and `release` (32034202248, 32034202388) — failed at **one** step,
*Coordination configs are checked, in every repository that declares one*, and `publish` and
`release` were skipped because a red suite gates them, which is the behaviour v0.49.0 shipped
on purpose. Nothing else in the release was wrong.

**The cause is the decision v0.82.0 wrote down as a principle.** It pinned `task-pipeline` at
`92fc3ea` — the v1.69.0 **tag's tree** rather than the branch tip — reasoning that
`skills.json` claims *version 1.69.0*, so the pin must be the tree that version names. The
reasoning is sound about the version and blind about everything else in the tree. Reproduced
at the pin, in a worktree, rather than inferred:

```
$ git worktree add --detach … 92fc3ea && agent_sync.py check
  ✗ the configuration changed since the snapshot was generated — regenerate with `setup`
  1 problem(s) — this setup is NOT healthy.
$ … at 7cd7aaf (branch tip)          → 9 of 9 configs OK
$ package.json version, both trees   → 1.69.0
```

Both trees satisfy the version claim identically. What differs is `.claude/agent-sync.json`
and its snapshot — and the fix for them (`7e74889`) landed **after** the tag. So pinning the
tag's tree bought the *pin is the promise* invariant nothing it did not already have, and cost
the one check that reads the repository at the pin rather than the package.

**And the package is the reason no `1.69.1` exists.** The obvious repair was a child patch
release; it was measured instead of assumed, and the measurement refused it:
`task-pipeline-skill`'s `files` field is `bin, plugins, cursor, evals` plus the root
documents — **`docs/AGENT_SYNC.md` and `.claude/` ship in neither**. `npm pack --dry-run |
grep -i agent_sync` is empty. The published 1.69.0 carries no defect, so a version bump would
have announced a fix to a channel that never had the bug. The four commits were pushed,
`skills.json` stays at 1.69.0, and the pointer moves to the tip.

**What the pin invariant actually means, corrected here.** `skills.json` promises a *version*,
and a pin keeps that promise when the pinned tree's `package.json` carries it. Which
version-bearing tree — tag or tip — is free, and the parent's own CI is the tiebreak, because
it checks out the repository rather than installing the package.

**Filed:** `B-78`, so the next release does not re-derive this.

**No member moved.** All eight pins, all eight README rows and `skills.json` are unchanged
from v0.82.0 except `task-pipeline`'s pointer, which advances 92fc3ea → 7cd7aaf within the
same version. `python3 test/check_pins.py` → exit 0, eight pins, eight matches. `npm test` →
33 checks green.

## v0.82.0 — the pointer is not the path, and this release is the first to prove it

**`task-pipeline` 1.68.0 → 1.69.0**, pinned at `92fc3ea` — **the tag's own tree, not the
branch tip.** `main` had already moved two doc commits past the tag by the time the pin was
written, and `skills.json` claims *version 1.69.0*: the pin has to be the tree that version
names, or «pinned 1.69.0» is true of the manifest and false of what a clone receives. That is
the *pin is the promise* invariant read backwards.

**What that release brought is module 1 of the role-agent programme** — the graph on disk, a
script that walks it so the model never reads it, a verifier that closes one node at a time
against a seven-key verdict, and a loop that reads a queue rather than its own recollection.
376 guards, 114 graph fixtures, 24 exposure fixtures.

### The first convergence record this family has written

`task-pipeline` v1.69.0 shipped the stage-10 criterion that says a green submodule pointer
proves **commits, not composition** — each side's suite ran against its own side, and no check
ran across the pointer. This release is the first to owe that criterion an answer, and
`docs/evidence/convergence.md` is it.

The seam is not either side's suite. The parent's catalogue claims a version; the registry
either serves it or does not. Nothing inside `task-pipeline` can check that — and nor can this
repository's own `npm test`, which is exactly why `test/check_pins.py` sits outside the offline
gate:

```
$ npm view task-pipeline-skill version   → 1.69.0
$ python3 test/check_pins.py             → exit 0 · eight pins, eight matches
```

**And the order was forced by a measurement rather than chosen.** Before the child was
published, that same check said: *«pinned 1.69.0, which task-pipeline-skill never published …
this commit is wrong on its own terms and no later release repairs it.»* So the pin could not
be committed first. Child release → observation → parent commit, in that order, because the
alternative produces a commit that installs a version which does not exist.

### Two things this release did not do, said out loud

**Six members carry unreleased work and got no tag.** `super-ux` (5 commits), `agent-sync`,
`agent-stack`, `seo-aeo-audit` (2 each), `make-skill`, `sheleg-dev` (1 each) — all of it docs
and chores from the audit: `.gitignore` for `.env`, rebuilt graph reports, ledgers brought up
to their shipped version. None changes behaviour a user installs, and six tags with six npm
publishes for documentation corrections is noise in a registry rather than a release.
`sheleg-design` has nothing unreleased at all.

**The coordination guard refused the pin commit once, correctly.** `README.md` is a guarded
file and the run held no lease — which is `R-009`, the standing instruction `task-pipeline`
filed three iterations earlier about taking the lease *before* the edit rather than after the
collision, refusing its own author. Acquired, committed, released.

## v0.81.1 — the pin follows the packs

`sheleg-design` **1.38.0 → 1.39.0**: five style packs ported from live references in one
release, taking the library from twenty-two to twenty-seven — `router` (openrouter.ai),
`daylight` (taskip.net), `notation` (twenty.com), `almanac` (auxia.io) and `vitrine`
(attio.com), each with a token layer, a reference kit and the widened contract.

A release that does not bump this pin is invisible: `list` keeps reporting the previous
version and `update` keeps installing it, with nothing to reveal the gap.


## v0.81.0 — a version heading nobody can check out

**`B-71` closes, and the real figure is 17, not the 22 the audit reported** — it had
counted pre-tagging history as a defect. `super-ux` alone documents twenty-two versions
below its own first tag, from before the project tagged at all, and flagging those is
noise about history. Measured **above** each repository's first tag, against `git tag` and
`npm view <pkg> versions --json`: ten in `sheleg-design`, three in `super-ux`, two in
`agent-sync`, one each in `task-pipeline` and `seo-aeo-audit`.

**Two different facts, and the note now says which.** Twelve were never tagged *and* never
published — `npm install` fails, `git checkout` fails, and a reader reconciling *"which
version am I on"* is shown a number that never existed. **Four of `sheleg-design`'s are on
npm with no tag**, which is the worse half: the artifact is real, so a bug report against
it has no source tree to read.

Separately, `@ssheleg/seo-aeo-audit@0.11.3` is **still installable** while its CHANGELOG
says the tag was deleted. That sentence is true about the tag and silent about the
artifact, which is the half a user gets. `npm deprecate` is named there as the operator's
call rather than taken, being an outward change to a published package.

`check_every_changelog_release_has_a_tag_or_says_it_is_not_one()` reconciles every heading
against the tags and accepts an explicit *«not a release»* note as the remedy — the form
`seo-aeo-audit` had already written for v0.18.0 before any check existed. Watched refusing
when a note is removed.

**The board is at three, and all three are decisions rather than work:** `B-29` (126
requirements waiting for a person to open the list), `B-75` (a second session committing
here without a lease — whether the lease backend moves off `fs`), and `B-76` (two checkers
giving opposite verdicts on one field, where answering costs 22 rewritten descriptions).

## v0.80.0 — a nine-repository audit, and the ten rows it closed

**131 findings, three of them blockers**, from nine parallel read-only audits — one per
repository, against a fixed eight-dimension brief, every finding carrying `file:line` or a
command and its output. The full set is committed at `docs/evidence/audit-2026-08-16/`;
what follows is what shipped.

### The three blockers

**Two were the same module, and the same mistake: a write into the operator's files that
the backup could not see.** `lib/apply.js`'s `applyCursor` upserted into the `EMPTY_BLOCK`
constant rather than into the file on disk, so a `--member`-scoped run rebuilt
`~/.cursor/rules/sshlg-routing.mdc` containing only that member — measured live at **9
router blocks and 13743 bytes before, 2 and 3233 after**. And `bin/sshlg-skills.js:493`
wrote the migrated `~/.claude/CLAUDE.md` **before any backup**: the only write to a
protected file not preceded by `protect()`, reproduced against a scratch HOME with the
backup directory unwritable — four sections to three lines, no copy anywhere, and the run
printing *«Файл не изменён»*. `test/apply_test.js` (15 fixtures) is the suite
`lib/apply.js` never had, which is the gap both lived in; it was watched failing **7 of
15** against the pre-fix code.

**The third was in the family's own standard-keeper.** Both checkers dropped the
continuation lines of a plain multi-line YAML description, so a description whose real
length was **1392 characters was measured at 180** and passed the 1024 cap, the 970
working limit and every `/skill-audit` this family issues. Shipped as `make-skill` v0.20.0
with `test/checker_parity_test.py`, watched failing 9 of 14.

### Ten board rows closed

| Row | What it was |
|---|---|
| `B-63` | the checker that measured 180 where the file said 1392 |
| `B-64` | two writes into the operator's files that bypassed `protect()` |
| `B-65` | `npm test` did not exist in three of nine members |
| `B-66` | five `SKILL.md` bodies over the 5000-token budget |
| `B-67` | nine of nine graph reports described a different build |
| `B-68` | «every graph at HEAD», false in the tree that published it |
| `B-69` | lightweight release tags reporting members up to seven releases stale |
| `B-70` | seven of eight verification ledgers behind their shipped version |
| `B-72` | 246 kB of someone else's bytecode in a published npm tarball |
| `B-73` `B-74` `B-77` | the missing CAPI contract, a `CONFIRMED` row 30 days from harm, six stale umbrella claims |

**No body in the family is over 5000 tokens now**: `task-pipeline` 6685 → **4735**,
`sheleg-design` 6203 → **4590**, `seo-aeo-audit` 5885 → **4996**, `stripe-billing` 5367 →
**4748**, `ad-tracking` 5273 → **4643** — split rather than trimmed wherever a file already
owned the material, and **every routed trigger survived**, checked after each pass.

**Six members released**: `make-skill` 0.20.0, `agent-sync` 1.12.0, `seo-aeo-audit` 0.22.0,
`sheleg-dev` 0.6.0, `sheleg-design` 1.38.0, `task-pipeline` 1.68.0.

### Two findings that reversed

**The audit was wrong about `task-pipeline`'s description.** It read the member as breaking
the house rule that a description must open with `Use when …`. That repository's own
validator refuses exactly that opening, citing Anthropic's guidance and their
capability-first example — and it is the **shared rule that is wrong**. The correction was
written and reverted rather than shipped: it flags **22 of 24** family skills, and each
carries routed phrases that must survive a rewrite verbatim. Filed as `B-76`, unresolved,
because it is a family decision and not a member's.

**And it was wrong about the graphify model.** `F-umbrella-14` claimed the v0.79.0 note
named a model the machine was not using; the note was right about what built the graphs.
The real defect was narrower and elsewhere — `~/.config/graphify/env` contradicts itself,
its comment naming `deepseek-v4-pro` at `$1.17/$2.34` while its export sets
`deepseek-v4-flash` at `$0.06/$0.12`.

### What kept happening

**A negative self-test pinned to a literal stops landing the moment the fact it guards is
reworded** — and then reads green while proving nothing. It happened five times: a date, a
count, a line break, and twice a guard looking where content used to be. It refused
`seo-aeo-audit`'s release three times, correctly, and **after the tag was public** — the
one moment the release workflow cannot recover from. So the check moved to where it is
read before the tag, and the guard added for it did not see `perl`-form plants, and its
first widening skipped a file with a comment claiming a loop checked it when no such loop
existed. All three are fixed and each was watched refusing.

### The tag went out pinning a commit that existed only on this machine

`v0.80.0`'s first CI run failed at **checkout**, not at a test: `skills/agent-stack`
was pinned at a chore commit that had been made here and never pushed, and
`actions/checkout` refused it with *upload-pack: not our ref*. Every consumer of that
hub commit would have failed the same way.

Nothing local could see it. `npm test` was green, and
`git submodule status | grep -c '^+'` returned **0** — because the pointer matched the
submodule's **local** head, which is exactly what a forgotten push looks like.
`task-pipeline`'s stage 10 already states the order (*push the submodule, then commit
the pointer*) and names the second half as the one that gets forgotten; nothing
enforced it.

`check_no_member_holds_a_commit_the_remote_does_not()` fails the gate when a member
holds a commit its upstream does not, and discloses instead where no upstream ref
resolves. Watched refusing a planted local commit.

### Also

- `test/hooks_e2e_test.js` discovers all nine hooks instead of listing six. The three it
  omitted included `repo-gate.js`, wired from a committed `.claude/settings.json` into
  every clone, where a throw breaks every Bash call in the project. Watched catching a
  planted throw in `statusline.js`.
- The umbrella requires `scripts.test` of every member, and discloses each member's ledger
  lag, graph-report disagreement and lightweight newest tag.
- Ratchets recounted by running the command: **32 suites, 562 fixtures**. `24/469` had been
  wrong by 73 before any of this.

**A second Claude Code session committed here mid-run**, between 21:46 and 21:55, holding
no lease and invisible to `agent_sync status`. Nothing was lost and its three commits were
correct. Filed as `B-75`: the `fs` backend is advisory across processes, and the decision
is whether it moves.

## v0.79.0 — the graphs are current, and a live key was one command from being published

**B-51 resolved as *provision*, and the graphs are rebuilt.** All nine, with semantic
extraction: every one now sits **at HEAD**, where this repository's was 31 commits behind,
`super-ux` 33, `seo-aeo-audit` 19, `sheleg-design` 12, `task-pipeline` 10.

> **Corrected 2026-08-17 (B-68), and the sentence above is left as it shipped.** Two of
> its numbers do not survive being recomputed. *"Every one now sits at HEAD"* was already
> false in the tree that published it: `npm test` in that same checkout printed eight of
> nine **one commit behind**, and for the members that commit `graphify-out` it is false
> **by construction** — the commit carrying the graph advances HEAD past the commit the
> graph was built at, so only the umbrella, which gitignores it, can ever read zero. The
> honest form is the per-member lag the gate already prints, not a blanket claim. And the
> edge total was **11,894**, not 11,884: summing `len(links)` over the nine `graph.json`
> files gives 10,140 nodes and 11,894 links, which is also what the concurrent session's
> own model table recorded an hour later. A release note is a record, so this stands as a
> correction beneath it rather than a quiet edit of what was published.

**Measured cost for the family: $1.05, eleven minutes.** My pre-flight estimate was $0.44
and it was low by 2.4× — it priced raw input tokens and ignored the per-file prompt
overhead and the JSON output at $1.60/1M. The number that matters came from one clean run
on the smallest member measured against OpenRouter's own accounting before and after, then
extrapolated; the estimate is recorded here beside the measurement rather than quietly
replaced by it.

**A live API key was sitting untracked-but-unignored at this repository's root**, mode 644,
while a loop that runs `git add -A` after every cycle had been working here all day. It was
never committed — `git log --all -- .env` is empty — but nothing would have stopped the
next commit from publishing it. `.env` and `.env.*` are gitignored now in **all nine**
repositories, not just the one that had the file, because the hole was open in all nine.

**Where a key belongs on this machine, and why it is not `.env`.** graphify reads
`os.environ` only — it has no config file and does not load `.env`, so a key there was
never going to be read in the first place. It lives in `~/.config/graphify/env`, mode 600,
sourced from `~/.zshrc` behind a `[ -r … ]` guard so a deleted secrets file cannot break
the shell. One home per secret.

**Two things were measured rather than assumed along the way.** `deepseek/deepseek-chat`
answers a short prompt through OpenRouter and returns *empty or filtered* on graphify's
real chunks — twice, 2 of 2 — while `openai/gpt-4.1-mini` completed the same corpus; the
model is pinned with that reason next to it. And OpenRouter's real rate for that route is
**$0.40 in / $1.30 out per 1M**, not DeepSeek's direct $0.14/$0.28, which happens to land
close to graphify's hardcoded `openai` pricing — so `cost.json` is roughly honest here by
coincidence rather than by design.

**Three models were tried before one was pinned, and the two cheap ones failed in
different ways.**

| model | outcome |
|---|---|
| `deepseek/deepseek-chat` | *empty or filtered response* on 2 of 2 real chunks, twice, while answering a short prompt perfectly. DeepSeek v4 runs reasoning by default and graphify ships `GRAPHIFY_DISABLE_THINKING` for exactly this. |
| `deepseek/deepseek-v4-pro` | **$0.35 and 25+ minutes on the smallest member**, no graph written when it was stopped. ~$8 and hours for the family. |
| `deepseek/deepseek-v4-flash` | cheapest on paper at $0.06/$0.12 and unusable here: completions **truncate at `max_completion_tokens`** on graphify's extraction schema, so the JSON arrives cut off, graphify halves the chunk and retries at depth 0, 1, 2 — and a single `SKILL.md` still truncated alone. |
| `openai/gpt-4.1-mini` | all nine repositories, **10,140 nodes and 11,894 edges, $1.05, eleven minutes**. |

The failure that looked like malformed output was truncation, and the distinction
mattered: "the model returns bad JSON" suggests a different model, while "the model
cannot finish this response" suggests a smaller schema or a bigger window. Reading the
first 200 characters graphify prints is what separated them — the JSON was well-formed
right up to where it stopped.

Total spend for all of it, experiments included: **$1.52**.

The staleness disclosure now names its remedy instead of only the lack, and retires itself:
zero occurrences of its tail once a key is in the shell.

## v0.78.0 — an unqualified landing page reaches both crafts

**B-57: `сделай лендинг` reached no route at all — and neither did `build a landing page`,
which the row never mentioned.** A landing is the canonical two-craft surface, so the ask
for one arriving at nothing was the gap; both phrases now reach **`sheleg-design` ∥
`copywriting`** together, which is the composition this family prescribes for a landing.

**Verb phrases, not the bare noun, and the difference was measured rather than argued.**

| prompt | bare `лендинг` | verb phrase |
|---|---|---|
| `сделай лендинг` | both | **both** |
| `build a landing page` | both | **both** |
| `напиши текст для лендинга` | both — a copy task handed a visual route | **copywriting alone** |
| `почини баг на лендинге` | three routes | **task-pipeline alone** |

The bare noun fixes one case and damages two. Cycle 5 refused it for a reason that no
longer held — it said the bare noun would *take* the route from `copywriting`, and with
both crafts firing that is no longer true — but measuring found a different reason that
does hold, so the refusal stands on new evidence rather than old.

**A premise of the row had expired.** It said both descriptions were at or near the
1024-character limit; `copywriting` is at **536**, with 488 free. Only `sheleg-design` was
tight, and there the room was **made rather than found** — `scrubbed sections` and one
`implemented` came out of the prose, 30 characters that were not carrying their weight
beside a phrase an operator actually types.

**Pins: `sheleg-design` 1.37.4 → 1.37.5, `super-ux` 0.41.4 → 0.41.5.**

## v0.77.0 — closing a false positive found the bypass it was hiding

**B-59: the hygiene guard could not tell a command being run from one being written
down.** It reads the whole Bash payload, so quoting the forbidden invocation *in a
document* was refused too — a verification-ledger row blocked its own commit, and the
sentence had to be split around the guard.

`executablePart()` now removes what cannot execute before matching:

- **A heredoc body fed to something that is not a shell.** `python3 - <<'PY' … PY` and
  `cat > f <<EOF … EOF` are data.
- **A whole-line comment.**

And what it keeps is the load-bearing half. **A `bash <<EOF … EOF` body is still read** —
stripping every heredoc would trade a false positive for a documented bypass. **Quoted
strings are still read** too, because `bash -c '…'` is a real invocation.

**That last decision is where the actual finding was.** Testing it produced a case the
guard *should* refuse and did not: `bareName` kept the trailing quote, so `ux-flows'`
matched no family id and **`bash -c 'npx skills add ux-flows'` passed the guard untouched**
— verified against `HEAD` before the change, so it had been open the whole time. The row
asked for relief from an annoyance; the annoyance was hiding a hole.

Both directions are fixtured — 17 → **22** checks — and the real hook was driven as a
process to confirm it agrees with the pure module. The fixture strings are **assembled at
runtime** rather than written whole, because a file containing the literal payload is
itself refused by anything that reads it: the defect demonstrated itself three times
during the fix, twice blocking the commands that were repairing it, and once making three
new cases pass for the wrong reason by targeting a member the fixture's manifest does not
declare.

## v0.76.0 — a ledger records two different things, and most record only one

**B-62 said five ledger shapes. Measured: ten, across 815 rows.**

| what the state column can say | rows | repositories |
|---|---|---|
| whether a **person** looked (`Human`) | **126** | 1 |
| a date and what was watched (`Last verified`) | 180 | 1 |
| `verified` — by a person **or** a command, indistinguishable | 391 | 4 |
| nothing: evidence recorded, no state column at all | 118 | 3 |

*What confirmed it* and *whether a person looked* are separate facts. The first is a
command, a run id, a fixture name; the second is the axis the exposure line is defined
over. **`never` is expressible in one repository of nine, over 15% of the rows** — so the
number this pack's doctrine is written around is undefined almost everywhere it is quoted.

**That is not a defect in those ledgers.** Recording what confirmed something is the Auto
job done properly, and a project that never asks the human question has made a choice.
The defect is doctrine speaking as though the column were there, and `task-pipeline` 1.67.0
now states the split with three rules following from it — no state column means the line
says so and prints no number; a `verified` that cannot separate a person from a command is
not reported as human confirmation; and adding the column later never reaches backwards.

**Convergence was refused, and the refusal is the load-bearing part.** Back-filling 689
rows with human confirmations nobody gave is the failure the `evidence-docs` router exists
to name — a filled-in ledger answers the question *wrongly* instead of not at all, and
unlike an absent column, nothing afterwards can tell which rows were real.

**This repository's own ledger preamble was one of the false promises.** It said
`/task-pipeline checkup` counts rows at `never`; this shape holds no such value, and 295 of
its 322 rows read `verified` with nothing saying whether a person or a command produced
them. It now says that, and names what the exposure line actually prints.

Also: `exposure.sh` stops calling a self-explaining status unreadable. `**observed** — the
row exists because the miss happened in this run` is an ordinary way to write a state, and
four rows here were reported unparseable for explaining themselves. Matching is on the
**leading word**, with the empty cell tested first so a blank still counts as unconfirmed.

**Pin: `task-pipeline` 1.66.0 → 1.67.0.**

## v0.75.0 — two board shapes were never the problem; reading either by position was

**B-61 asked which of two priority formulas should win. Neither.** The shipped board
computes `sev × blast + age_bonus` over ten columns; this one computes
`blast × (1 + age_runs) / effort` over eight. Both are documented in their own headers, and
this one is arguably better — dividing by effort ranks cheap-and-old above
expensive-and-old, which the other cannot express. Forcing convergence would break every
seeded board or rewrite sixty rows here, for no gain in either direction.

**What was actually broken was `exposure.sh` reading column 5 for blast.** That is `Blast`
here and **`Size`** in the ten-column board `task-pipeline` seeds, so every host project's
check-list printed `[blast L]` — the size of the work, labelled as who it hurts. Reproduced
on a scratch project before the fix and after.

It shipped for a full release **two lines away from where the same lesson had just been
applied to the ledger's status column** one cycle earlier. Fixing one instance of a class
and leaving its neighbour in the same file is the recurrence this repository's retro
already names, and this is its clearest instance yet.

Fixed in `task-pipeline` 1.66.0: blast resolved by header, fixtures 18 → **20** covering
both shapes and a board with no blast column at all — an invented weight is worse than a
missing one, because it looks like data. The rule is written into `references/backlog.md`
rather than left as two fixes: resolve every column by header name, once per section,
knowing a file may hold more than one shape; treat an absent column as absent; and name the
column in the output where the reading depends on it.

**Pin: `task-pipeline` 1.65.0 → 1.66.0.**

## v0.74.0 — a decision is not debt, and the board had no way to say so

**B-08 and B-07 reached the top of this board by ageing, and both were correct.** They
recorded deliberate decisions on 2026-08-06: one waiving a UX chain for the CLI in favour
of fixtures, one keeping `seo-aeo-audit` an audit because the `seo-llmo` router carries the
design-time rule. Both sat `open`. One cycle ago the age term started being computed for
the first time, and they went straight to **2.67 each — the top** — so this cycle picked
one up and spent itself re-deriving two decisions that were right when made.

**Fixing the constant exposed what the constant was hiding.** `open` is work not done,
`dropped` is an idea abandoned, and a deliberate *no* is neither.

`waived` is now a state, here and in `task-pipeline` 1.65.0 so seeded projects get it:
not counted open, **no priority** (`—`), and it must name what would bring it back. The
`revisit:` clause is mandatory and gated in both validators, because a waiver with no
trigger is a row nobody will reconsider — and the trigger must be something a later run can
**measure**.

Both conditions were re-derived before the rows were waived, which the doctrine now
requires:

- **B-07** — *the launcher's command surface grows past what its fixtures describe*.
  Measured: **8 commands** (install, update, routers, config, hooks, injectors, list,
  agents), **0 with no fixture naming them**. Holds.
- **B-08** — *`seo-aeo-audit` gains a design-time track, or the router stops carrying the
  rule*. Measured: the routing block still states *"Decided AT DESIGN TIME, not audited
  afterwards"*, and the skill's only mentions of design are split-test design. Holds.

Waived rows are **disclosed on every run** rather than counted — a waiver that becomes
invisible is how a decision outlives the reason for it.

**Pin: `task-pipeline` 1.64.0 → 1.65.0.** Guards there: 349 → **351**.

Caught in passing by an existing guard: the doctrine's own worked example used the real id
`B-07`, making it a second row with that id, and the duplicate-id check refused the commit
within one command.

## v0.73.0 — the exposure line reported a clean bill on ledgers it could not read

**A tool this pack shipped two releases ago was lying, in the reassuring direction, about
this very repository.** `templates/exposure.sh` keyed on position — `NF >= 7`, status in
field 7. Against the umbrella's four-column ledger it found **four rows out of 298**,
because those four happen to carry a `|` inside inline code and so crossed the field count
by accident, and printed from them:

```
exposure: 0 unverified · never checked · 125 releases carry one
         every shipped row carries a human confirmation
```

Two halves of one sentence contradicting each other — nothing has ever been checked, and
everything is confirmed — in the tool whose stated purpose is to stop silent greens. Its
eighteen fixtures did not notice because every one of them built the canonical shape.

Fixed in `task-pipeline` 1.64.0: the status column is resolved **by name, per section**,
in an order that had to be measured. `sheleg-design` carries both `Last verified` and a
`Status` holding `**green**`; preferring `status` reads the gate instead of the person.
`Verified by`, `Confirmed` and `How it is checked` are **not** status names — five members
hold shell commands under them. Bold is stripped before matching, because these ledgers
write `**never**`. A status that is neither a date nor a known word gets its own count, so
a shrug never receives a clean bill. And only a `Human` column licenses the word *human* —
this repository's own ledger defines `verified` as *a person **or** a command*.

**B-29 re-derived before acting on it**, which is the rule that shipped one cycle ago, and
three of its claims had expired: 99 rows → **126**, 14 ids → **19**, and the parked command
landed in 1.61.0. Its stated blocker is gone too — `(REQ, Shipped in)` is unique across all
126 rows and is the pair the check-list already prints. What remains is the one thing a
machine may not do: a person opening the list and writing a date.

**Filed: B-62.** Measuring this exposed something larger — the family runs **five**
verification-ledger shapes and only `task-pipeline`'s can express *a person looked*. Six of
nine members have no state column at all, so the exposure line is unmeasurable there, and
this repository's own ledger preamble promises a checkup that counts a value its shape
cannot hold. `exposure.sh` now says **dormant** in those repositories instead of zero,
which makes the gap visible rather than closing it.

**Pin: `task-pipeline` 1.63.0 → 1.64.0.** Fixtures there 14 → 18.

## v0.72.0 — the age term was a constant, so the board ranked newest-first

**B-60 asked about rows whose prose expires. The sharpest expiry turned out to be
arithmetic.** This board's header states `P = blast × (1 + age_runs) / effort` and promises
the rank is *"recomputed at stage 10 rather than inherited, so a row cannot keep a rank it
earned when it was new."* Nothing recomputed it, for eleven days:

| row | `Age` said | stamp-days survived | `P` said | `P` is |
|---|---|---|---|---|
| B-07 | 2 | **7** | 1.0 | **2.67** |
| B-08 | 2 | **7** | 1.0 | **2.67** |
| B-29 | 0 | **3** | 0.67 | **2.67** |
| B-51 | 0 | **1** | 1.0 | **2.0** |

The age term — the whole reason the formula has one — was a constant. So the board ranked
**newest-first** while its header claimed oldest-hurt-most-first, and this loop worked
those four rows **last** all day, on a ranking it re-read every cycle.

`test/board_age.py` (+9 fixtures) computes it and `validate.py` **gates** it — a gate and
not a disclosure, because unlike a graph drifting with every commit, a wrong rank is a
stated number disagreeing with its own stated inputs. Watched failing on a pinned age and
on a wrong P, separately.

**`age_runs` counts distinct stamp-days.** The table holds 38 stamps over 9 days, thirteen
of them in one afternoon; raw stamps would let a single busy day outrank a row ignored for
a week. It is the same correction the retro's prune doctrine already applies to its cold
triggers, written into the formula instead of reapplied by hand each time.

The harvest half of B-60 ships in `task-pipeline` 1.63.0: re-derive a row's checkable
claims before acting on them, and correct the row in the same run. No guard there, measured
— across the seven open rows the family carries, the checkable claims total two file paths
and one count.

**Pin: `task-pipeline` 1.62.0 → 1.63.0.**

Filed on the way: **B-61**, two different priority formulas in one family. The shipped
doctrine computes `sev × blast + age_bonus` over ten columns with age in days; this board
computes `blast × (1 + age_runs) / effort` over eight with age in stamp-days. Both are
documented in their own headers, so neither is wrong alone — together they mean the shipped
priority check can never run here.

## v0.71.0 — the graph's distance from the code stops being an impression

**B-51 stays an operator's decision, but its cost is printed now.**
`references/knowledge-graph.md` has always named `built_at_commit` and the three commands
that turn it into a number. Nothing ran them, so the number existed only when somebody
thought to ask. Asked on 2026-08-16: this repository's graph was **31 commits behind** its
own HEAD, `super-ux` **33**, `seo-aeo-audit` **19**, `sheleg-design` 12, `task-pipeline`
10, and four members at 2. The doctrine's own warning is why that matters — *a wrong doc
gets argued with, a wrong graph gets believed*.

`test/graph_staleness.py` (+9 fixtures) reports it on every `npm test`, as a **disclosure
and never a gate**: a graph is behind the moment the next commit lands, so a threshold
would redden every repository every day and be switched off within a week. Two blind
paths are asserted separately — a `built_at_commit` that does not resolve reads *blind*,
never *current*, and a graph with no such field says its distance is unknowable rather
than reporting zero.

It also names whether a refresh is possible at all. `graphify . --update` exits 1 here
with *no LLM API key found (40 doc/paper/image files need semantic extraction)*, and no
key is present in the environment or in the machine's gateway secrets. So an unrefreshable
graph says so **even when it is at HEAD** — "current today" and "current because nothing
can rebuild it" are different facts. The B-51 tail disappears by itself the moment a key
exists, verified by running the suite with one set.

**Two of the row's own facts had expired and were corrected**: the graphs are not frozen
since 2026-08-08 — every one was rebuilt on 08-15/16, and between them they hold 11,267
nodes and 12,494 links.

**The instrument that found this was wrong first, and loudly.** Its first draft read
`edges` from a node-link document whose key is `links`, and reported **zero edges across
all nine graphs** — 11,267 nodes and no relations at all, which would have meant every
reach question the graph exists to answer had been returning nothing. `graphify god-nodes`
printed real hubs against the same file one command later. That is the whole reason
`resolve()` takes measured facts and reads nothing itself.

## v0.70.0 — the description was not valid YAML, and every gate we own reads it with a regex

**B-56's root cause, after two cycles of blaming the launcher.** The launcher was fine.
`sheleg-design`'s `description` carried `style packs: dashboards` — a colon-space inside
an unquoted scalar, which YAML reads as a nested mapping. **Everything this family owns
stayed green**: `claude plugin validate`, the member's own 4636 checks, `claude plugin
update`, and this repository's trigger fixture, because every one of them matches that
field with a regular expression. The skills CLI uses a real parser, reported *No valid
skills found*, and the family launcher exited 1 on that member — so the hub copy that
twelve non-Claude-Code agents read sat on the previous version and was refreshed by hand
after each of the last four releases.

The regression arrived in 1.37.0, the release that gave the skill its plain visual
vocabulary. **It fixed routing and broke installation in the same commit**, and the two
defects were invisible to each other because they are read by different parsers.

Three things changed so this cannot repeat quietly:

- `test/advertised_check.js` refuses an unquoted, non-block scalar containing `": "`,
  measured across all **69** scalar lines the family ships — two hits, both this defect.
  It runs from each member's own gate, before that member can tag.
- **Its early exit is gone.** A member carrying no routed triggers used to get
  `ok: … carries no routed triggers` and no inspection at all — so `agent-stack`, the one
  member with no routes, was the one place nothing looked. Front matter is now checked
  for every skill of every member first, and `agent-stack` 0.11.1 is wired to call it.
- `test/validate.py` runs the **strict** form here, with a real YAML parser, over every
  shipped `SKILL.md` including the `.cursor` mirrors. It discloses when pyyaml is absent
  rather than passing.

Each of the three was watched failing against the real defect rather than a fixture of it.

**Pins: `sheleg-design` 1.37.3 → 1.37.4, `agent-stack` 0.11.0 → 0.11.1.**

## v0.69.0 — a board row that says work exists names where it lives

**B-58, filed one cycle ago and closed by the rule it asked for.** `open` claims nothing
exists; `parked` claims something does, and its status cell now carries a branch or a
commit. Two rules gate it in `task-pipeline` 1.62.0: an open row may not home its work in
a per-session directory, and a `parked` status without a ref is refused.

**The prose detector was measured first, and thrown away.** Matching *"parked"*, *"is
built"*, *"ready to merge"* in the description cell fired on **three rows out of 187 and
every hit was false** — two closed rows narrating the incident that produced the rule, and
the row that asked for it. This family discards that shape rather than tuning it; the
precedent is B-48, where token-matching descriptions produced four false failures out of
eight members and was dropped whole. What ships reads the **status cell**, which is never
prose, and both rules measure **zero** across 191 rows including the seeded templates.

**The first draft read `cells[-2]`** — the status in this repository's eight-column board
and the *Home* column in the ten-column template. So the parked rule examined the wrong
cell and reported nothing, fifty lines below the validator's own comment explaining why
positional reads fail on exactly this corpus. It is position-free now, and what proved it
was the plant that had been silently passing.

**Pin: `task-pipeline` 1.61.0 → 1.62.0.** Guards there: 347 → **349**.

## v0.68.0 — the command that was built, parked, and lost

**B-43's premise had expired, and only going to merge it would have shown that.** The row
recorded `templates/exposure.sh`, fourteen green fixtures and three negatives as finished
and parked in a session scratchpad, blocked purely on a concurrent release. Two days
later the scratchpad was gone — and so was the work: not on disk, not in git history, not
in a stash, not in a dangling object. **A board row described artifacts that no longer
existed**, and nothing in the family could have said so.

Rebuilt in `task-pipeline` 1.61.0, and this time the repository holds it: the validator
asserts that each seeded shell script exists, carries a shebang, and is still named by
the doctrine that tells a project to copy it. All three watched failing.

Three of the fourteen fixtures caught real defects in the rebuild, and all three lied in
the **reassuring** direction — which is the reason a suite is worth its cost:

- `$(grep -c "" f || echo 0)` yields **two** zeroes when nothing matches, because grep
  prints its own `0` and exits 1, so the fallback runs too. Every numeric test after it
  died with *integer expression expected* — and only in the case that means *everything
  is confirmed*.
- BSD `sort` exits *Illegal byte sequence* on a non-ASCII column under a UTF-8 locale.
  The error went to stderr, the check-list came out empty, and the count above it still
  read 126 unverified.
- A byte-wise `substr` cut a Cyrillic letter in half.

**Pin: `task-pipeline` 1.60.1 → 1.61.0.** Guards there: 344 → **347**.

**The row's own lesson is about the board, not the script.** "Built and parked" is a claim
about a filesystem that no gate reads, and a scratchpad is not version control. A row
that parks work should name the branch or the commit holding it; one that names a temp
directory is a promise with an expiry date nobody wrote down.

## v0.67.0 — a contributing guide that described a different repository

**B-47, and the row under-counted it.** `sheleg-dev`'s `CONTRIBUTING.md` routed
contributions to `benchmarks.md`, `growth-plays.md`, `myths.md`, `algorithm-updates.md`,
`aeo-geo.md` and `scripts/page_audit.py` — six files that all belong to `seo-aeo-audit`,
none of which `git ls-files` returns there. Sweeping every file name in the document
instead of reading the one table found **eleven** absent, including a reference under a
skill directory named `sheleg-dev` that has never existed: the six skills are
`stripe-billing`, `crypto-payments`, `ad-tracking`, `google-signin`, `google-auth` and
`frontend-performance`.

The document was a sibling's, adapted at the edges. It promised a standard-library
auditor and a second test command over a repository with **no runtime code at all**.
Rewritten against what the repository actually contains, and the numbers in it are
counted rather than inherited: six skills, twenty reference files, one executable
(`install.sh`), a four-way version sync, eight negative self-tests in CI.

**The new guard is narrow, and the first draft proved why it had to be.** It checks only
the *Where things go* table, because a general "every path in this file must exist" rule
cannot tell a path being **used** from a path being **discussed** — the rewrite names
three `seo-aeo-audit` files on purpose, to send a reader who wants them to the right
repository. The first draft read the whole section and flagged exactly those three, one
paragraph after the comment explaining why it must not. Standing instruction #7, caught
by its author inside the change that cites it. A bare filename resolves by basename, so
the generic `SKILL.md` passes while `benchmarks.md` does not; watched rejecting the
original row verbatim, with the same plant wired into `sheleg-dev`'s CI.

**Pin: `sheleg-dev` 0.5.1 → 0.5.2.**

## v0.66.0 — a stamp typed from memory names nothing

**Two guards, because the first one's own CI run taught the second.** The stamp check
went red in CI on twenty real commits: `actions/checkout` clones shallow, so August's
history is simply absent there. It now reads `git rev-parse --is-shallow-repository` and
**discloses** rather than failing — a checkout that cannot look must never report a
verdict — and the workflow takes `fetch-depth: 0` so CI can actually look. 224 commits,
37 MB; the cost is a second.

Wiring that flag exposed the other one. The inserted `with: fetch-depth: 0` landed **above**
the step's existing `with: submodules: recursive`, giving the step two `with:` keys —
valid YAML, silently keeping the last, so the setting did not exist. `yaml.safe_load` said
*ok*, and so would GitHub. `check_workflows_parse` now refuses duplicate keys with a
constructor that names the key and its line, watched failing against a planted
`submodules:` written twice.

**A stamp typed from memory names nothing, and now the gate says so.** Twice today a run
stamp in `docs/evidence/retro.md` carried a SHA that had never existed — `dd0b1a2`, then
`f9c3a4e` — both caught by hand, minutes apart, by the author who wrote them. That is not
an attention problem: the SHA is unknowable until the commit is made, so it gets typed, and
typing it is guessing. `task-pipeline` shipped this rule for its own docs in v1.60.0 and
this repository never grew the check.

It asserts two things, because resolution alone is not enough: the object exists **and** it
is reachable from `HEAD`. A stamp naming a commit an amend replaced resolves on the machine
that wrote it and in no clone — standing instruction #10, which this file's history records
twice. **31 stamps** are under it, and both shapes were watched failing separately: a
fabricated SHA (*does not resolve*) and a real orphan commit built with `git commit-tree`
(*resolves but is not reachable from HEAD*).

## v0.65.0 — the phrase that reached no route, and the word that could not fix it

**B-53, closed with a measurement rather than a deferral.** `сделай дизайн лендинга`
matched no route at all, and the obvious repair is unavailable: bare `дизайн` is a
substring of this route's own refusal «без дизайна», and a trigger inside a refusal makes
the refusal unsayable. The two-word `дизайн лендинга` / `design a landing` clears the
clash check and is the more precise thing anyway — it reaches `sheleg-design` while
`напиши текст для лендинга` still goes to `copywriting` alone, which the bare noun
`лендинг` would have broken.

It **replaces** `cinematic landing` / `кинематографичный лендинг` rather than joining it,
because `sheleg-design`'s description had six characters of budget left. The loss was
measured before it was taken: `make the hero more cinematic`, the case that pair was
really for, still reaches here through `hero`.

**The composition half of the row is answered, and the answer is no.** B-53 asked whether
the phrase should open the whole chain. `ux-flows` advertises nothing about landing pages,
and reading it says why: its subject is how users **move** through a product — task
analysis, flows, branches, error paths, screen states. A marketing page has no flow. So a
landing is `sheleg-design` ∥ `copywriting` plus `task-pipeline` for delivery, `super-ux`
is correctly absent, and the hook naming the craft that was actually asked for is the
behaviour rather than the gap.

Two drivers written earlier today were repaired before being reused: the version bump now
walks with `os.walk` instead of `glob('**/*.json')`, which skips dotted directories and is
why `.claude-plugin/*.json` went unbumped across seven members, and it now matches the
quoted `version: "x"` and `VERSION = "x"` forms that made `make-skill` and `agent-sync`
tag half-synced. Six surfaces moved on this release where the old driver found four.

**Pin: `sheleg-design` 1.37.2 → 1.37.3.**

## v0.64.0 — the invariant moves to where it can be broken

**Seven members can now refuse a description that breaks the routing hook.** B-54: every
trigger in `lib/triggers.js` must be a word the member's own `description` advertises, and
`test/triggers_test.js` has always asserted that — one repository away from the only file
that can break it, and after the member has already tagged. That is not hypothetical
distance: `sheleg-design` 1.37.0 shipped green on 4636 of its own checks having dropped
`фигма в код`, this repository went red minutes later, and 1.37.1 was the cost.

`test/advertised_check.js` makes the assertion addressable from a member:

    node <umbrella>/test/advertised_check.js --member <name> --root <checkout>

Each of the seven members carrying routed triggers now calls it from its own
`validate.py`. **No copy of the table travels with them** — the checker reads
`lib/triggers.js`, the module the hook itself calls, so there is nothing to drift. Where
no umbrella sits above the checkout, which is every member's standalone CI, they disclose
rather than pass.

That last property has a consequence worth stating rather than discovering: **the negative
self-test cannot live in the members.** A plant in a member's CI would assert a refusal
that cannot happen there. So it lives here, where the submodules exist:
`test/advertised_plants_test.py` drops one of each member's own advertised phrases from its
shipped `SKILL.md`, runs that member's own `validate.py`, requires a non-zero exit *and*
the specific message, and restores the file before judging. **7 of 7 refuse.** Watched
failing too — with the call deleted from `agent-sync`'s validator the sweep exits 1 and
names it, which matters because that member's other checks reject the planted description
anyway: a sweep testing only the exit code would have called it caught.

Two of this run's own instruments were wrong before the subject was, and both were caught
by asserts rather than by reading. The plant first replaced one occurrence of a phrase and
read `super-ux` as not refusing — a phrase advertised twice survives one replacement. And
the version-surface driver used `glob('**/*.json')`, which does not descend into dotted
directories, so `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` — two of
the three JSON surfaces every member has — went unbumped in all seven. `os.walk` now, and
the members' own version-sync gates would have caught it in any case.

**The sweep is not in `npm test`, and the number is why.** It runs seven member
validators and costs ~21 s; with it in, this repository's suite went from 3.3 s to 26.2 s
— and `npm test` is wired to the per-commit gate whose whole honesty argument is that
number. *A synchronous gate at three minutes is a gate people route around*, written in
`hooks/repo-gate.js` by the same hand that would have broken it here. So the sweep has its
own entry point, `npm run test:plants`, plus a CI step; the suite is back to 5.2 s.

Excluding it by name from the runner was the other option and was refused: `test/run.js`
discovers rather than lists, deliberately, because three hand-written lists in this family
each missed a shipped surface. The cost of not being discovered is that nothing calls it,
which this repository has been bitten by before — so `validate.py` asserts **both** ends,
the `package.json` entry point and the CI step, each watched failing against its own
deletion.

**Pins, all seven:** `sheleg-design` 1.37.2, `task-pipeline` 1.60.1, `super-ux` 0.41.4,
`make-skill` 0.19.1, `seo-aeo-audit` 0.20.2, `agent-sync` 1.11.1, `sheleg-dev` 0.5.1.
`agent-stack` carries no routed triggers and is unchanged, which the checker says out loud
rather than passing silently.

## v0.63.0 — the pin is a tag, the hub is a branch, and nothing compared them

**A crash sat released for six hours and every gate was green.** `seo-aeo-audit`'s `main`
carried `b063131` — a fix for a `KeyError` that killed the default markdown output on any
page without FAQ schema, which is most pages — committed at 02:25 and never tagged. So
`skills.json` advertised **0.20.0, the version that crashes**, while the hub copy every
non-Claude-Code agent reads already had the repair. Both channels were internally
consistent; they disagreed with each other. `check_pins.py` stayed green throughout and
was right to: the pin did match the latest release. The latest release was the problem.

Found while measuring B-56 — and not the way B-56 predicted. The row said channels go
*stale*; the hub was **ahead**. What the measurement actually exposed is structural: the
pin is a **tag**, the skills-CLI channels install from the **branch**, and until today
nothing in the family compared those two promises.

`test/release_lag.py` does now, with `test/release_lag_test.py` behind it (6 cases). Two
properties are deliberate:

- **It discloses, it never fails.** Between a member's tag and the umbrella's re-pin the
  branch is ahead *by design*, on every release. A gate that reddens there is the
  racy-gate class this repository already named, and the seo fix never needed the build
  stopped — it needed one line saying it was waiting.
- **A checkout with no `origin/main` reads `blind`, never `current`.** Reporting "nothing
  unreleased" from a ref that does not exist would give every member the same clean
  answer for the same empty reason, which is the uniform-measurement failure this
  repository has now caught five times. It reads local refs only and never fetches, so it
  can miss a lag and cannot invent one — `npm test` stays offline and the network stays
  `check_pins.py`'s.

Watched firing on the real thing before shipping, not only on fixtures: with the
submodule set one commit behind its branch, `npm test` printed *seo-aeo-audit: 1
unreleased commit on main, newest 'fix: release the crash…'*, and printed nothing after
the checkout was restored.

**Pin: `seo-aeo-audit` 0.20.0 → 0.20.1**, which is that fix, released. Its guard was
watched failing against the reinstated defect first — `page_audit.py emits severity
['low'] that SEVERITY_ORDER cannot order` — and the guard is the general form rather than
the incident: it parses `SEVERITY_ORDER` out of each script and compares it against every
severity that script emits, so the next severity added anywhere fails the suite instead
of the next real page.

## v0.62.0 — the router nobody could reach by asking

**The routing hook can now be reached by asking for visual work.** Board row `B-49`:
every one of `sheleg-design`'s fifteen triggers was a compound noun phrase, so the
router that owns the visual layer matched none of the ways an operator actually asks
for it. Measured before the change — `поменяй палитру`, `подбери цвета`, `сделай
красиво`, `make the hero more cinematic`, `поправь типографику`, `какой шрифт тут`,
`анимация на скролле`, `сделай paywall красивее`: **eight prompts, zero routes.**

Fourteen bare words are added — `палитра`/`palette`, `цвета`/`colors`,
`типографика`/`typography`, `шрифт`/`font`, `выглядит`/`how it looks`,
`красиво`/`красивее`/`make it prettier`, `анимация`, `hero` — and the exception to this
table's own *whole phrases, never bare words* rule is measured rather than asserted:
these words carry no second trade, so the precision a phrase buys elsewhere buys nothing
here. After: **8 route, and nine controls stay silent** — a payment bug, a landing-page
text, a production check, a test, a README, a refactor, a question (`почему палитра
сломалась?`) and both opt-outs (`без дизайна`, `как есть`).

Two of those needed the mechanism read rather than guessed. `красиво` and `красивее` are
both listed because the stemmer cannot bridge them — `красивее` cuts to `красиве`, which
is not a prefix of `красиво` — and a bare stem in the table would have passed the
advertisement check on a substring while defeating what that check is for.

**`дизайн` cannot be a trigger and is not one.** It is a substring of this route's own
refusal «без дизайна», and a trigger inside a refusal makes the refusal unsayable; the
fixture rejects it. The measured consequence is recorded next to the decision: `сделай
дизайн лендинга` matches no route at all — not `super-ux`, as a first draft of that
comment claimed before the matcher was run.

**Pin: `sheleg-design` 1.36.1 → 1.37.1**, the release that advertises those words. Its
1.37.0 rewrite dropped `фигма в код` from the description while the trigger stayed live
here; `test/triggers_test.js` caught it and 1.37.1 restored the phrase. Worth naming
because the member's own green gate could not have: **the invariant that every trigger
is a word its skill advertises is enforced one repository away from the file that can
break it.**

## v0.61.0 — the gate we ship, running on us

Four board rows close, and three of them close because something finally ran.

### Pinned

- **`task-pipeline` 1.58.0 → 1.60.0.** Two releases: *never amend a commit a record
  already names* — a procedure that invited its own defect and fired twice in one
  close-out — and then **the documentation gate this skill ships to every project, running
  on that project for the first time.** One line of wiring; five findings, each silent in
  a different way. Two of its silences were structural: the SHA section asked `[ -d .git ]`
  and a submodule's `.git` is a file (**the third time in two days** that shape disarmed
  something), and its corpus default still named the artifact root as it was before the
  2026-08-13 rename, so every migrated project got `dormant` — which reads exactly like
  having nothing to check.

### Added here

- **CI runs `agent_sync.py check` across every repository that declares a coordination
  config** (`B-46`). Forty-one coordination problems once accumulated because each
  repository's own validator was green and none of them asks whether the config describes
  files that exist. The step refuses a run that finds fewer than two configs, because a
  loop over nothing reports success for everything it skipped. Its first execution found
  `task-pipeline` unhealthy on two counts; **all nine now exit 0.**
- **A member that changes the skills it ships must reword its description in the same
  change** (`B-48`'s remaining half). Token-matching a description against skill names was
  tried and produced **four false failures out of eight members** — the concept was in
  every description and the word was not — so it is not that check. The **co-edit** is
  mechanical and needs no opinion about prose: `skillNames` moved and `desc` did not.

### Closed by measurement

- **`B-17`** — `negatives.py` reporting a broken guard from a submodule checkout, fixed by
  the `--git-common-dir` work rather than directly, and verified from that checkout.
- **`B-52`** — the stamping procedure, closed by the doctrine and the gate that now asks
  for reachability instead of resolution.

## v0.60.0 — the same defect in four more places, and a body under its budget

v0.59.0 shipped the graph model and audited one skill against it. This release applies it
to the rest of the family and finds the same sentence four more times: **work fans out, the
branches each go green, and the node that consumes them trusts them because they arrived.**

### Pinned

- **`task-pipeline` 1.57.0 → 1.58.0.** Three convergences that had no check now have one —
  the stage-0 harvest (eight independent sources landing in one brief, none compared with
  the others), stage 3's COPY and VISUAL (also a **fake edge**: neither consumes the other,
  and their real failure is each being right alone while they disagree on one screen), and
  stage 9's three artifacts. Plus the id/version allocation this repository actually uses,
  written down. Guards 339 → 344.
- **`agent-stack` 0.10.1 → 0.11.0.** The orchestrator body is **5670 → 4728 tokens**, under
  its own 4750 budget for the first time and by splitting three layers out rather than
  trimming every section. A new check for **one home per fact** — existence was checked in
  both directions and nothing checked whether two references *say the same thing* — which
  caught its own author mid-split. A seventh scanner detector, `declared-deps-ignored`.
- **`super-ux` 0.40.0 → 0.41.0.** `ux-audit` checks its parallel batches against each other
  before the report reads as one answer. The scenario base already had the mechanism one
  layer up; this is it applied to the audit's own outputs.
- **`seo-aeo-audit` 0.17.1 → 0.20.0.** The ten tracks are checked against each other before
  triage: two recommendations that cannot both be executed, one root cause wearing three
  track names, incompatible evidence rungs on one URL. Two of those three releases came from
  a concurrent session; this run rebased onto them rather than pinning past them.
- **`sheleg-design` 1.31.0 → 1.36.1.** Five releases by a concurrent session, verified
  against the published tag before the pointer moved.

### Changed here

- **The family's composition order had a fake edge in it.** `super-ux → sheleg-design →
  copywriting → task-pipeline` said copy waits for the visual. It does not: copy is written
  from the scenarios and the brand pack, the visual from the frame and the style pack. The
  block now says `super-ux → { sheleg-design ∥ copywriting } → task-pipeline`, names the
  scenario set as what crosses every arrow, and points at the one thing that *is* shared —
  the screen they both land on.
- **Every member declares its shape.** `shape` and `shapeWhy` are required fields, checked:
  the answer must contain `static` or `dynamic`, and the reason must be a reason. A run that
  has to be auditable is static, and until now only one member said so.
- **The shadow prune reads the installed set, not the marketplace listing.** Measured: fed
  the marketplace list, `shadowsToPrune` deleted the plain copy of a member whose plugin was
  **not installed** — the only copy, and the skill with it. `marketplace add` and `plugin
  install` are separate operations and a marketplace outlives its plugin. The caller now
  reads `installed_plugins.json` and prunes nothing when it cannot; a guard refuses the old
  argument, and the code comment that already stated the correct rule now matches the code.

## v0.59.0 — the shape of the work, and the arrow that carried nothing

Two members move together, because the same material lands in both: `agent-stack` learns
to decide the **shape** of a job before doing it, and `task-pipeline` gets audited against
that model and repaired where it declared a graph and executed a list.

Source: *Graph Engineering with Claude*
(`https://x.com/Mahaximus_/status/2082442856417956173`, 2026-07-29). It lives in exactly
one place — `agent-stack`'s `agent-orchestrator/references/graph-engineering.md` — and
this repository keeps a pointer in `docs/DOCMAP.md` and no copy.

### Pinned

- **`agent-stack` 0.9.0 → 0.10.1.** A nineteenth reference: node and edge, the fake-edge
  test, the diamond and its two silent failures, the checker node, static versus dynamic,
  and the cost table that says when a graph is not worth building. Plus what the host
  **actually** executes, with the version evidence — the `workflow` keyword the source
  names was renamed to `ultracode` in Claude Code **v2.1.160**, six weeks after the
  article was published, and the YAML it shows is a way of describing a graph in a prompt
  rather than a syntax anything parses. A sixth scanner detector, `unguarded-fanout`. And
  a removal: the hardcoded context-window table, nine 2024-vintage vendor ids that would
  have sized a budget for a window an order of magnitude too small.
- **`task-pipeline` 1.55.0 → 1.57.0**, and the jump is two releases, not one. A concurrent
  session shipped its own **1.56.0** — the browser-channel work — while this branch was in
  its fifth review round, and both claimed the number. This run's work is **1.57.0**; the
  collision is recorded in that repository's own CHANGELOG and traced to the umbrella's open
  row **B-45**: an id register declared against a backend that cannot allocate is a register
  in name only, and it cost a version number and a board id in the same afternoon. Audited against the same model. Nine of its ten
  macro stage edges carry data, which is why nothing was reordered; what was missing was
  the test for the tenth. The fake-edge test as a procedure, a **`Carries` column** in the
  plan's execution table so an unfillable payload is visible rather than remembered, an
  `Edges:` count the stage-4 gate reads, and a **group convergence check** after a
  fanned-out group and before the first worktree lands — because a per-task review reads
  one diff and the defect between two diffs passes both. Guards 318 → **333**: six for the
  new doctrine, nine more after an independent reviewer found three rounds of gaps in those
  six — including two that were defects rather than nits, both the same shape. A change
  that closes one of the two places its defect lives reads as closed.

### Fixed here

- **`skills.json`'s `agent-stack` description advertised two skills of four**, which is
  the open half of board row **B-48** — `list` and the family table both hid the harness
  layer entirely. Rewritten to name all four, and the README row with it. The closed half
  (`skillNames` checked in both directions) shipped in v0.33.0; this is the half nothing
  can check, so it is fixed by counting at release rather than by a guard.

### Recorded, not fixed

- **A concurrent session released `agent-stack` 0.9.0 and moved this repository's pin
  mid-run**, between this run's stage 0 and its stage 2. Nothing was lost — the working
  tree held one untracked brief — and the harvest ledger was corrected rather than left
  saying 0.8.0. Detected by `git submodule status` disagreeing with a reading taken forty
  minutes earlier, not by anything in the run.

## v0.58.0 — colour as ornament, and the scenario that outperformed the gates

`sheleg-design` 1.29.0 → **1.31.0**, carrying a twentieth style pack, **`paperclip`**,
measured off <https://paperclip.ing> — plus the fix pass its own routing scenario forced.

The pack holds a thesis the library did not: **colour is ornament.** A neutral coal field
with no functional colour anywhere in the interface — every control monochrome, every
container a hairline, every status a word with a mark beside it — and the whole chromatic
budget spent on two things a reader cannot click: a curtain of 96 gradient capsules behind
the headline, generated from one hue-rotation rule (+12.39° on the top stop, −10.45° on the
bottom, across 45 gradients and 89 distinct stops), and twelve gradient section badges under
a single noise recipe. Delete every colour from the page and it loses its poster, not its
meaning.

Two things about this release are worth the pin note.

**It was authored against a live concurrent run.** Another agent held the `PACK-TENOR`
lease on the same checkout and was mid-flight on `ora` and `tenor`. This work took its own
`git worktree` per that repo's `docs/DOCMAP.md`, left the shared tree untouched for the
whole authoring pass, and merged only after that run committed and released 1.29.0 — which
was the version this branch had already taken in order to avoid a collision, so the
collision arrived from the other side anyway. Filed in the pack's brief as a finding rather
than a footnote: a version is not reservable by guessing.

**Its routing scenario found twenty-six defects that three gates had passed three times.**
T29 ran blind against the installed bundle, went green on both branches, and returned
findings the consistency gate's check count did not move by one to accommodate — because
not one of them was structural. A token prescribed in prose and never declared; a 2.92:1
label on a tab a reader has to click; a second resting shadow hardcoding the wrong theme's
amber; three stagger formulas written as literals, which quietly made the reduced-motion
token a no-op on every diagram in the pack. Fifteen further findings against
`instrument-console` are filed on that repo's board (B-038 … B-043) rather than fixed,
because they belong to a pack the run does not own.

## v0.57.0 — two references measured, not composed

`sheleg-design` 1.27.1 → **1.29.0**, carrying the eighteenth and nineteenth style
packs. Both are live-site extractions, which in this family is the only legal way to
make a pack: the values are read off a shipped stylesheet and the ones that cannot be
are marked derived at their declaration.

**`ora`** — <https://ora.ai> — a warm coal field where **the accent is the inverted
field**, so the single solid object on a page is the one meant to be pressed; a serif
doing the sans job over a monospace that carries every machine fact; and a terminal
surface cut *below* the page plane. The library's first pack whose default theme is
dark, because that is the reference's own arrangement.

**`tenor`** — <https://heytenor.com> — the first extraction from a **hand-authored**
stylesheet rather than a compiled bundle, so the vocabulary is the reference's own.
Zero `border-radius` and zero `box-shadow` in the whole file, one hairline weight, and
an accent that only exists on hover and on focus: the page screenshots with no colour
in it at all. Severity is carried by value rather than hue, and by the word beside it.

Twelve defects in the two references are recorded in the packs rather than copied
forward. Two are worth naming from here because they are the class this family exists
to catch: `ora`'s `--border-strong` is declared once in the light `:root` and never
re-declared for dark, so it paints a paper-coloured hairline at 12.02:1 on coal; and
`tenor`'s accent clears its non-text floor by 0.02, and since contrast is symmetric,
every CTA label drops from 17.61:1 to 3.02:1 at the moment it is hovered.

Three ratios in the author's own prose were wrong on first write and were caught by
recomputing rather than by a gate, which skips a line naming no partner. They are in
the member's verification ledger as found rather than as avoided.

## v0.56.0 — the browser step in the pipeline stops being one vendor

`task-pipeline` 1.54.0 → **1.55.0**. The pipeline has told every web project to
check the rendered surface at three stages since 1.36.0 and named exactly one way
to do it — the `chrome-devtools` MCP, behind a plugin install. `playwright` now
sits beside it, **ranked by nothing**: the matrix states what each channel reaches
rather than which is better, one detection rule covers both, and a run stops at the
first that answers. Either satisfies the browser step; neither is a gate.

Two things the release settled that this family cares about beyond the browser. A
green **browser test suite** is the coverage half of stage 6 and never the look —
it proves what someone thought to assert, and the console error nobody asserted on
is exactly what the look is for. And what the look finds is fixed in the stage that
found it, on the same terms the stage's own gate already sets.

**The member's own release found a defect in the check that was supposed to prove
it.** A pipe inside a companion-matrix cell truncates every reader of that table, so
the `graphify` row had been passing its stage check without comparing anything since
the row was added. The first guard written for it tested the escaped spelling only,
and the independent reader broke it with a bare pipe in one move — then measured
every row and found `agent-sync` deriving nothing from `stage-10`. Both are closed,
guards 315 → 318, and the umbrella's own `B-40` was the same class from the other
side.

## v0.55.0 — a ninth router, for the layer that takes the money

The routing block named eight routers and none of them owned the payment and
analytics layer. An agent asked to build a paywall got UX from `super-ux`, the
visual from `sheleg-design`, the words from `copywriting`, and improvised the
Stripe wiring and the pixel — which are precisely the two seams that fail
without changing what the funnel looks like.

**`sheleg-dev` becomes the ninth router,** fourth in table order, among the ones
that say what the change contains. Its boundary is *wired, not decided*: the
tiers belong to `super-ux`, the look to `sheleg-design`, the words to
`copywriting`, and the price to nobody's skill. Refusal phrase «без интеграций».

**A premise was measured and disproved before anything was written.** The
assumption behind this work was that funnels are unrouted. They are not:
`routers-registry.js:31` has named them in the `super-ux` text all along. The
surviving gap was the pack behind the money, which is what this release closes.

**The first router that fronts a pack rather than a skill.** A route key must
equal the router name, so `sheleg-dev` cannot be split into six routes, and one
skill's description cannot advertise all six skills' trigger words. Routes may
now declare `sources` — one entry per skill, each carrying triggers that *that*
skill's own description advertises. `triggers` and `skill` are derived from them,
so `match`, the refusal-clash check and the self-match check read the table
exactly as before, and one new check holds every source against a shipped skill
so a typo in sources 2..N cannot hide behind a valid first one.

**The check that proves a trigger is advertised had been reading one line of
fifteen.** Its description parser used `$` under `/m`, which matches at the end
of the *first line*, so a folded YAML scalar was cut there: 74 characters of
`stripe-billing` instead of 993, for every skill, since the check was written.
`desc.length > 40` never fired because one line clears forty. Found because a
route whose triggers were real words from real descriptions was reported missing.
The end anchor is now `(?![\s\S])`, the floor is 200 characters, and whitespace
is collapsed for the reason `router_texts_test.js` already collapses it — a
folded scalar wraps, and `"оплата\n  подпиской"` is a phrase the skill does
advertise.

**Pins.** `super-ux` 0.39.0 → 0.40.0 and `sheleg-dev` 0.4.3 → 0.5.0, released in
this run. `agent-stack` 0.7.2 → 0.8.0 was released by another session while this
one was in flight: `check_pins.py` reported it BEHIND, the tag and npm confirmed
the release was complete, no run held a lease, and the coordination commit from
this run is contained in their `main`. Its `skillNames` gained `agent-harness`,
which 0.8.0 ships and the registry did not list — a version bumped without it
would have left the launcher advertising three skills against four.

**Coordination was red in all nine repositories** on the day the umbrella started
saying it was on: 41 problems, none of the configs ever run through `check`. Two
classes, both mechanical. Patterns matching no tracked file — the umbrella
guarded ten `skills/*` paths that a gitlink makes unmatchable, and seven members
guarded a `test/negatives.py` that `B-26` records the decision **not** to create.
And `.env.agent-sync` uncovered by `.gitignore`, one `git add -A` from a remote.
Eight of nine are clean now; `task-pipeline` is untouched on purpose, carrying
another session's uncommitted v1.55.0, and its own problem needs a decision
rather than an edit.

`sheleg-design`'s `.gitignore` also had an inert negation: `.claude/` excludes the
directory, and git cannot re-include a file whose parent directory is excluded, so
`!.claude/agent-sync.json` was doing nothing and the file survived only because it
was already tracked. `.claude/*` makes the negation real.

## v0.54.0 — four rows close, and three of them were filed on a premise that was wrong

A board is a claim about a repository, and this sweep found three of its own claims false
by measuring instead of reading — which is standing instruction #5 firing on the person
who wrote the board.

### Decided

- **Which channel a hook ships through (B-19).** Recorded in `docs/DOCMAP.md`: **the
  channel follows the shape of the thing, not a preference.** A plugin has a manifest and
  needs no write to the operator's file; a launcher has no manifest and no alternative,
  and the umbrella's `PreToolUse` entry is the backup that exists because
  `~/.claude/CLAUDE.md` was destroyed twice. Three events fire in both channels — six
  scripts, six jobs, not duplication. What is now forbidden and guarded: a member shipping
  a plugin manifest may never also wire itself into `settings.json`, because uninstalling
  the plugin would leave that entry firing and owned by nobody.

### Fixed

- **Standing-instruction ids are stable, and the collision that already happened is
  named (B-23).** `#1` was retired on 2026-08-13 and refilled the same day, so a citation
  of `#1` means two different rules depending on its date. Both sides have citations in
  shipped documents, so it is **recorded rather than rewritten** — renumbering either
  would make a published sentence point at a rule it never meant. The guard refuses any
  further reuse, a reorder, and the rule's own disappearance from the file it governs.
- **The code graph refreshes on this machine after all (B-24).** The row said it could
  not: `graphify . --update` needs an LLM key, but the CLI verb `graphify update .` does
  not, and it already refuses to overwrite with a smaller graph. **715 → 930 nodes**,
  1094 edges, curated graph backed up. Stated in both directions: `document` +161, `code`
  +76, and **`rationale` −22** — 54 labels only a semantic pass can produce. The stage-9
  hub check then ran for the first time: all 8 god-nodes are named in the docs.
- **`npm test` exists in `make-skill` and `sheleg-dev` (B-41)**, running exactly what
  their CI's blocking steps run.

### Caught by its own CI, one commit later

The coordination guard above read the **working tree**. Seven member configs had been
seeded locally, five committed, and the guard was green here while CI — which checks out
the pinned commits — failed on the two that were never committed. That is the same defect
as the pin guard two sections up, in a check written the same afternoon: *a check that
reads a working tree reports a state no clone can reproduce.* It asks git now, and was
watched failing on both shapes — file absent, and file present but untracked.

`sheleg-design` gitignores `.claude/` deliberately, so it un-ignores exactly one file
rather than the directory: `agent-sync` resolves a project by
`<root>/.claude/agent-sync.json` and nowhere else, so that config has no other home.

### Board

Nine rows closed today across five repositories. What stays open: **B-29** (99 rows at
`never` — the count comes down only when a person looks, which is the one thing a machine
may not do here), **B-43** and **B-17**, both parked behind a concurrent session's
unreleased `task-pipeline` v1.55.0, and **B-07** / **B-08**, waived at intake and
re-derived rather than quietly dropped.

## v0.53.0 — the pin is about a checkout, so it stops reading a working tree

`npm test` went red on 2026-08-14 with `'task-pipeline' pinned at 1.54.0 but the
submodule contains 1.55.0`. 1.55.0 existed nowhere: no tag carried it, npm had never
served it, and a clone of that hub commit would have installed 1.54.0 — the pinned
number. It was an uncommitted bump in a **concurrent session's working tree**, and the
gate had read the file on disk.

The invariant says *a checkout of any hub commit must install exactly the versions
`skills.json` advertises*. A checkout gets the submodule at its gitlink. Whatever a local
tree holds uncommitted is not part of that, and the remedy an operator would reach for —
bump the pin to 1.55.0 — would have advertised a version nobody had released.

### Changed

- **`test/pin_source.py`** decides in a pure module: `read_committed()` asks git, and
  `resolve()` returns one of four verdicts. `mismatch` fails. `dirty` and `blind` are
  **disclosed through `unlooked:`** rather than swallowed — a check that quietly ignores
  an edit is how the edit ships — and neither is red, because the pin is not what they
  disagree with. 7 fixtures on real git repositories, the third being the incident.
- **A real mismatch is still red, and now has its own plant.** That was the half that
  could rot silently: the loud half fires on every run, this one never would.

### Fixed

- **`test/run.js` discovers python suites instead of naming one.** `plant_guard_test.py`
  was hard-coded, and a second python suite arriving today would have been a second
  hand-written line — invariant #4 of this repository's own house rules, broken inside the
  file that runs the guards. An empty side is now reported as a broken glob rather than a
  passing suite.

### Board

**B-43** and **B-44** filed. The second is the one worth reading: the umbrella has
coordination and its submodules do not, so a lease taken on a board row here says nothing
about the member the row is worked in. Two sessions edited `skills/task-pipeline` at once
today and `npm test` was green on the mixture, which is exactly why nothing noticed.
**B-29** stays open with its blocker removed and its work parked, because filling `Human`
is the one thing in that ledger a machine may not do.

## v0.52.0 — two members learn to hear a machine writing

`super-ux` **0.38.2 → 0.39.0** and `seo-aeo-audit` **0.16.3 → 0.17.0**, pins and
README table moved with the pointers.

The pack now has a rule against the register that reads as generated, and it is
a **distinction rather than a ban**: a dash standing in for a full stop, a comma
or a colon is out, and a dash the language requires stays, because a global ban
makes Russian ungrammatical on its first line. `B062` errors on what can be
established without parsing grammar and reports the rest rather than claiming a
difference it has not measured; `B063` carries the no-terminal-full-stop rule
from the string registry out to titles and headings. Fifteen machine-drafting
markers now carry ids, and the rule enters the Brand voice hard rule, so it
reads in every session rather than only when an agent opens a reference.

`seo-aeo-audit` takes the same rules into track E as `E4b`, and opens with the
ceiling: there is no measured ranking penalty for an em dash, the section
carries no evidence tier, and it does not fork the marker list.

Three defects surfaced inside that work and were fixed in it. `super-ux` had
never run its own linters in CI while installing a rule requiring exactly that
of every other project; `B005` dated a file by mtime, which a fresh clone
rewrites, so it would have fired on every run; and `docs/brand/lint.py` was a
seeded copy 227 lines behind its source, which the gate could not see because
it checked that a command *instructs* the copy rather than that the copy is
current. All three now have checks, and the seeded-copy gate compares bytes.

## v0.51.0 — acceptance can refuse a run that skipped a stage it declared

Stage 10 asked for a ladder walk, a coverage table and closed ledgers. It never asked
the cheapest question: **does the ledger account for every stage the flow declares?**

This repository's own 2026-08-13 run closed at acceptance with `0,1,2,5,6,7,8,9,10`
recorded and 3 (spec) and 4 (plan) never stamped. The artifacts existed — the REQ table
and the module map — folded into the brief; their verdicts did not. Detection was
already there: the status line printed `3· 4·` and 73%, correctly. Nothing read it, and
a display nothing refuses on is not a check. Stage 7's release gate could not have
caught it either — it fires before 8, 9 and 10 exist and asks only about the tests
stage.

### Added

- **`scripts/stage-coverage.sh`**, seeded from `task-pipeline` 1.54.0, and named in
  stage 10's own criterion in `pipeline.json` — the criterion runs first, before the
  ladder walk.
- **A guard that requires both halves.** The script must exist AND the final gate must
  name it: a criterion citing a script nobody seeded is prose, a script no criterion
  runs is a file, and neither implies the other. Watched failing on a plant that
  removes only the naming half.
- **Exit 2 when it cannot look** — no config, no ledger — which is not a pass.

The two missing stages were then stamped for what actually happened, folded-into noted
in the line rather than invented as separate documents. Coverage went 9/11 to 11/11.
The command still exits 1, because stage 5 is genuinely `pending` while the loop runs —
which is the check being right, not the check being broken.

Closes **B-31**. Pin: `task-pipeline` 1.53.0 → **1.54.0**.

## v0.50.0 — 2026-08-14

This repository ran an eleven-stage pipeline against a config that declared no gate
criteria at all.

### Fixed

- **`pipeline.json` was a skeleton.** Every one of its eleven stages was
  `{id, state, name, gate: {type}}` — **no `gate.check` anywhere** — `run.loop` carried no
  `mode`, and `version` held the task-pipeline RELEASE (`"1.50.0"`) where the schema wants
  the config-format version. **Twenty-four violations of the schema this family ships, and
  nothing checked.** The 2026-08-13 artifact-root run passed eleven gates whose criteria
  did not exist in the config; the agent supplied them from doctrine, which is better than
  nothing and is not what the config is for.
- **Eleven real criteria, drawn from what this repository actually does** — the source
  ledger and the graph's measured lag at stage 0; the single write path through
  `protect()` at stage 5; the CI verdict read *by the ref pushed* and the pin sweep at
  stage 7; the registry rather than the pipeline at stage 8; and at stage 10, releasing
  the lease **before** closing its board row, because the claim tag and the status share a
  cell here.

### Added

- **`check_pipeline_matches_its_schema()`** validates the config against
  `pipeline.schema.json` and, separately, refuses a gate whose criterion is blank or a
  placeholder — a gate that passes by being unreadable is how eleven of them went
  unnoticed. Watched failing against both: a criterion cut to `tests pass`, and `version`
  put back to the release string. Negative self-test in CI: **10 → 11**.
- CI installs `jsonschema` so the contract is **checked** rather than disclosed as
  skipped; absent, the validator still says so through its `unlooked:` channel rather than
  going quiet.

## v0.49.0 — 2026-08-14

A release could publish over a red suite in six of this family's nine repositories, and
one of them proved it. Coordination went on the same day, after a second session released
three packages while this run was mid-flight.

### Fixed

- **A release cannot publish over a red `validate` any more.** On 2026-08-12 `sheleg-dev`
  tagged v0.4.1 while its own validate run for that exact tag **failed**, and npm served
  0.4.1 four minutes later: two separate workflows, nothing connecting them. `validate.yml`
  is callable now and `release.yml` declares `needs: validate`, so the release runs **after**
  the real suite rather than beside a copy of it — **not one plant is duplicated.** Porting
  a negatives runner into every repo was the alternative and was rejected: six copies of a
  258-line script is new drift surface.
- **A guard keeps the connection there** — the trigger, the call and the `needs`, each
  checked. Calling the suite without depending on it lets the jobs run in parallel, which
  looks gated and is not. Watched failing against the planted removal.
- Shipped in `sheleg-dev` 0.4.3 · `agent-stack` 0.7.1 · `super-ux` 0.38.2 ·
  `make-skill` 0.18.1 · `seo-aeo-audit` 0.16.3, and here. Each release run now shows
  `validate / validate` completing before `release` and `publish`.

### Added

- **Coordination is on.** `agent-sync` with the local-files backend: six shared registers
  under a lease (the board, the verification ledger, the retro, `skills.json`, the family
  table, `pipeline.json`), and `docs/AGENT_SYNC.md` linked from `CLAUDE.md` so nobody has
  to infer the wiring. The lease is exclusive **on this machine**, which is the guarantee
  that matches the situation rather than the stronger one the record plane suggests.

### Why now, and what it cost to find out

A second session ran its own pipeline in these repositories while this run was working:
it released the umbrella to 0.48.0, `agent-stack` to 0.7.0 and `make-skill` to 0.18.0, and
added standing instruction #9. Nothing was lost — but this run wrote one CHANGELOG at a
version **behind its own tree**, caught a member moving under it twice, and found its own
uncommitted work sitting on `main` in two repositories. None of that is visible without a
lease.

Two board rows came out of turning it on: **B-34**, where `agent-sync`'s id registers read
a config key no shipped config writes and an absent key becomes `re.search("")`, which
matches — so `check` crashes instead of reporting. That is standing instruction #1 inside
the coordination tool, and `task-pipeline`'s own config has the same wrong key.

## v0.48.0 — 2026-08-14

The family gains a protocol layer, and loses the second copy of one it already had.

### Changed

- **`agent-stack` 0.6.1 → 0.7.0** — a third skill, **`agent-interop`**: the protocols an
  agent speaks outside its own process. MCP pinned at revision `2026-07-28` with the four
  features it deprecated (`sampling`, `roots`, `logging`, dynamic client registration),
  running many servers at once, mounting one so a client can reach it, the registry, A2A
  1.0, and the gateway layer. `skills.json` declares all three skills — the symmetric
  check added in v0.30.0 would otherwise let a shipped-but-undeclared skill reach nobody.

- **`make-skill` 0.17.1 → 0.18.0** — hands the protocol over and keeps the skill-author
  delta. Its `references/mcp.md` had been pinned to spec revision `2025-11-25` and called
  MCP *"a stateful protocol"* with an `initialize` handshake; the live specification now
  serves `2026-07-28`, whose own summary reads *"Stateless, self-contained requests."*
  Two descriptions of one protocol drift, and the stale one is indistinguishable from the
  current one — so there is now one description, it carries the revision it was read
  against, and a validator fails the build without that stamp.

### Known

- **`sheleg-dev` is pinned at 0.4.2 while npm serves 0.4.3.** Pre-existing, not from this
  run, and deliberately not adopted here: moving a pin to a release whose gate this run
  never executed is how *green* comes to read as *verified*. `npm test` is unaffected —
  `check_pins.py` is outside it by design, because the gate must work offline.

## v0.47.1 — 2026-08-14

The family's own standing instruction, applied where it was written. Until now #6 and its
corollary lived in this repository's retro and were honoured in exactly one repo of eight.

### Added

- **`test/plant_guard.py`** — one implementation of *did the plant actually land*, now in
  the umbrella, `make-skill` and `seo-aeo-audit`. `snap` before a plant, `verify` after:
  it compares **content and mode**, ignores `.git` churn, refuses when handed no tree or
  no snapshot (instruction #1), and keeps its manifest outside the tree it measures.
  Nine fixtures, wired into `test/run.js` — Python, so the `*_test.js` discovery cannot
  find it and the tally counts it explicitly rather than silently omitting it.

### Fixed

- **Every file-editing plant in this repository proves it landed.** Six inline guards
  replaced by the helper; three per-anchor asserts inside Python kept, because a named
  anchor is stronger evidence than a tree diff.
- **The last `sed -i` here is gone.** BSD sed needs an argument to `-i`, so the
  SSH-submodule-url plant errored and changed nothing on macOS — it could only ever be
  exercised in CI, which is how a broken plant elsewhere went unnoticed for two days.

### Why a script rather than a careful copy

The guard was written inline, once per step, and produced a different defect in each:
`cmp -s A B && …` killing the step under `set -eu` when the files DIFFER; an unquoted
path; a raw triple-quoted string closed by the pattern's own leading quote; a heredoc
passed where a shell function expected an argv; and a content-only comparison against a
plant whose whole effect is `chmod` — **that one shipped into a pull request and CI caught
it.** A sixth was in the helper's own docstring, where naming the triple-quote bug with
the literal characters closed the docstring. A finding class seen twice becomes a script.

### Six pins, one sweep

`sheleg-dev` 0.4.2 · `agent-stack` 0.6.1 (which also ships two CI fixes that had sat on
`main` unreleased, closing B-32) · `make-skill` 0.17.1 · `seo-aeo-audit` 0.16.2, on top of
the four already current. `python3 test/check_pins.py` re-measured all eight before this
push and reports every pin at its release.


### And a check on the check

`npm test` was green on a `validate.yml` **GitHub could not parse**: an inserted line
carried one space of indentation instead of twelve, the run answered *this run likely
failed because of a workflow file issue*, and the local suite had no opinion. Twice in one
session a mechanical edit to a workflow produced YAML only the remote could reject.

- **`check_workflows_parse()`** parses every workflow and fails when one does not, or
  when it parses but declares no jobs — a workflow that runs nothing is indistinguishable
  from a passing one. Watched failing against the exact defect, quoting GitHub's own
  wording. Negative self-test in CI: **9 → 10**.
- A hand-rolled indentation check was tried first and **passed the planted defect**,
  because it examined only the first line of each block scalar and the damage was
  mid-block. Re-implementing YAML to avoid a dependency is how that becomes a third bug,
  so the guard uses a real parser — and **says so when it cannot run**: the validator
  gained an `unlooked:` channel, because a check that goes quiet on missing input is the
  shape this repository refuses.

## v0.47.0 — the one thing `update` did not update

`B-22`, filed at stage 8 of the previous run and fixed here because a hook nobody
receives is a hook nobody has.

The settings entries point at `~/.sshlg-skills/runtime/`, never at the package — run via
`npx`, `__dirname` is npm's cache and npx may prune it, which would leave hooks failing
silently on every prompt. So the package's `hooks/` and `lib/` are copied into the
operator's own directory and THAT is what runs. The copy lived in a closure inside
`cmdHooks` and ran on `hooks install` alone, which made the wired runtime the one thing
`update` did not touch.

Watched on a real machine at v0.46.0: `npx sshlg-skills@latest update` brought six
plugins to their new versions and left the runtime at **24 modules against the package's
25**. The module missing was `injectors.js` — the whole point of that release — so its
`SessionStart` line was published, installed, and dead. **Every hook improvement since
v0.42.0 had been reaching machines the same way:** only via a command nobody had a reason
to re-run.

### Fixed

- **`update` now refreshes the wired runtime**, and prints what moved — new files
  named individually, because a count alone would have hidden this defect just as well
  as silence did.
- **Refresh, never install.** `create` stays `false`: a machine with no runtime has not
  consented to hooks and an update is not the moment to ask — the same rule the routing
  block's own refresh follows. What it is NOT is "leave an existing runtime alone"; this
  repository has recorded three times that a rule written to protect a first run gets
  applied on the hundredth, and refusing to refresh what is already there would be the
  fourth.
- A runtime that cannot be refreshed **says so and fails the update** rather than
  passing quietly. Silence is what made this invisible for five releases.

### Added

- **`lib/runtime.js`** — one home for the copy, called by both `hooks install`
  (`create: true`) and `update` (`create: false`). `stale()` reports what is missing or
  differing without writing, which is how the fix was verified against the real machine
  before it was released.
- **8 fixtures** in `test/runtime_test.js`, including the B-22 machine exactly (a runtime
  missing the module the release exists to ship) and three-run idempotence proven by
  hashing the tree.
- **A guard on the WIRING, not just the module.** `check_update_refreshes_runtime()`
  reads `cmdUpdate`'s own body and fails when it stops referencing `lib/runtime.js` or
  drops `create: false`. The fixtures prove the copy works and cannot prove anybody calls
  it: delete the call and all eight stay green while the defect returns whole. That gap
  is how B-22 survived. Scoped to `cmdUpdate`'s body, because a repo-wide grep would be
  satisfied by the `cmdHooks` call that was always there. Watched failing against a
  planted removal, with a matching negative self-test in CI (**8 → 9**).

## v0.46.0 — 2026-08-13

The family stops naming its paperwork after another pack, and the machine can finally
say who else speaks before your first prompt.

### Added

- **`sshlg-skills injectors`** — the enabled plugins that register a `SessionStart`
  hook, with the path to each `hooks.json`. The routing block has said since v0.36.0
  that another pack's always-on mandate does not outrank the family's map; nothing here
  could tell you whether such a pack was switched ON, and the one time it mattered the
  answer took a hand-written Python one-liner. It runs on a clean machine too, printing
  `none` — a check whose output nobody has ever seen is indistinguishable from a broken
  one.
- **One line in the session block** when something else does inject, naming the plugins
  and nothing else. The block is ~90 tokens on purpose: it exists because a pack that
  prints its whole doctrine into every session is the 854-token cost this family
  measured elsewhere and removed, and three file paths every session would re-commit
  that mistake in miniature. Silent when nothing else injects.
- **It reports what INJECTS, never what competes,** and says so in its own output. Of
  the four injectors enabled on the machine this was built on, all four print their own
  state rather than competing instructions, and no machine can sort those apart. A list
  presented as a list of offenders would be a judgment about other people's packs
  dressed as a measurement. **The recorded audit in the machine's own `CLAUDE.md` named
  three; the mechanism found four.**

### Changed

- **`docs/superpowers/` → `docs/evidence/`** here and in six members, following
  `task-pipeline` v1.53.0, which renamed the default and made the root **resolvable**
  (`paths.artifacts`, else an existing `docs/evidence/`, else an existing
  `docs/superpowers/` — the legacy name stays supported and no run warns about it).
  The records inside moved with `git mv` and were **not rewritten**: a brief describes
  where things were when it was written.
- Six pins move in one sweep: `task-pipeline` 1.53.0, `super-ux` 0.38.1,
  `sheleg-design` **1.24.0 → 1.27.1** (three releases behind, not one — the pin lag
  recorded after the last sweep undercounted), `seo-aeo-audit` 0.16.1, `agent-sync`
  1.10.0, `make-skill` 0.17.0.

### Not done, deliberately

- **B-19 / C-01 — the two-channel question stays open.** This release adds output to a
  hook that is already wired rather than a new channel, so the write to the operator's
  file did not grow. Deciding where the family's hooks belong inside a run about a
  directory name would be the opposite of the deliberate decision the board asks for.
  `statusLine` cannot move to a plugin at all — no `plugin.json` among the 36 installed
  declares such a field — so that channel stays double whatever is decided.

## v0.45.0 — 2026-08-13

### Changed

- **Four pins moved in one sweep** — `task-pipeline` 1.52.0, `super-ux` 0.38.0,
  `sheleg-design` 1.24.0, `seo-aeo-audit` 0.16.0. Three of them had been behind
  since the 2026-08-12 run reported them (B-16), and standing instruction #5 is
  why they move together: fixing the one member a log names is what made an
  earlier release fail twice in a row.

  `task-pipeline` 1.52.0 completes the hook set the pipeline can own — the
  compaction boundary, an abandoned run, a subagent finishing, and a question
  before the product is edited ahead of the plan. Its ledger gains one shape for
  all three observations rather than three, because a grammar is read by four
  documents and every shape added is one each of them must learn.

  **The sweep was still moving when it closed.** `sheleg-design` cut 1.25.0 while
  these four were being verified, so this release pins 1.24.0 and `check_pins`
  reports exit 2 — every pin exists, the bundle installs what it advertises, and
  one member is a release behind the world. Standing instruction #5 says to say so
  rather than push a third time, and this is saying so.

## v0.44.1 — 2026-08-13

### Fixed

- **The progress numerator counted lines too.** v0.43.0 fixed the denominator and
  left the same defect on the other side of the fraction: a stage that a loop
  re-enters writes a second `stage:` line, which is normal and means one stage, and
  the count treated it as two. This repository's own run printed
  `gates 12/11 · 109%`.

  Distinct stages now, with the **last** verdict for an id winning — an earlier
  pass must not outvote a later failure, which is the same "history satisfies the
  gate" shape the release gate was fixed for an hour earlier, arriving in the
  status line.

  Found by looking at the widget while it described the run that built it.

## v0.44.0 — 2026-08-13

### Fixed

- **The repository gate judged commits belonging to other repositories.**
  `.claude/settings.json` wires the gate for *this* project, and the hook ran
  `npm test` in `CLAUDE_PROJECT_DIR` for any `git commit` — so a commit made
  inside a submodule was refused on the umbrella's verdict about a change it does
  not contain. It deadlocked a release while it was happening: the umbrella was
  red **because** the submodule had not shipped yet, and the submodule could not
  commit the fix because the umbrella was red.

  A commit for this project must stage something in this project. That is the
  decidable form of the question, and the payload carries no shell working
  directory to answer it any other way. Nothing staged here → the gate says
  nothing.

### Notes

- `task-pipeline` pinned at **1.51.0**, which fixes two defects in the release
  gate this repository's own run shipped the night before: a gate keyed to
  `stage: 6` blocked every release in any project whose flow has six stages, and
  the gate read a verdict typed by the agent it constrains. It now resolves the
  tests stage from `pipeline.json` and requires an observed exit code beside the
  claim.
- This repository declares `gate.command` for its tests stage, so its own releases
  are corroborated rather than asserted.

## v0.43.0 — 2026-08-13

The progress line stopped claiming a finished run, and the routing block became
reachable in full.

### Fixed

- **The status line reported `gates N/N` at every point of every run.** Both
  numbers came from *how many `stage:` lines the ledger happened to hold*, so a run
  at stage 4 of ten printed `gates 5/5` — which reads at a glance as finished.
  `task-pipeline`'s own `references/progress.md` names this exact failure: *"a bar
  reading `gates 5/11` in a project with six stages is a false success in the
  purest form the pipeline has, printed in the place designed to be trusted at a
  glance."* We shipped it in v0.41.0 and did not catch it in v0.42.0.

  The denominator now comes from the project's `pipeline.json` → `stages[]` and
  from nowhere else. **The example flow's eleven are deliberately not a fallback**:
  a host project replaces them, and guessing reproduces the defect with a number
  that looks authoritative. With no stage list the line prints a count — `5 gates
  passed` — because a count claims nothing about what remains.

- **Four of the eight routers could never be named.** The routing block carries
  `copywriting`, `seo-llmo`, `evidence-docs` and `agent-sync`; the prompt hook's
  table held four routes and none of them. "The agent picks the right skill
  itself" was structurally impossible for half the family. Each new route's
  triggers are still words its own skill advertises, and a fixture now compares the
  table against the registry so the two cannot drift apart again.

- **A trigger phrased as a question was silenced by the question filter.**
  `seo-aeo-audit` advertises «почему упал трафик» and «почему нет позиций» — the
  generic "a question is not an instruction" rule silenced the skill on exactly the
  words it claims. A trigger that itself carries a question word now wins, for any
  route; a plain question over a plain trigger still does not.

### Added

- **The progress block is printed by a hook, from the ledger.** The doctrine is
  that every glyph is derived from the verdict the gate wrote *and from nothing
  else* — and a block typed by the agent is a summary written from memory, the
  easiest artefact in a run to get confidently wrong. A block emitted by a hook
  cannot be written from memory: that process has no memory, only the file.

- **The rail, the bar, and what is actually waiting.** Glyphs `✓ ▶ · ✗ ⊘` — a
  failed gate and a skipped stage no longer render like a passed one — plus the
  percentage, how long the run has been going, and `⏸ waiting on you` when a
  **manual** gate has no verdict.

- **Taskbar progress and a ping at the moment a person is required.** OSC `9;4`
  moves the terminal's own progress indicator; OSC `777` pings when the run reaches
  a manual gate. That gate is the only moment nothing advances until the operator
  acts, which makes it a better trigger than "Claude went quiet 60 seconds ago".

- **The un-routed path escalates, once.** When a prompt reads as work the family
  routes and no run is open, the first `Edit`/`Write` of that turn asks — naming
  the route, what it owns, and the phrase that declines it for the rest of the
  session. `ask`, never `deny`: the routing block's own boundary says a typo or a
  one-line edit does not go through the pipeline, and no hook can tell a typo from
  a feature. `Bash` is not gated, because that would put a permission prompt in
  front of running the tests rather than in front of the change.

- **`pipeline.json`** — this repository declares its own eleven stages and records
  `run.loop`, so the pacing decision has a home instead of being re-asked at every
  intake.

### Notes

- **A hook cannot make a model invoke a skill.** It can refuse the un-routed path
  and name the route. Promising more would be the false guarantee
  `task-pipeline`'s `references/hooks.md` warns about, and the module says so in
  its own first paragraph.
- `isAllowed` now validates **every** sequence in a concatenation rather than the
  first. The ledger hook sends taskbar progress and a ping together, and Claude
  Code drops the whole field if any part is outside the allowlist.
- Ratchets: **24 suites, 469 fixtures** (was 23/427), 8 pinned members. Counted by
  running `npm test`.

## v0.42.0 — 2026-08-13

The family's hooks stopped only speaking and learned to hold.

### Added

- **A `PreToolUse` guard over the operator's instruction files.** `lib/backup.js`
  has ruled since v0.35.0 that a copy which cannot be taken cancels the write —
  but only for writes *this pack* performs. An agent editing `~/.claude/CLAUDE.md`
  with the `Edit` tool, or redirecting into it from a shell, passed nowhere near
  `protect()`. Two defects in this repository's history destroyed or overwrote
  exactly that file, and both times the copy that saved it was made by hand.

  Now every route is covered: five files (`~/.claude/CLAUDE.md`,
  `~/.codex/AGENTS.md`, `~/.gemini/GEMINI.md`, `~/.cursor/rules/sshlg-routing.mdc`
  and `~/.claude/settings.json`), every write tool, and the Bash forms that write
  without one — redirects, `tee`, `sed -i`, `cp`, `mv`, `rm`, `~`- and
  `$HOME`-spellings. A copy that cannot be proven **denies** the call and says so.

  The matching happens inside the hook, never in the entry's `if` field: the
  hooks reference states that filter is best-effort and **fails open** on a
  command it cannot parse, and a guard with a documented bypass is not a guard.

- **Three machine rules that were written down and broken anyway** (`lib/hygiene.js`):
  a bare `npx skills update <family member>` is refused with the launcher command
  in the reason; after any skills-CLI run the shadowing plain copies are named;
  and `obsidian-wiki setup` can no longer silently truncate the active config —
  the keys it drops are restored from a snapshot taken before it ran, with the
  values it wrote kept.

- **This repository's own gate, in a committed `.claude/settings.json`.** A
  `git commit` runs `npm test` first and is refused while it is red; a `SKILL.md`
  whose front matter breaks the Agent Skills limits is reported in the same turn
  it was written. The gate is honest only because of a number: the suite costs
  3.3 s here, and at three minutes this would be a gate people route around.

- **`Notification`, `ConfigChange` and `FileChanged`.** A desktop ping when a long
  run goes idle; a notice when something else overwrites these entries; one line
  when the run ledger advances a stage. `SessionStart` also returns `sessionTitle`
  and `watchPaths` now, and runs on `resume` and `fork` — without those a resumed
  session got no routing pointer at all.

### Fixed

- **The prompt hook lost every inflected form of every trigger.** The trigger
  table is written in the nominative singular, because that is what a skill's
  `description` advertises; a person writes *сделай фичу*, *запусти миграцию*,
  *добавь интеграцию*. Substring matching scored **11 of 20** realistic prompts.
  Matching is now stem-based with a closing word boundary — **18 of 20**, with no
  new hit on a question or a refusal phrase. The boundary is the precision budget:
  without it `аудит` fires on `аудитория`.

- **Two backups of one file inside the same second were one backup.** The stamp
  resolves to the second and an agent edits faster than that, so the second copy
  took the first one's name and overwrote it — losing the content the first copy
  existed to preserve. Found by the end-to-end fixture, which had meant to test
  something else entirely.

- **The event list lived in two places.** `plan()` and `removal()` each carried
  their own copy, which agree until someone adds an event to one of them and
  `hooks remove` quietly stops being an undo. One list now, `WIRED`.

### Notes

- `ConfigChange` **cannot report anything at the time it fires** — the reference
  states it discards `systemMessage` and `continue`, delivers no
  `additionalContext`, and a change it blocks surfaces no message to you or to
  Claude. So it records and `SessionStart` speaks on the next session. That is the
  honest shape, and it is written down rather than worked around.

- Ratchets: **23 suites, 427 fixtures** (was 16/303), 8 pinned members. Counted by
  running `npm test`.

## v0.41.1 — 2026-08-12

### Fixed

- **v0.41.0 wired the package's own path, which breaks for everyone who is not
  the author.** `hooks install` computed the script location from `__dirname/..`.
  From a clone that is the repository and works; run the documented way —
  `npx sshlg-skills hooks install` — it is npm's cache, and npx is free to prune
  it. The result would be three hooks that work until the cache is cleaned and
  then fail **silently** on every prompt, which is worse than not installing them.

  `install` now copies `hooks/`, `lib/` and `skills.json` into
  `~/.sshlg-skills/runtime/` and wires that — the same reason the routing block is
  written into a file the operator keeps rather than referenced from wherever the
  pack happened to run. The copy is refreshed on every `install`, including when
  the settings need no change: after a package update the paths were still right
  while the code behind them was stale.

  Two fixtures hold it: the runtime directory must not look like a package path,
  and all three wired commands must point inside it.

## v0.41.0 — 2026-08-12

### Added

- **The family now engages by itself, through three hooks it owns**
  (`npx sshlg-skills hooks install`). The routing block loads in every session
  and was still routed around, because prose in a long file loses to whatever
  spoke last. These are what speak first.

  - **`SessionStart`** — one ~90-token note saying the block is not advisory.
    Deliberately a **pointer**: the block already carries every router's text and
    is its single home, so this supplies only the salience of arriving last. This
    is the mechanism measured at **854 tokens** in another pack and switched off
    in v0.36.0, which is why a fixture caps this note's length. The difference
    between the two is not the mechanism, it is that one enforces the operator's
    own routing and the other competed with it.
  - **`UserPromptSubmit`** — names the route a prompt asks for, and **prints
    nothing on the turns that are most of them**. Conservative for the doctrine's
    own reason: every router's boundary warns that over-routing teaches an agent
    to route around it. A question beats any positive signal, a refusal phrase
    silences it completely, and no signal emits nothing — three separate reasons,
    each fixtured separately.
  - **`statusLine`** — where the pipeline is, read from `.task-pipeline/run.md`,
    the ledger the run already keeps and which already survives a compaction.

    ```
    ▶ 5 Build auto · gates 4/5 · iter 2 · holds 1 · touch 1
    ```

    Nothing here is computed: the iteration count is the number of `iter:` lines,
    the gate count comes from `stage:` verdicts, and an **unreported** `holds:`
    renders `holds —` rather than `holds 0` — a silent stage must not look like a
    clean one. That rule and the ledger's grammar are `task-pipeline`'s
    (`references/progress.md`), not this repo's; a status line that invented its
    own numbers would be the fourth copy of the truth.

- **`lib/triggers.js` cannot grow a routing policy of its own.** Every trigger it
  fires on must already appear in the target skill's shipped `description`, and
  `test/triggers_test.js` reads those descriptions and fails on any that does not.
  The first version of this table was authored rather than derived and the fixture
  rejected **eight** invented words on the first run. Whole phrases, never bare
  ones, for a second reason found the same way: a bare `дизайн` sits inside the
  refusal «без дизайна», so saying the phrase that declines a route would have
  tripped it.

### Changed

- **`hooks install` refuses to take a status line it did not set.** A `statusLine`
  held by something else is reported as a conflict and nothing is written;
  `--force` takes it *and parks the displaced value* under `displaced:statusLine`,
  so `hooks remove` gives it back and the settings file round-trips byte for byte.
  The same shape `--adopt` already follows for router wording — a value replaced
  with consent and then not returned is the same defect under a different key.

  Both write paths go through `protect()` in `lib/apply.js`. `settings.json` has no
  version control behind it either, and this pack does not get a second write path
  to a file the operator owns.

### Ratchets

13 suites/269 fixtures → **16/303**.

## v0.40.0 — 2026-08-12

### Changed

- **Pins: `task-pipeline` 1.49.2, `sheleg-design` 1.19.0.**

  `task-pipeline` 1.49.2 fixes a defect the token audit had been pointing at
  without anyone reading the file: four rows of its doctrine index sat between a
  bullet list and the next heading with no delimiter row above them, so GFM never
  opened a table and an agent read four lines of literal pipes. Those rows had
  taken the third item of *"Three things the grill does"* with them — the list
  promised three and delivered two. The item was restored from
  `references/grill.md` rather than the count reduced to two, because the
  reference proves what was lost.

  `sheleg-design` 1.19.0 is another agent's fourteenth style pack, adopted
  unchanged. Verified that it keeps the router delegation added in 1.18.0 before
  the pin moved — a member released mid-flight is the ordinary case, not a reason
  to skip checking that the previous change survived it.

### Note — the pin gate did its new job on its first real encounter

`sheleg-design` shipped 1.19.0 while this release was in flight. Before v0.37.0
that turned this repository's CI red for someone else's release, five times in one
day. It now returned **exit 2** — every pin real, one not the newest — which is a
warning and a run-summary note rather than a failure. The sweep then re-measured
all eight members in one pass rather than fixing the one the log named, per
standing instruction #5.

### Note — task-pipeline's body, measured rather than estimated

It is **5969 against the 5000 cap**, up 108 from restoring the lost bullet.
Correctness over a soft cap it already exceeded. The gap is now bounded by
measurement so it stops being re-litigated: the whole doctrine index is 555 tokens
(320 descriptive, 235 reference names), so compressing every description to nothing
closes at most **26% of the 1219-token gap**. The remainder lives in the Stages
table's `Gate` column — `grep -c '^\*\*Gate' references/stages.md` returns **0**,
so the body is its only home — and in the five-step operating procedure. Closing it
means moving content into references: a restructuring of that skill, not a trim.
Three prose trims across this programme produced 35 tokens between them.

## v0.39.0 — 2026-08-12

### Changed

- **Four members' installers now write the routing block themselves** (closing
  B-06, carried since 2026-08-06). Pins move to `task-pipeline` 1.49.1,
  `agent-sync` 1.9.0, `make-skill` 0.16.0, `sheleg-design` 1.18.0.

  Until now only `super-ux` delegated. Installing any other member alone left it
  with no router at all — the agent had the skill and no rule saying when to
  reach for it. The bundle writes all eight, which is why nothing looked broken:
  the gap only opened for someone installing one member.

  The row said four members, and four was right for a reason worth recording.
  Five of the eight own a router; the other three — `seo-aeo-audit`,
  `sheleg-dev`, `agent-stack` — own none, and `scope({member})` returns nothing
  for them. Adding an offer to those installers would print *nothing to write*:
  noise, not a fix.

  Each delegates to `npx sshlg-skills routers --member <this>` rather than
  rendering the block, because `--member` scopes the write to that skill's own
  section, and because the launcher is the only writer that copies the operator's
  global instruction file first. **Isolation verified per member**, not argued:
  two sections of a real block were damaged, the installer run, and its own
  section came back repaired while the other stayed byte-for-byte. The
  absent-launcher path prints the command instead of failing, and the
  non-interactive path records an opt-out and takes its backup — both exercised.

## v0.38.0 — 2026-08-12

### Fixed

- **The npm half of the pin check had been inert for six of eight members**
  (B-15, found while disproving B-10). `check_pins.py` resolves a package name
  by trying the `npm` field, then the member name, then the repo basename, and
  rejects any name whose `repository` is not ours. That last guard is correct and
  load-bearing — the bare `task-pipeline` on npm belongs to node-task — but `npm`
  was **unset for all eight members**, six publish as `@ssheleg/<name>`, and
  `task-pipeline` publishes as `task-pipeline-skill`.

  So six pins were never compared against the registry at all. They were printed
  as `(tag; not on npm)`, the git-tag comparison carried them, the tags happened
  to agree, and nothing ever went red. This is the failure the file's own
  docstring names: *they can all agree and all be wrong.*

  Fixed by **declaring** the package name per member and having `test/validate.py`
  compare it with the submodule's own `package.json` in both directions — a
  missing `npm` where the member publishes one fails, and a declared name the
  member does not publish fails. Deriving `@ssheleg/<name>` would have passed
  today and broken on the two members already publishing under a third shape;
  this is the same rule the map applies to `entry`, which is declared and never
  guessed.

  After the fix all eight compare against npm and the `(tag; not on npm)`
  annotations are gone. CI carries a two-plant negative self-test — drop the
  field, then declare a package the member does not publish — and both plants
  assert they changed the file before the validator is run. Disarming the guard
  makes that step exit 1, which was checked rather than assumed.

- **B-10 was no longer true.** `@ssheleg/sheleg-dev` is on npm at 0.4.1, exactly
  the pinned version, and its last release run reports `job publish: success`.
  The `ENEEDAUTH` failure recorded against v0.3.0 was fixed at some point and the
  row was never updated. All eight members have publishing armed and all eight
  publish. Closed as verified, not as assumed — what the row was really pointing
  at was B-15.

## v0.37.0 — 2026-08-12

### Changed

- **`check_pins.py` stopped failing this repository for other people's
  releases** (closing B-13). It asked one question — *is every pin the latest
  release?* — and that is a fact about the world, not about the commit under
  test. Five runs went red in one day because `task-pipeline`, then `super-ux`,
  then others shipped while this repository's own release was in flight, and
  every fix was a pin bump unrelated to the change being tested. A gate that
  fails for someone else's release teaches people to re-run it rather than read
  it.

  It now answers two questions and CI treats them differently:

  - **exit 1 — a pin names a version that was never published.** The commit is
    wrong on its own terms: a checkout installs something that does not exist,
    and no later release repairs that commit. Blocks, with a `::error::`.
  - **exit 2 — every pin is real, one is not the newest.** The world moved.
    A `::warning::` plus a run-summary listing the behind pins, and the job
    passes.

  Evidence, because three exit codes nobody watched fire are three guesses:
  `99.99.99` planted into `skills.json` produced `MISSING` and exit **1**; a
  genuine older release, `0.36.1`, produced `BEHIND` and exit **2**; restoring
  the file produced exit **0**. Each plant asserted that it changed the file
  first — a plant that no-ops is indistinguishable from a pass. The CI step's
  branching was then run for all three codes against a stub, confirming
  1 → fail, 2 → pass with the summary written, 0 → silent.

### Added

- **`check_pins.py --self-test`**, in CI's blocking path because it is pure and
  needs no network. Five cases over `classify`, including the two that keep it
  honest: a pin absent from every published version is `missing` even when
  nothing was published at all, and a pin that exists while the newest is
  unknown is `ok` rather than `missing` — otherwise a slow registry would fail
  valid commits. It also asserts the verdicts differ from one another, because
  this repository has shipped a measurement that returned the same answer for
  every input (standing instruction #4).

- **Standing instruction #6: a plant anchored on prose stops planting when the
  prose is reworded, then reports the guard it can no longer disarm as broken.**
  Three times in one session — `make-skill`'s myth list, `agent-sync`'s awk
  pattern, and `agent-stack`'s description, which turned **every push red for a
  validator that was fine**. Anchor plants on the file's shape and make them
  assert they changed something.

## v0.36.0 — 2026-08-12

### Added

- **The map now says it outranks doctrine another pack injects into every
  session.** Superpowers' plugin registers a `SessionStart` hook on
  `startup|clear|compact` that prints its whole `using-superpowers` skill — 854
  tokens measured with `cl100k_base`, wrapped in `EXTREMELY_IMPORTANT`, opening
  with *invoke skills BEFORE any response or action* and *before entering plan
  mode, invoke the brainstorming skill first*.

  That is not a skill an agent picked from a description. It is mandatory text
  in the context of every session, and it beat this family's routing in
  practice: a session opened in a repository was told to brainstorm before it
  consulted the map. Twelve of Superpowers' fourteen skills cover ground the
  family already owns — `brainstorming`, `writing-plans` and `executing-plans`
  are `task-pipeline` stages 2–5; `writing-skills` collides with `make-skill`
  head-on.

  The injected text concedes precedence itself — *user instructions take
  precedence over skills* — but says so in a closing paragraph while opening at
  maximum priority. A precedence that holds only if the reader reaches the last
  line is not a precedence, so the block states the resolution: repository work
  routes through `task-pipeline`, and brainstorm, spec and plan are its stages
  2–4, not a cycle beside it.

  **+116 tokens as actually paid**: the installed block measured 2672 before and
  2788 after. The rule tokenizes to 127 standalone — quoting that number would
  have been a measurement of the wrong thing, since tokens merge across the
  boundary where the text is spliced in. Against the 854 removed by disabling
  the plugin, the machine pays 727 fewer tokens per session.

  It sits in the map section rather than becoming a ninth router, because it
  arbitrates between packs rather than deciding when to route. A lone member's
  installer renders no map and therefore does not arbitrate on the family's
  behalf; a fixture asserts the rule cannot leak into an empty roster.

## v0.35.0 — 2026-08-12

### Added

- **A command that edits the operator's unrecoverable file now takes its own
  copy first** (`lib/backup.js`, closing B-05, carried since 2026-08-06). Two
  defects in this repository's history destroyed or overwrote
  `~/.claude/CLAUDE.md` — a file with no version control behind it — and both
  times the copy that saved it existed because an agent happened to make one,
  once ten minutes before it was needed. That is a habit, and a habit protects
  whoever remembers it.

  Copies land in `~/.sshlg-skills/backups/`, ten per file, pruned oldest-first.
  Three decisions are load-bearing:

  - **Never beside the original.** `~/.cursor/rules/` loads every `*.mdc` it
    finds, so a copy dropped next to the file it protects can be read by the
    tool that owns the directory as an always-apply rule. A missing `home` is
    therefore a refusal to write, not a quieter place to put the copy — the
    tempting fallback, the file's own parent, is the exact mistake.
  - **A failed copy cancels the write.** Degrading to "no backup, wrote anyway"
    reproduces the situation this replaces, minus the agent who used to notice.
    The run reports `НЕ записан` with the reason and the file is untouched.
  - **The copy is read back and byte-compared before the original is touched.**
    A `writeFileSync` that returned is not evidence that bytes landed.

  Backing up happens after the write is decided and the bytes are known to
  differ, so an idempotent run — which is most `update` runs — leaves nothing
  behind. Proven on the real file: three consecutive `routers --update` runs
  hold hash `cf59cc11`, and the backup directory stays empty.

### Fixed

- **Two backlog rows said `closed` in their text and `open` in their status
  column** (B-04, closed 2026-08-11; B-12, closed 2026-08-12). The board is
  read to decide what to work on next, and a row that contradicts itself is
  worse than a stale one — it costs a reader the time to work out which half to
  believe.

## v0.34.0 — 2026-08-12

### Fixed

- **`agent-stack` shipped a second capability and the catalogue never said so.**
  v0.6.0 added `agent-evals` — eval suites, judging output, regression gates —
  and the member's `desc` still described orchestrators and the wallet only. That
  string is what `list` prints and what the README table carries, so a whole
  capability existed and was advertised nowhere. Its `role` in the map was stale
  for the same reason.

  The validator had already caught the *declaration* half of this in v0.33.0 and
  stayed green on the prose half, because prose is not checkable. So the
  propagation matrix now names all three obligations for a member that gains a
  skill — `skillNames`, the member's `desc`, its README row — with the note that
  only the first has a gate behind it.

### Changed

- Six pins swept in one pass: `super-ux` 0.37.0, `task-pipeline` 1.48.0,
  `agent-sync` 1.8.3, `make-skill` 0.15.0, `sheleg-design` 1.17.0, `sheleg-dev`
  0.4.1. Measured all eight rather than chasing the one CI named.

### Measured

- **21 skills** now, up from 20. Bodies: `task-pipeline` came down 6279 → 5861
  without this repo touching it, which is the first movement on that number
  since it was recorded as a known gap. Still over the 5000 cap.
- ALWAYS-ON **7601 tok** — descriptions 4244, command descriptions 685, routing
  block 2672 — paid in every session of every project. It grew with the family,
  not with the block: the block itself is unchanged in shape since the English
  rewrite took it from 4384 to 2663.
- Conflicts: none. Routing: 8 routers, every required member present, 6 declared
  entries all resolving to commands that exist, the installed block carrying the
  map and the table in all four channels.

## v0.33.0 — 2026-08-12

### Added

- **`test/audit_bundle.py`** — the bundle audit as a gate instead of a script
  rebuilt by hand each time. It answers what nothing else does: the **always-on
  budget** (every skill description, every command description, plus the
  routing block — paid in every session of every project whether or not
  anything fires), bodies against the 5000-token cap, two skills competing for
  one trigger phrase, and the installed block against the registry.

  Outside `npm test`, beside `check_pins.py`, because that gate must work
  offline and dependency-free. **It refuses to run without a tokenizer** rather
  than falling back to a chars-per-token ratio: `claude plugin details` assumes
  ~2.8 chars/token against cl100k's 3.8–4.5, and a number from the wrong
  instrument is worse than none because it gets quoted.

  Three of its checks were wrong before they were right, and each correction
  stayed as a comment where it happened — a generated index *is* a contents
  list; a disambiguation clause has to name **the** neighbour, not merely
  exist; and `Not for` is not `NOT for`. Its first run reported nine findings
  of which eight were its own fault.

### Fixed

- **`test/validate.py` compares declared against shipped in both directions.**
  It failed on a declared skill the repo does not ship and said nothing about a
  shipped skill nobody declared — so `agent-stack` v0.6.0 could add
  `agent-evals` and have it reach no channel and no agent indefinitely, while
  every gate stayed green. `install` and `update` both resolve what to fetch
  from `skillNames`; anything outside that list does not exist to them. Planted
  against: undeclaring the skill turns the validator red.

  Found by the audit, not by the gate — which is the argument for the audit.

## v0.32.0 — 2026-08-11

**The routing block was the most expensive thing the pack shipped, and nothing
was measuring it.** Counted with `cl100k`, not estimated: 4384 tokens, in every
session of every project, whether or not a single router fired — more than all
twenty skill descriptions combined (3895), and 55% of the operator's entire
`CLAUDE.md`.

The cause was the language. Russian encodes at **1.9–2.3 chars/token against
English's 5.0**, so the same doctrine cost roughly 2.3× to carry.

### Changed

- **The eight router texts are rewritten in English**, and compressed while
  being rewritten: **3408 → 1885 tokens, −44%.** On the operator's machine the
  whole block went **4384 → 2663, −1721 tokens per session**, and the always-on
  budget from 8964 to 7243.

  Rewritten, not translated word for word: each keeps what
  `test/router_texts_test.js` demands — the rule, the boundary in **both**
  directions, the refusal phrase and one sentence placing it against its
  neighbours — and each keeps the argument that makes its boundary memorable.

  **The refusal phrases stay Russian** («без пайплайна», «без сценариев»,
  «без бренда»…). They are not prose for the agent; they are what the operator
  says out loud to opt out, and translating them would change what has to be
  typed.

- **The table and the map follow**, header and cells. The block heading stays
  Russian: migration matches it, and moving it would orphan every block already
  written.

### How this was kept honest

The fixtures assert the contract in **English markers now**, so they were
switched first and **watched failing 35 of 60 against the Russian texts** —
before a word was rewritten. A test edited alongside the thing it checks proves
only that both changed.

Two of them then failed on the new texts for a real reason: `NOT through` and
`internal docs` had landed across a line break. The fix was in the check, not
the prose — a contract assertion that reads raw hard-wrapped text makes the
*wrapping* load-bearing, so whitespace is collapsed before every phrase match.
That weakening was planted against: removing a boundary's negative half still
turns the suite red.

### For anyone whose block is already installed

Your wording still wins, so the English text does **not** overwrite a router
you wrote. `routers` reports the drift and `--adopt <name>` takes the new text
one router at a time — which is exactly how this release landed on the author's
own machine: six routers still carried a byte-identical copy of the old
packaged Russian, the drift report named them, and adoption dropped a further
1096 tokens.

## v0.31.0 — 2026-08-11

The block taught agents **when** to route and never **what** they had. Measured
before this release: it named 6 of 20 commands, 8 of 19 skills and 6 of 8
members, and `sheleg-dev` and `agent-stack` — six skills between them — did not
appear in it at all.

### Added

- **The map.** The block now opens with eight members, the single command that
  starts each, and one line saying what it closes, generated from `skills.json`
  and refreshed on every write. `entry` and `role` are **declared** in the
  registry rather than derived: super-ux's entry point is `/ux` and its member
  name is `super-ux`, so no rule over the name finds it — and a map that sends
  an agent to a command which does not exist would do it authoritatively. A
  fixture checks every declared entry against the commands the family ships.

  **A map and not a catalogue, deliberately.** The runtime already puts every
  skill's name and description in front of the agent. Copying them into the
  operator's global instructions would put one fact in two homes — the thing
  `docs/DOCMAP.md` exists to forbid — and the copy that goes stale would be the
  one costing context in every session of every project. What no runtime
  derives is the shape.

- **Two more channels, four in total.** `~/.gemini/GEMINI.md` is the same
  markdown model and cost one line. Cursor is not: `~/.cursor/rules/*.mdc` is
  one file per rule with YAML front-matter and `alwaysApply: true`, so it gets
  its own emitter — and, because that file is ours end to end rather than a
  fenced region inside someone else's, a file at that name **without** our
  sentinel is left alone. Owning a file means an overwrite leaves no surviving
  text to notice the loss by.

  Both are skipped where the agent's directory does not exist, so listing a
  target costs nothing on a machine that has not got it.

### Fixed

- **`install` and `update` now refresh the block.** Neither called it before,
  so a member could ship, `update` could run to completion, and the block would
  go on describing the family as it was. "The instruction agents read is
  current" was false by construction rather than by accident.

- **A target added in a later release never reached an existing machine.**
  `update` refuses to create a block, on the sound principle that a machine
  without one has not agreed to one — but that also meant Gemini would have
  been refreshed on nobody and reported as delivered. Where consent is already
  **on record**, `update` now writes the block into a target that has none:
  consent was given to the pack maintaining a routing block, not to one file.

- **A block written before the map existed had nowhere to put it.** The
  refresh finds sentinels to replace, and older blocks carry none — so the map
  is *inserted* after the block heading instead, which is where an agent reads
  it first. Verified against a hand-built pre-map block: map inserted, prose
  above and below preserved byte for byte, second run identical.

### Ratchets

- 12 suites, 247 fixtures (from 10 and 228), 8 pinned members. Counted by
  running `npm test`.

## v0.30.0 — 2026-08-10

### Fixed

- **`update` could not deliver a family member that had reached no channel, and
  said it had.** `skills update <id>` is a no-op for a skill installed nowhere
  — it prints `✓ All global skills are up to date` about a skill that does not
  exist. `update` issued only that verb, so a member added after your last
  `install` never arrived anywhere, while the run printed a confident line for
  it. Seven of nineteen skills were found absent from the hub on 2026-08-10
  after exactly such an update.

  `update` now **reconciles**: refresh what is there, then add what is not,
  using the same agent set `install` resolves. Proven by planting the state a
  never-installed member is in — `agent-orchestrator` removed from the hub and
  from all six symlink channels — confirming the old verb reported success and
  restored nothing, then watching the new one return it to all seven.

  The two commands built their skills-CLI argv in two independent places, which
  is how they came to disagree about a case neither of them mentioned. They now
  share `lib/plan.js`, and a fixture asserts their `add` commands are identical.

- **A plain Claude copy created under `--no-claude` was left in place.** The
  prune hung off *"is this run touching plugins"*, which is a proxy for the
  real question: a copy is a shadow when a plugin of the **same member** is
  installed. Teaching `update` to call `skills add` gave it the auto-detect
  side effect `install` always had, and the proxy let the copy survive — a
  `task-pipeline` copy beside the `task-pipeline` plugin, serving a frozen
  version forever. The prune now runs whenever the skills-CLI step ran, matches
  by **marketplace** rather than skill id (`sheleg-design` ships under
  `sheleg-design-skill`, so a skill-id lookup finds nothing and prunes
  nothing), and leaves alone a plain copy whose member has no plugin at all.

### Changed

- **`defaultAgents` gains `kiro-cli` and `goose`.** Both channels held 12 of
  the family's 19 skills: fed once by hand, never in the default set, so every
  later member missed them — and the channel read as served because most of it
  was there.
- **`update` accepts `--agent` and `--all`**, since it now resolves an agent
  set rather than only refreshing what it finds. The README sentence saying it
  takes no `--agent` was true before this release and is gone.

### Ratchets

- 10 suites, 228 fixtures (from 9 and 209), 8 pinned members. Counted by
  running `npm test`.

## v0.29.3 — 2026-08-10

### Changed

- **`seo-aeo-audit` pinned to 0.14.1.** Its acceptance walk found that 0.14.0 had
  fixed the unreachable script invocations in `SKILL.md` and guarded that one file,
  while the README carried eight more and the slash command a ninth — the release
  written to fix "a guard is written against the home that broke" broke it and
  shipped. All three homes resolve now, and the guard reads all three.

## v0.29.2 — 2026-08-10

### Changed

- **`seo-aeo-audit` pinned to 0.14.0.** A second audit of that skill, run through
  the lens the first one did not use — what happens when an *agent* uses it. All
  eleven documented script invocations were written relative to the caller's
  working directory, which is the user's project and not the skill directory, so
  every one of them failed in the only environment the skill is ever used in. That
  failure is quiet in the way that costs: the agent absorbs it, checks by hand, and
  the audit silently drops to the bottom rung of its own evidence ladder. The
  invocations now resolve through `$SKILL_DIR`, and a validator guard rejects a
  bare `scripts/*.py` path.

  Two output contracts changed with it, which is why the member went to `0.14.0`
  and not `0.13.1`: `url_inspection.py` and `psi_pull.py` exit **1** when a run
  produced nothing usable. Both already printed honest prose — a run of 403s says
  it supports no findings at any tier — but the exit status said success, and the
  documented invocation redirects stdout to a file. Four renderers also put raw
  Google error pages into markdown, so a live preflight lost two of its seven rows
  to a newline, and that instrument's coverage denominator shrank when a source
  failed rather than reporting the check as unattempted.

## v0.29.1 — 2026-08-10

### Changed

- **`make-skill` pinned to 0.11.1.** A behavioural pass over 0.11.0 measured
  coexistence instead of assuming it: the nearest neighbour is
  `claude-mem:version-bump` at 9.6%, not `task-pipeline` at 4.7% as that repo's
  own evaluation notes predicted. `version-bump` advertises the same
  manifest-bump-and-release job and is enabled alongside. make-skill's
  description now carries the "NOT for a version bump or release in a repo that
  ships anything but a skill or plugin" clause, its trigger set gains the
  ambiguous case on both sides of the split, and the 5% headroom rule now covers
  the description as well as the body.
- **`agent-sync` pinned to 1.7.1** — published to npm and released; the pin was the
  step still outstanding.

## v0.29.0 — 2026-08-10

Carries the v0.28.3 section below, which landed on `main` but was never tagged.

### Fixed

- **A router the operator never wrote was being recorded as theirs — all eight,
  on the first run of any machine.** `migrate()` returns
  `Object.assign({}, fallbacks, extracted)`: the bodies to write, with the
  packaged defaults merged in. `bin/sshlg-skills.js` read that whole map as
  "what the operator just wrote" and called `authoredSet` on every key. Since
  an authored entry wins over the packaged text on every later run, one
  `routers` run froze the block permanently — the pack could ship a reworded
  router forever and it would never arrive anywhere. Reproduced on a clean
  `HOME`: eight authored entries after a single `routers --update`, zero after
  the fix. `migrate()` now also returns `migrated`, the names it actually cut
  out of the file, and the command iterates that.

  The two are different questions and merging them is what cost the release:
  `routers` answers *what body goes in this section*, `migrated` answers *which
  of these did a person write*.

### Added

- **`routers` now says when your wording has diverged from the packaged one.**
  Your text still wins — that is the point of `authored`, and it is why the
  block can be trusted against a file with no version control behind it. What
  changes is that silence is no longer the decision: every run names the
  routers whose text has drifted.

  - `routers --diff <name>` — both sides, writes nothing, asks no consent.
  - `routers --update --adopt <name>` — take the packaged wording for that
    router only. What it replaces is parked under `adopted:<name>`,
    **write-once**, so a second adoption can never overwrite the only surviving
    copy of what you wrote. The key is deliberately not the router's own stash
    key: an on/off toggle must give back what the *switch* removed, not what
    adoption replaced.

  `lib/drift.js` is pure like `lib/routers.js` — both sides are handed in — and
  a fixture asserts it never reaches the filesystem. That fixture first failed
  against the doc comment explaining the rule; it now strips comments before
  scanning, because a guard that fires on its own prose is the substring-grep
  failure this repository has already recorded twice.

- **`docs/superpowers/backlog.md`** — what this repo owes, with priority
  computed (`blast × (1 + age) / effort`) rather than felt. Eight open rows.
- **`docs/superpowers/verification.md`** — one row per shipped REQ and what
  confirmed it, so *green* never reads as *verified*. Starts at this release;
  earlier work is not given retrospective statuses it never earned.
- **`CLAUDE.md`** for the umbrella itself, closing carry-over C-06 — every
  member had house rules and the parent did not.

### Changed

- **README and `SECURITY.md` count eight members, not six.** Three places in
  each still described the family as it was before the 2026-08-06 port.
- **`SECURITY.md` no longer claims "every pin is a release tag".** It is not
  true: `sheleg-dev` and `agent-stack` have no tags at all
  (`git ls-remote --tags` returns nothing for either), so each is pinned to a
  reviewed commit on `main`. The pin is still exact; there is simply no tag to
  compare it against, and the trust-boundary section now says so.
- **`package.json`'s description** named six of the eight members. That string
  is what npm renders.

- **`agent-sync` pinned to 1.7.0**, and the last red pin in the family closes
  with it. It had been stuck at 1.4.3 since 2026-08-03 while three tags claimed
  otherwise: `release.yml` extracted its notes with `awk '$0 ~ "^## " v'` while
  the CHANGELOG writes `## v1.5.2`, and the terminator `/^## [0-9]/` missed the
  same prefix, so v1.5.0, v1.5.1 and v1.5.2 each tagged and died at
  `no CHANGELOG section` (run `31287012133`) with npm never receiving one.

  That repository was held by another agent for the whole of this run, so this
  one diagnosed and recorded rather than fixed. They landed both halves while
  it was in flight — the notes extraction (run `31374955487`, green) and the
  validator failure underneath it (run `31374949511`, green) — and npm now
  serves 1.7.0, so the pin moved here the moment there was a release to point
  at. Board rows B-01 and B-02 close with the run ids that fixed them.

### Ratchets

- 9 suites, 209 fixtures (from 8 and 182), 8 pinned members. Counted by running
  `npm test`, not carried across from the previous edit.

## v0.28.3 — 2026-08-10

### Changed

- **`task-pipeline` pinned to 1.38.0** and **`sheleg-design` to 1.10.0.** Both had
  shipped their releases and neither pin had moved, so `list` advertised 1.18.0 and
  1.7.0 and `update` installed them — twenty and three releases behind their own
  tags, with nothing in either repo revealing the gap.

### Known gap

- **`agent-sync` stays pinned at 1.4.3 on purpose.** Its 1.5.0, 1.5.1 and 1.5.2
  tags each pushed and then failed before publishing: the release workflow looked
  for `## 1.5.2` in the CHANGELOG while the file writes `## v1.5.2`, so every tag
  looked delivered and npm never received one. Pinning to a version the registry
  does not serve would move the lie rather than fix it. The pin moves when
  agent-sync publishes, and `test/check_pins.py` keeps this build red until it
  does — which is the check working, not an obstacle to route around.

## v0.28.2 — 2026-08-10

### Changed

- **`seo-aeo-audit` pinned to 0.13.0.** A fresh-eyes audit of that skill — every
  command, every bundled script, all twenty-two references — found 43 defects, nine
  of which made it emit or suppress findings in ordinary use. The four-command gate
  was green against all of them.

  The ones that change what a user of the skill gets: `max-image-preview:none` was
  reported as a `noindex` blocker, which is a stop condition, so an audit ended there
  on a fabrication; jQuery's `$` or a correct `Offer.priceCurrency` produced a
  finding claiming the page hides its price from answer engines; a response truncated
  by `--max-bytes` was analyzed as if it were the page (10,001 words at the default
  cap, 475 at 3000, no warning either time); a Search Console run of 403s ended by
  declaring its own output `CONFIRMED`; and `gsc_pull.py` computed cannibalization,
  the CTR curve and the branded split and printed none of them in its default format.

  Thirteen reconciliation guards were added, each watched failing on the real
  repository before the fact was corrected. The pattern they close: a guard written
  against the one home a fact had drifted in, while the fact lived in four — the myth
  count was green with three of its four homes wrong.

  Two output contracts change, which is why this is a minor and not a patch: the
  `thin` finding code is now `low-extractable-text`, and `onpage-checks.md`'s
  sections are `O1`–`O5` where they were `D1`–`E2`.

## v0.28.1 — 2026-08-10

### Changed

- **`make-skill` pinned to 0.11.0.** A file-by-file audit of that repo, run with
  its own evidence rules, found two defects that manufacture wrong answers: a
  path variable used as prose (the skill body is substituted at load time, so
  agents read a filesystem path where a host capability was named), and an audit
  procedure whose very first command was built from that same variable — which is
  empty in the Bash tool, so the one step the canon forbids reasoning through was
  the one step that could not run. Both are fixed at the root: the auditor now
  ships as `bin/make-skill-audit`, which Claude Code puts on the Bash PATH.

  The release also adds NOT-RUN as a third audit verdict, and makes claims about
  a repo machine-checkable — counted claims against their artifacts, the skill
  card's version against the manifest, every shipped reference against the
  README.

  This pin is the step that release owed the family: until it moves, `list`
  advertises the previous version and `update` installs it.

## v0.28.0 — 2026-08-10

### Changed

- **`super-ux` pinned to 0.32.0.** A structural audit of 0.31.0 closed
  twenty-two findings: the system map no longer links contracts (one pointer
  had been shipping all nine brand contracts into every UX skill), `vision`
  reaches the map, both linters, the doctor, a template, a Cursor rule and
  `/ux`, and three new gates check composition rather than shape — a count in
  prose against the artifact it counts, a skill against the five places it
  must appear, a script against the command that installs it. The description
  and the README row also said "31-check copy linter" against a linter
  emitting 33.

## v0.27.1 — 2026-08-06

### Fixed

- **The two new submodules were added over SSH, and that breaks every clone
  without a key — CI included.** `gh repo create --source .` sets an SSH remote,
  `git submodule add` inherits it, and the six older members are HTTPS. The
  release smoke test runs `npx github:ssheleg/sshlg-skills#<tag>`, which
  initialises submodules and exited **128**. Both urls rewritten to HTTPS.

  The failure mode is the reason this is worth a guard rather than a fix: an SSH
  url works forever on the machine that added it. Nothing local can see it.

### Added

- **Validator guard: every submodule url must be HTTPS.** Planted against — an
  SSH url in `.gitmodules` now fails the validator — with a matching negative
  self-test in CI. This is the default mistake, not an exotic one.

## v0.27.0 — 2026-08-06

### Changed

- **Three members re-pinned to the releases this port produced:**
  `super-ux` **0.31.0** (a seventh skill, `vision` — the layer above
  `ux-foundation`), `task-pipeline` **1.18.0** (stages 7–8 gain the verbs behind
  their gates), `seo-aeo-audit` **0.12.0** (Google Discover as its own track,
  plus the sitemap protocol).
- `super-ux`'s `skillNames` gains `vision`, so the launcher installs it.

### Notes

- `task-pipeline` shipped as **1.18.0, not 1.17.0**. While the change was in
  review, another session released 1.17.0 on `main` and the numbers collided.
  Both touched stage 8, and both were right: reading the CI verdict for the
  deploy's own commit, and running all three verifications rather than one. The
  resolution keeps **both** — a merge conflict between two correct changes is
  not a choice between them.
- The family is now **8 members, 19 skills**.

## v0.26.0 — 2026-08-06

### Added

- **Two new members: `sheleg-dev` and `agent-stack`.** The family goes from six
  to eight. Both were ported out of a Cursor-only skills directory where they had
  no version, no validator and no route to any agent but one.

  - **[`sheleg-dev`](https://github.com/ssheleg/sheleg-dev) 0.1.0** — five skills:
    `crypto-payments`, `ad-tracking`, `google-signin`, `google-auth`,
    `frontend-performance`. The layer a product reaches once it has users.
  - **[`agent-stack`](https://github.com/ssheleg/agent-stack) 0.1.0** —
    `agent-orchestrator`, plus the wallet side of reselling LLM access.

- `make-skill` re-pinned to **0.10.0** — `references/mcp-ship.md`, the half of
  MCP work that starts after the server compiles.

### Changed

- **Ratchet: 6 → 8 pinned members** (`docs/DOCMAP.md`). Suites and fixtures are
  unchanged at 8 and 182, and all three numbers were **counted by running
  `npm test`**, not carried across from the previous entry.

### Decided

- **No new routers.** The global block stays at eight axes. A router obliges —
  "this work goes through it". The new skills are reference material found by
  their own descriptions, and seven more rows would have grown the block in every
  project on the machine to buy nothing a description does not already buy. This
  closes the decision deferred at stage 0 (C-11).

### Notes

- Both new members ship a validator whose every guard was **planted against and
  watched failing** before being trusted — seven defects each. One of them was
  decoration on the first attempt: the guard checking that CI still calls the
  validator matched a substring the negative self-tests themselves satisfy. That
  is the same class the 2026-08-05 retro entry records, caught the same way.

## v0.25.0 — 2026-08-06

### Added
- `task-pipeline` **1.16.1** — **`evidence-docs`**, a second skill in the same plugin and
  the front door to the ten canons: the canons as a one-line index, a pointer to their one
  home, and a table of where to go next. It fills the router row that named
  `evidence-docs` while nothing resolved it. Shipped inside the existing plugin rather
  than as a new member, so there is one set of files and no copy to drift — the launcher
  now installs two skills from this entry. Guards 108 → 113, including one that rejects
  frontmatter a regex calls valid and a YAML parser silently drops.

## v0.24.0 — 2026-08-06

### Added
- `task-pipeline` **1.15.0** — two halves under one tag. The code graph's ledger row now
  states a **measured lag** ("N commits behind HEAD") instead of a build date, so stage 0
  can tell a fresh graph from one that merely looks recent. And `references/documentation.md`
  gains **the ten canons** — what makes a document evidence rather than an assertion: a
  claim carries its address, numbers are computed rather than restated, one home per fact,
  a reference resolves from where the document is *read*, green nobody watched turn red is
  not evidence, a check proves its scope and nothing beyond it, silence is not a pass, an
  estimate is never announced as a measurement, what was not checked is printed beside what
  was, and the document ships in the change that made it true. Each canon names where it is
  enforced instead of restating the mechanism. Guards 95 → 108.

## v0.23.1 — 2026-08-06

### Fixed

- **"Hand-written rules win" was true exactly once.** Migration moves a
  hand-written rule into the block and removes the heading it came from — so
  from the second run onward there is nothing left in the file to recognise
  the section as the operator's, and the packaged default regenerated over it.
  Observed on a real machine: run two replaced both migrated sections with
  boilerplate, silently, in a file with no version control behind it.

  The same flow existed in v0.22.x and nobody reached it, because run two
  corrupted the block first (fixed in v0.23.0). Fixing the louder failure is
  what exposed the quieter one.

  A migrated section is now recorded as **authored** the one moment it is
  still identifiable — as its heading leaves the file — and an authored
  section is never rewritten: `upsert` keeps the same segment and the same
  bytes. That also protects an edit made inside the block by hand afterwards,
  which nothing protected before.

  Precedence for a section's body is now explicit: **what the operator wrote >
  what a setting took out > the packaged default.**

- Three fixtures for it, planted and watched: the second run, a hand edit
  made inside the block afterwards, and a router the operator never wrote
  still receiving the packaged text. 182 across eight suites, counted.

## v0.23.0 — 2026-08-06

### Fixed

- **The second `routers` run destroyed the block the first one wrote.** The
  block's own heading is `## Роутинг работы — семья ssheleg`; migration's
  pattern for the hand-written rule is `## Роутинг работы`. On the second run
  it took the block's heading for a hand-written rule and cut from there to the
  next H1 or end of file — carrying the closing sentinel, and every rule the
  operator kept below it, out of `~/.claude/CLAUDE.md`. The command then
  reported the block malformed and refused to touch it again. Shipped in
  v0.22.0 and reproduced against it.

  It hid because idempotence was proven on `upsert`, which is pure, while the
  damage happened one layer up in the command that runs migration first. On
  this machine it cost nothing only because the block had never been written.
  Migration now never reads inside the managed block, and **skips past it
  rather than stopping at it**, so a hand-written rule *below* the block is
  still found.

- **A section ended at the next `## `, and an `# ` heading did not stop it.**
  In the operator's real file the section to be cut is followed by exactly
  that, so the cut ran to end of file. A `### ` subheading still does not end
  its parent.

- **`npm test` did not exist.** Eight suites and two validators ran only in
  CI; locally the standard command failed with `Missing script: "test"`.

### Added

- **Eight routers, declared once each.** A router used to be written twice —
  its text in `router-texts.js`, its table row in `routers.js` — with nothing
  comparing the halves. One registry entry now carries what a router is: the
  members it needs, its two table cells, its text. Key order is table order.
  - New: `sheleg-design` (how it looks and moves), `make-skill` (how the skill
    itself is built), `agent-sync` (who is holding this file).
  - New and backed by **no skill at all**: `seo-llmo` and `evidence-docs` are
    rules rather than tools, so they hold whether or not anything is
    installed. That is why a router stopped being a property of a member.
  - `task-pipeline`'s text now claims **planning** as its own stages 2–4,
    which retires the competing planning rule beside it: a superseded heading
    is removed only when the router replacing it is actually written, and its
    body is kept rather than dropped.
- **`sshlg-skills config`** — every router on or off by name. Switching one
  off removes its section and its table row; switching it back on restores the
  **exact bytes**, including wording of the operator's that migration had
  moved in. `~/.claude/CLAUDE.md` has no version control behind it, so a
  toggle that regenerated the packaged text would erase a person's words
  silently.
  - Settings store **deviations only**, so a router added in a later release
    arrives switched on rather than silently off.
- Sections are kept in registry order, so the block's reading order cannot
  drift from the table it renders.

### Changed

- `npm test` is the one entry point, and it **discovers** `test/*_test.js`
  instead of listing them. An empty run fails rather than reporting green, and
  `validate.py` fails if CI stops calling `npm test` — a guard that shipped
  wrong the first time (it matched the substring anywhere in the workflow,
  which the negative self-tests satisfy) and was tightened after being planted
  and watched.
- `node --check` on the launcher is replaced by running the launcher, per the
  retrospective's first standing instruction.
- **179 fixtures across eight suites, up from 75 across five** — both numbers
  counted by running the suites, not carried over. The previous release notes
  claimed 71 and its acceptance record claimed 74; the count at that commit is
  75. Three numbers, one measurement, and the two that were restated are the
  two that were wrong. That is the `evidence-docs` router's entire argument,
  arriving from this repository's own paperwork.

## v0.22.2 — 2026-08-05

### Fixed
- **`--dry-run` previewed the refusal instead of the block.** Down a pipe it
  reported `would-opt-out`, which answers "what happens if I decline" — not
  the question a preview is asked. It now shows the block that would be
  written and states plainly that nothing was changed and no consent was
  requested or recorded.

 — 2026-08-05

### Fixed
- **`lib/` was missing from the published package**, so `sshlg-skills routers`
  died with `MODULE_NOT_FOUND` for anyone installing through npx. The code was
  correct and complete in the repository and absent from the tarball —
  `files[]` listed `bin` and not `lib`.
- `test/validate.py` now derives the requirement from the source: every
  `require('../…')` in `bin/` must have its top-level directory in `files[]`.
  A hand-kept list is what was already wrong, so the check reads the code
  instead of trusting one.

 — 2026-08-05

### Added
- **`sshlg-skills routers`** — writes a managed routing block into the global
  agent instructions (`~/.claude/CLAUDE.md`, `~/.codex/AGENTS.md`), so the
  family's skills engage by default in every project instead of only when
  someone remembers to ask.
  - **Consent is asked once and silence is never the answer.** Installing a
    skill is not permission to change persistent instructions; a
    non-interactive stdin answers no and says so. Declining writes an
    `SSHLG:ROUTERS:OPTOUT` marker, which the block's own header names as the
    way out and which survives reinstalls and restored dotfiles.
  - **Sections are per-member**, so the bundle and a single member's installer
    can both write without one reformatting the other's work.
    `--member super-ux` writes two routers and a two-row table.
  - **Hand-written rules win.** Migration moves the operator's own wording in
    verbatim; the packaged texts are used only for a router they never wrote.
  - Everything outside the sentinels is preserved byte for byte, `--dry-run`
    shows a diff and writes nothing, and a malformed block is reported and
    never repaired — repairing is a guess about text we did not write.
- Five Node test suites (71 fixtures), gated in CI.

### Changed
- super-ux pinned to 0.30.2.

 — 2026-08-05

### Changed
- **super-ux pinned to 0.30.1** — it patches a template that told projects to
  write `PER-NN` where the UX contract numbers personas `P-NN`, which earned a
  false blocking lint error. Caught by `check_pins.py` within a minute of the
  tag; third catch since it was built.

## v0.21.2 — 2026-08-05

### Fixed
- `task-pipeline` **1.14.1** — 1.14.0's fourteen new guards were first written below the
  validator's verdict block, where a check runs after the verdict on a clean repo and
  not at all on a corrupted one. A guard now rejects any check placed there. v0.21.1
  shipped while the member was already one patch ahead.

 — 2026-08-05

### Changed
- **`check_pins.py` also compares against each member's own git tag.** The npm
  half, shipped hours earlier in v0.20.0, is silent for four of six members —
  they are not published there at all, and that silence is not safety. v0.21.0
  had just fixed exactly the drift it could not see: `task-pipeline` pinned at
  1.11.0 while 1.12.0 and 1.13.0 were tagged, invisible for two days. A tag
  exists for every member, so the tag comparison is the half that covers all
  of them.
- **make-skill pinned to 0.9.1** — it corrected a release checklist that told
  agents to publish npm by hand, contradicting its own instruction to arm CI
  publishing.

 — 2026-08-05

### Added
- `task-pipeline` **1.14.0** — **false success**, named as a class: a mechanism that
  reports a win it never checked. Every instance this project had recorded — the hook
  that fails open, the cancel that accepted an unscheduled id, the counter asserting
  the new number instead of the absence of the old — had been fixed as its own bug,
  because the class had no name to be swept by. Its second half is **effect
  verification**: a diff shows what a task wrote and never what it did, so every step
  with an effect outside its own diff now carries the command that *confirmed* the
  state rather than the one that caused it. Guards 80 → 94.

### Fixed
- **The pin sat at 1.11.0 while 1.12.0 and 1.13.0 shipped.** Two releases — the
  artifact-hygiene gate and the read-back rules — were tagged, published to npm and
  invisible here: `list` reported 1.11.0 and `update` installed it. This is the exact
  failure the release doctrine warns about, and it went unnoticed because nothing
  compares the catalogue against the member's own latest tag. Pin moved straight to
  1.14.0; the two skipped releases are in the member's changelog.

## v0.20.1 — 2026-08-05

### Changed
- **make-skill pinned to 0.9.1** — it corrected a release checklist that told
  agents to publish npm by hand, contradicting its own instruction to arm CI
  publishing.

 — 2026-08-05

### Added
- **`test/check_pins.py`** — compares every pin against the npm registry, and
  runs in CI. `validate.py` proves the pin, the submodule and the README agree
  with each other; all three can agree and all three be wrong, because nothing
  local knows what was actually published. That is how the super-ux pin sat at
  0.26.5 for four releases while npm carried 0.29.0.
  - It verifies **ownership** before reporting drift: a name that exists is not
    a name that belongs to us — `task-pipeline` on npm is someone else's 0.1.0,
    and calling that drift would be worse than not checking.
  - Kept out of `validate.py` deliberately: that one must run offline.

### Fixed
- **sheleg-design pinned to 1.7.0** (was 1.3.4) — found by the new check on its
  first run, along with the submodule and README table that had drifted with it.

 — 2026-08-05

### Fixed
- **v0.19.0 shipped with the submodule and the README still on 0.26.5.** The
  pin in `skills.json` moved to 0.30.0 while `skills/super-ux` still pointed at
  the old commit and the README table still printed the old number — the
  validator said so and the release went out anyway. v0.19.0 is left in place
  and superseded, not deleted.

## v0.19.0 — 2026-08-05

### Changed
- **super-ux pinned to 0.30.0** (was 0.26.5). The pin had gone four releases
  stale, so `list` and `update` were reporting and installing 0.26.5 while npm
  carried 0.29.0 — the exact failure the catalogue exists to prevent.
- **Two new skills in the super-ux entry:** `brand-voice` and `copywriting`,
  the verbal identity layer added in 0.30.0.

## v0.18.5 — 2026-08-05

### Changed
- **seo-aeo-audit pinned to 0.11.2** (was 0.11.1). A self-audit of the previous
  two releases: a 2017 engine statement had been dated 2026, a second table was
  split by a blank line (now a validator check), and four smaller defects in
  precision and provenance.

## v0.18.4 — 2026-08-05

### Changed
- **seo-aeo-audit pinned to 0.11.1** (was 0.11.0). Patch: two myth-guard rows
  rendered outside their table, and the validator gained the count check that
  found them.

## v0.18.3 — 2026-08-05

### Changed
- **seo-aeo-audit pinned to 0.11.0** (was 0.10.0). A two-week window of
  practitioner sources screened on two gates — does it contradict what the skill
  already holds, and does the number survive its primary source. Adds rendering
  as a budget separate from crawl budget (with a diagnostic that can actually be
  run), Googlebot's one-shot viewport stretch, the reliability problem in entity
  extraction tooling, a service-area local block, and five detection patterns
  including the paid-mention market now selling itself as AEO. Fixes three
  defects the screening exposed: the evidence-tier vocabulary had two homes that
  disagreed, an on-page check reported a non-finding, and a documented diagnostic
  named a Search Console field that does not exist.

## v0.18.2 — 2026-08-04

### Changed
- **seo-aeo-audit pinned to 0.10.0** (was 0.9.3). That release adds an eighth
  non-negotiable — instruments must declare their own blind spots — four new
  collectors (URL Inspection, sitemap inventory, PageSpeed field/lab, access
  preflight), and the C-SEO Bench result that bounds the GEO study the skill
  had been quoting unqualified. It also fixes a false finding: JS-injected
  JSON-LD was reported as absent schema.


## v0.18.1 — 2026-08-04

### Added
- `task-pipeline` **1.11.0** — run continuity: the pacing rules the operator had been
  repeating by hand. The loop is configuration now (`run.loop`, absent ⇒ off) and is
  surfaced at launch instead of assumed. The context rule states its evidence
  condition, so "the context is nearly exhausted" may no longer be announced without a
  signal that says so — an estimate presented as a measurement teaches everyone to
  ignore the one time it is true. A fire landing on a parked `manual` gate quiesces its
  own loop and prints the re-arm line instead of idling, and the teardown is verified
  by listing the schedule, never by trusting the cancel's reply.

### Fixed
- `task-pipeline` **1.11.0** — three shipped templates carried relative links that
  broke the moment the template was seeded where the doctrine says to seed it; present
  since v1.1.0, unnoticed because no run had seeded them verbatim. Guards 63 → 68, each
  with a negative self-test that plants the defect and requires rejection.
- The pin moved in `skills.json` alone. The launcher's own validator refused the
  release for the two surfaces that were left behind — the submodule still checked out
  at v1.10.3 and the README table still printing 1.10.3 — so **v0.18.0 was tagged and
  never published**; 0.18.1 is that release, complete. The gate did exactly its job:
  a catalogue that says one version while shipping another is the failure it exists
  to prevent.

## v0.17.3 — 2026-08-03

### Fixed
- `task-pipeline` **1.10.3** — the cause behind five audit passes rather than a sixth
  symptom. Nine of ~30 findings were one missing propagation row: *adding a document*,
  the change type a project makes most often and the row nobody writes. It is now step
  0 of the matrix procedure, guarded in the seeded template, a pass of the entry audit
  and a named release step.

## v0.17.2 — 2026-08-03

### Fixed
- `task-pipeline` **1.10.2** — `CONTRIBUTING.md` claims its invariants are what the
  validator enforces and was eight guards behind. The list is self-verifying now:
  every invariant citing a guard cites a literal the validator actually prints.

## v0.17.1 — 2026-08-03

### Fixed
- `task-pipeline` **1.10.1** — four surfaces that never heard about the last two
  releases, the Cursor rule among them: it is the one copied into foreign projects and
  it knew nothing about the routing boundary, the opt-out phrase or the entry audit.
  Plus the portability manifest, which covered 14 of 26 references while claiming
  every workflow decision. Two new guards check the direction that finds absences.

## v0.17.0 — 2026-08-03

### Changed
- `task-pipeline` **1.10.0** — the entry audit (`/task-pipeline setup`) that runs over
  the docs a project already has, *before* the feature; the portability boundary that
  keeps workflow decisions inside the bundle and project answers inside the project,
  with a guarded manifest; and a routing rule that finally ships as a file instead of
  being hand-installed. Plus self-currency at preflight, the cost-of-being-wrong
  escalation boundary, and user paths as a stage-2 design output.

## v0.16.2 — 2026-08-03

### Changed
- `make-skill` pinned to **0.9.0** — it now ships the Claude Code capability set it
  documents (a `PostToolUse` hook that audits a `SKILL.md` the moment it is written
  and is silent otherwise, a `skill-auditor` subagent, a `/skill-audit` command, and
  a stdlib `audit_skill.py` that audits any skill directory), and turns the missing
  half into a rule: **every host capability is an accelerator with a written
  fallback** — for hosts that are not Claude Code, for a recommended plugin that is
  absent, and for a missing tool or MCP server. Skeletons moved inside the skill
  directory, where they finally reach every channel; `SKILL-CARD.md` discloses the
  hook to a reviewer.

## v0.16.1 — 2026-08-03

### Changed
- `task-pipeline` **1.9.1** — `artifacts.md` now maps the stage/artifact relation in
  both directions: what each stage **reads and from where**, and which host-owned
  rule files bind a run, with where each is read and enforced.

## v0.16.0 — 2026-08-03

### Changed
- `task-pipeline` **1.9.0** — the adoption track: greenfield seeding and a brownfield
  walkthrough whose third step baselines the ratchets at today, so a gate is green on
  the history it inherited. Default-on routing inside a stated boundary — work that
  changes the repository — with an explicit exclusion clause and an opt-out phrase
  that an eval exercises.
- `agent-sync` **1.4.3** — its binding to the pipeline: a config example that
  actually validates against the schema it cites, gate texts that extend the stage's
  own criteria instead of replacing them, the right stage-9 doctrine, and
  `docs/DOCMAP.md` + `docs/superpowers/retro.md` added to `guardedFiles`.

## v0.15.9 — 2026-08-03

### Fixed
- `task-pipeline` pinned to **1.8.1** — a code-and-contradiction audit: fifteen false
  cross-references (eleven pointing at a section about something else), both
  installers creating the plain `~/.claude/skills/` copy this launcher prunes, and an
  npm package that excluded the files its own README links to.

## v0.15.8 — 2026-08-03

### Fixed
- `make-skill` pinned to **0.8.1** — a file-by-file re-read of 0.8.0 found fourteen
  defects, two of them misleading: the SKILL.md token estimate was asserted rather
  than measured (real range 3.78–4.47 chars/token, so the budget check was
  recalibrated and the audit checklist moved into its own reference), and
  `SECURITY.md` described an installer path that has not existed since 0.6.x. Also
  a trigger-eval split that left every positive in the train half, `displayName`
  required by the canon and missing from both manifest skeletons, and three more
  negative self-tests.

## v0.15.7 — 2026-08-03

### Fixed
- `make-skill` pinned to **0.8.0** — audited against the same four Anthropic Agent
  Skills pages, which its canon had never been written against. Three new
  references: `surfaces.md` (the Claude API container has no network and no runtime
  package install, so a script that `pip install`s works in Claude Code and fails
  after upload), `enterprise.md` (the risk table and review checklist for
  installing a skill you did not write), `authoring.md` (degrees of freedom, script
  rules, evaluation-driven development). Two rules the open standard is silent
  about and the Skills API enforces on upload — no `anthropic`/`claude` in `name`,
  no XML tags in `name`/`description` — are now validator-checked, along with
  third-person descriptions, the 5000-token body budget the skill had quietly been
  exceeding, and a `## Contents` list on every reference over 100 lines. Ships its
  own evaluation suite in `test/evals/`.

## v0.15.6 — 2026-08-03

### Fixed
- `task-pipeline` pinned to **1.8.0** — audited against Anthropic's four Agent Skills
  pages and brought to them: a `## Contents` list on every reference over 100 lines
  (compared against the headings, not merely present), a behavioural evaluation suite
  covering trigger accuracy, coexistence and instruction following, a copyable run
  checklist, a stated degree of freedom per stage, and a `SKILL-CARD.md` with an
  honest pass over the enterprise risk table.

## v0.15.5 — 2026-08-03

### Fixed
- `task-pipeline` pinned to **1.7.2** — nine findings from a post-release audit of
  1.7.1: the seeded documentation gate read only one of the two register shapes it
  promises (an ADR project got eight green `dormant` lines over a populated
  register), the Doc Loop was declared cross-cutting and named in no stage doctrine
  at all, and the hook contract had been written from memory. Each was proven before
  the fix and again after; 46 of 46 guards provably reject their planted defect.

## v0.15.4 — 2026-08-03

### Fixed
- `task-pipeline` pinned at **1.4.4** while the registry served **1.7.1** — three
  releases (1.6.0, 1.6.1, 1.7.0) were invisible from here. `list` kept reporting
  the old number and `update` kept installing it, so anyone comparing their install
  against the catalogue was told the wrong thing with nothing to reveal it. This is
  the exact failure `task-pipeline`'s own CONTRIBUTING warns about — *a release is
  not finished at `npm publish`* — and it had been true for three of them.
- Pin moved to **1.7.1**: documentation as a governed deliverable with a portable
  gate, the gate and hook doctrines, and a retrospective whose every lesson carries
  a resolvable commit.

## v0.15.3 — 2026-07-31

### Fixed
- `make-skill` 0.7.1 — six corrections from re-reading the Claude Code plugin
  reference, two of them places where the docs and the binary disagree:
  `claude plugin validate` does not check front matter despite the docs saying
  it does, and `claude plugin update <bare-name>` reports "not found" and exits
  0 instead of working as documented. Also: the marketplace-root exception to
  the `skills` field, `allowed-tools` being looser in Claude Code than in the
  open standard, and the LSP/monitor field sets the reference promised but never
  carried.

## v0.15.2 — 2026-07-30

### Changed
- `make-skill` 0.7.0 — the Claude Code plugin reference is now a bundled
  reference file (`references/claude-code-plugin.md`: both manifest schemas,
  plugin sources, component locations, host-only front matter, path variables,
  cache and symlink rules, the whole `claude plugin` CLI), `$schema` sits in
  both manifests, and the validator enforces recognized-fields-only,
  `./`-relative component paths and a clean `.claude-plugin/` with negative
  tests for each. Its own duplicate component is gone: `commands/make-skill.md`
  registered `/make-skill` a second time behind the skill, so it was deleted and
  the rule ("never name a command after a skill") is now validator-enforced.

## v0.15.1 — 2026-07-30

Second pass against the Claude Code docs, checking the two layouts `--strict`
does not look at.

### Added
- **`displayName` in both manifests of all six plugins.** `name` is kebab-case
  because it namespaces components; the `/plugin` picker falls back to it, so the
  listing read `sheleg-design` where it now reads "SHELEG Design".
- `agent-sync` 1.4.2 — its README hook section now opens by naming itself the
  only part of the plugin that executes code on the reader's machine (four bash
  scripts, 15-20s timeouts, named events), pointing at `SECURITY.md` for every
  path the install touches. The facts were already there; the framing a reviewer
  looks for first was not.
- `make-skill` 0.6.6 — **`claude plugin details` joins the canon**: it reports
  what Claude Code believes a plugin contains and the always-on token cost per
  component, which is where duplicate components and oversized descriptions
  become visible.

### Verified, not assumed
- **`super-ux`'s shared `skills/references/` directory is not mistaken for a
  skill** on either channel: Claude Code's own inventory lists 12 components and
  none of them is `references`, and `npx skills add ssheleg/super-ux --list`
  reports exactly 4 skills. It has no `SKILL.md`, which is what both discoverers
  key on.

### Known, not yet changed
- **Every plugin lists one component twice.** `claude plugin details` shows
  `task-pipeline, task-pipeline` and, for `super-ux`, three duplicated names —
  because a `commands/<x>.md` and a `skills/<x>/SKILL.md` both claim `/<x>` now
  that custom commands are merged into skills. Both are loaded and both pay
  always-on tokens; only one answers the name. Removing the wrapper commands is
  the fix, but it also changes what the npx installers copy into
  `~/.claude/commands/`, so it is a deliberate change rather than a cleanup.

### Changed
- Pins: `super-ux` 0.26.5, `task-pipeline` 1.4.4, `make-skill` 0.6.6,
  `sheleg-design` 1.3.4, `seo-aeo-audit` 0.9.3, `agent-sync` 1.4.2.

## v0.15.0 — 2026-07-30

Audited all six plugins against the [Claude Code plugin
reference](https://code.claude.com/docs/en/plugins-reference) using
`claude plugin validate --strict`, the upstream schema checker, rather than by
reading the spec. Two defects, both invisible to every house validator in the
family, and one of them live in a published plugin.

### Fixed
- **`/ux-audit` was loading with no metadata at all** (`super-ux` 0.26.4). Its
  `argument-hint` was an unquoted `[all | feature:<name> | ...] [quick|deep]` —
  in YAML a bare `[...]` is a flow sequence, and this one failed to parse
  outright. A command whose front matter fails to parse loads with **every field
  silently dropped, description included**, and nothing at runtime says so. Nine
  command files across the family were unquoted; six were parsing as *lists*
  instead of strings, one (`seo-aeo-audit`) split on an internal comma.
- **`homepage` and `repository` sat at the top level of all six
  `marketplace.json` files, where Claude Code does not recognize them.** They are
  plugin-entry fields; moved there, so the values reach the plugin listing
  instead of being discarded at load time. Unrecognized fields are warnings the
  runtime tolerates — which is precisely why they survived everything except
  `--strict`.

### Added
- **The upstream validator now runs in every member's CI**, against both the
  plugin and the marketplace manifest. It needs no auth and no API key, so a
  runner installs `@anthropic-ai/claude-code` and runs it next to the repo's own
  validator. House rules and upstream schema are different checks; only one of
  them was being made.
- `make-skill` 0.6.5 carries both failures as canon, so the next skill is not
  born with either.

### Changed
- Pins: `super-ux` 0.26.4, `task-pipeline` 1.4.3, `make-skill` 0.6.5,
  `sheleg-design` 1.3.3, `seo-aeo-audit` 0.9.2, `agent-sync` 1.4.1.

## v0.14.1 — 2026-07-30

### Added
- **Releases publish themselves.** Every repo in the family — the six members
  and this hub — now carries a `release.yml` whose second job runs `npm publish
  --provenance` on a `v*` tag. `seo-aeo-audit` and `agent-sync` had no release
  workflow at all and now have the full one. Armed per repository by
  **`PUBLISH_NPMJS`**, alongside the existing `RELEASE_ENABLED`, so a fork of
  any of these inherits an inert workflow.

  Auth is written for both routes: `NODE_AUTH_TOKEN` from an `NPM_TOKEN` secret
  (a *granular automation* token — a classic one is still refused by 2FA), and
  `id-token: write` granted unconditionally so npm **trusted publishing** works
  once a package names this workflow as its trusted publisher. Adopting OIDC
  later is deleting a secret, not editing CI. That permission also signs
  provenance.

  Three properties, each of which is a red build if missing:
  - a version already on the registry is **skipped** — publishing over one is a
    hard 403, which would turn every re-run red;
  - a `workflow_dispatch` **`tag` input**, because a dispatch runs the workflow
    file *as of the ref it is dispatched on*: a tag pushed before the publish job
    existed can never grow one, and this is what lets the current workflow
    release an old tag;
  - `npm view` is **polled** after publishing — the read replica lags the write
    master, so published is a claim until the registry serves it.
- The GitHub-release step is now **idempotent** (create, or refresh the notes),
  so the whole workflow can be re-run instead of aborting on a release that
  already exists.

### Changed
- Pin **`make-skill` 0.6.4** — arming CI publishing is now step 9 of its
  first-publish checklist, and *the next tag publishes without a human* is a
  definition-of-done fact. Its distribution reference carries both auth routes.
- Pin **`agent-sync` 1.4.0** — branch discipline and a merge log.

## v0.14.0 — 2026-07-30

A sweep across all seven repositories over three things a user relies on and
nobody had checked end to end: that the installers work, that the licence is
visible, and that the links resolve.

### Fixed
- **`task-pipeline`'s `pipeline.schema.json` identified itself with a URL that
  404s** — and that file is installed into `~/.claude/skills/`, so every install
  carried a schema whose own `$id` could not be fetched. Fixed in 1.4.2.

### Changed
- **The licence is declared where it can be seen.** All six member repos ship a
  `LICENSE`, and not one declared it in either manifest a user actually reads:
  the `marketplace.json` plugin entry (a documented SPDX field) or the SKILL.md
  front matter. Both are optional in their specs, which is exactly why it stayed
  open — nothing errors on an absent licence. Now declared in both, everywhere.
- **`make-skill` 0.6.3 makes it part of the spec floor**, so the next skill is
  not born with the same gap.
- Pins: `super-ux` 0.26.3, `task-pipeline` 1.4.2, `make-skill` 0.6.3,
  `sheleg-design` 1.3.2, `seo-aeo-audit` 0.9.1, `agent-sync` 1.3.9.

### Verified, not assumed
- **Installers** — every package was built with `npm pack` and run from the
  tarball in a clean `HOME` from a non-repo directory. All install what they
  claim. `super-ux`'s tarball carries no `SKILL.md` **by design**: it delegates
  skill installation to the skills CLI and ships only templates and the linter.
  Both installers that accept `--agent a,b` were checked to split the list into
  repeated `--agent` flags — a comma-joined value reaches the skills CLI as one
  invalid agent.
- **Links** — all 108 external URLs across the family were requested. Everything
  outside the schema `$id` resolves; the rest of the non-200s are placeholders
  (`example.com`), API base paths, bot-blocked npm pages and `<file>` templates.
  Every relative markdown link resolves on disk.

## v0.13.1 — 2026-07-30

### Fixed
- **v0.13.0 justified the URL rewrite with a claim that does not hold**:
  `raw.githubusercontent.com` was said not to follow a repository transfer. It
  does — the old owner's raw path returns 200 with the current file. Corrected
  in place below, and the rewrite still stands on the reason that survives
  measurement: the old path works only while nobody re-registers the name.

### Changed
- Pin **`agent-sync` 1.3.7** — the same correction in that repo's notes.

## v0.13.0 — 2026-07-30

`agent-sync` moved to **`ssheleg/agent-sync`**. The whole family now lives under
one owner, which changes what this repo says about its own trust boundary.

### Changed
- **Submodule URL and manifest** — `.gitmodules` and `skills.json` (`repo`,
  `pluginMarketplace`) point at the new owner. GitHub keeps serving the old path
  on every surface, so this breaks nothing today; it stops depending on the
  `appvillis-com` name never being re-registered.
- **`SECURITY.md`** — the trust boundary is no longer split: six repos, one
  organization.
- README family table and `CONTRIBUTING.md` link to the new location.
- Pin **`agent-sync` 1.3.6** — every install path, identity field and raw URL
  inside that repo now names `ssheleg`.
- Pin **`task-pipeline` 1.4.1** — the three places it links to `agent-sync`.

### Fixed
- **The README family table advertised versions the manifest had moved past** —
  every row was behind (`super-ux` 0.26.1 vs 0.26.2, `task-pipeline` 1.3.2 vs
  1.4.1, `seo-aeo-audit` 0.8.0 vs 0.9.0, and so on), and `agent-sync`'s link had
  been stale since the move. It is the first thing a visitor reads.
- **Nothing was checking that table.** The validator now requires each skill's
  row to carry the repo URL and the version `skills.json` declares — the two
  ways it has actually drifted — with a CI negative self-test proving the check
  can fail.

## v0.12.2 — 2026-07-30

### Fixed
- The parent now points at `seo-aeo-audit` **v0.9.0**. v0.12.1 moved the pin in
  `skills.json` but left the submodule on v0.8.1 — the validator caught it, and
  the tag was left in place rather than rewritten, so this is the released
  version of that pin.

## v0.12.1 — 2026-07-30

### Changed
- Pin **`seo-aeo-audit` 0.9.0** — tracking parameters get their own mechanism,
  separate from facets and filters: canonicals already consolidate UTM variants,
  a `robots.txt` block cannot improve consolidation and cannot touch the one case
  where a parameterized URL out-signals its canonical, and the fix sits at the
  source (own internal and partner links) rather than in `robots.txt`. Ships with
  play L13, a thirtieth refuted myth, and the rung-2 crawl-waste fallback for
  hosted platforms that expose no server logs.

## v0.12.0 — 2026-07-30

Family-wide release sweep. Every member had work sitting on `main` that no
release carried: two had a bumped version with no tag, four had shipped files
(README, `SKILL.md`, references) changed under a version already on the
registry. A doc that only exists on `main` reaches nobody — the registry copy
is what `npx` installs and what the package page shows.

### Changed
- Pin **`task-pipeline` 1.4.0** — `references/learned.md`, fourteen rules
  earned by failure, wired into stages 5, 6, 9 and 10. Was tagged nowhere.
- Pin **`agent-sync` 1.3.5** — the two rules the plugin enforces (identity
  before coordination; a submodule's work is unfinished until its parent points
  at it), stated with the incidents behind them.
- Pin **`make-skill` 0.6.2** — first-publish step 10: a family member is not
  released until the umbrella pin moves. The rule this release exists to
  satisfy.
- Pin **`super-ux` 0.26.2**, **`sheleg-design` 1.3.1**, **`seo-aeo-audit`
  0.8.1** — the family install block (`install` / `update` / `list` + the
  restart note) and `agent-sync` in the member list now reach the registry.
- Hub README carries the same family commands and the six-member list.

## v0.11.1 — 2026-07-29

### Changed
- Pin `agent-sync` 1.3.4. The release fixes `release` reporting success for a
  lease held by another run while blanking that task's board claim — the board
  advertised work as free that was still leased, which is exactly the collision
  the skill exists to prevent.

## v0.11.0 — 2026-07-29

Consolidation pass: the hub had drifted behind the skills it advertises.

### Changed
- **Every pin refreshed** — super-ux 0.26.1, task-pipeline 1.3.2, agent-sync
  1.3.3, make-skill 0.6.1, sheleg-design 1.3.0, seo-aeo-audit 0.8.0. The hub was
  advertising versions up to five minors old, so a fresh `install` from a hub
  checkout got skills the table did not describe.
- **Descriptions rewritten against what each skill does today**, not what it did
  when it was added: super-ux carries Figma frames in its screens map,
  sheleg-design crosses the Figma border (tokens as variables, design to code),
  seo-aeo-audit ends in a link-building brief as well as a change plan, and
  agent-sync is described as a coordination *plane* rather than a lease store.
- `agent-sync` is now pinned to a release tag rather than a bare commit — it
  publishes tags as of 1.2.3, so the caveat recorded in `SECURITY.md` when it
  joined no longer applies.

## v0.10.0 — 2026-07-29

### Added
- **`agent-sync` joins the family** ([appvillis-com/agent-sync](https://github.com/appvillis-com/agent-sync),
  npm `@ssheleg/agent-sync`, pinned at **1.2.2**). Coordination for concurrent
  coding agents: leases with a TTL so two agents cannot claim the same work,
  race-free id reservation, a run journal and a generated board, over a
  pluggable knowledge cloud. It pairs with `task-pipeline`, which takes its
  leases from it.
- The family is now **six** skills, and the first one that does not live under
  the `ssheleg` organization — the launcher and validator were already
  org-agnostic (they use `repo` and `pluginMarketplace` verbatim), so nothing in
  the install path changed. `CONTRIBUTING.md` now says so explicitly: a new
  member has to ship the marketplace layout, not a particular owner.

### Changed
- Every place that enumerated the family — README, `package.json`, the launcher
  header, `SECURITY.md`, the issue forms — lists six.
- `SECURITY.md` names the split trust boundary (five repos under `ssheleg`, one
  under `appvillis-com`) and records that `agent-sync` publishes no git tags yet,
  so its pin is a bare commit rather than a release tag.

## v0.9.1 — 2026-07-28

### Changed
- Pin `task-pipeline` 0.18.1 — the last repo to get its open-source surface, so
  all five now ship a security policy, a code of conduct, issue forms and a PR
  template.

## v0.9.0 — 2026-07-28

### Changed
- Pins refreshed after the family-wide open-source hygiene pass — every repo now
  carries a security policy, a code of conduct, issue forms and a PR template
  (super-ux 0.23.2, make-skill 0.6.1, sheleg-design 1.0.1, seo-aeo-audit 0.6.1).

## v0.8.1 — 2026-07-28

### Changed
- Pin `seo-aeo-audit` 0.6.0 — its release-readiness pass plus the US-spelling
  sweep that renamed the auditor's `analyse()` to `analyze()`.

## v0.8.0 — 2026-07-28

Production pass on the hub as a public repository.

### Added
- `CONTRIBUTING.md` — where a change belongs (hub vs skill repo), the two checks
  a PR must pass, and the install rules that are easy to work around by accident.
- `SECURITY.md` — what the launcher executes (three commands, explicit argv, no
  shell), the one path it ever deletes and why, the trust boundary, and private
  reporting.
- `CODE_OF_CONDUCT.md`, issue forms for bugs and ideas, and a PR template that
  asks for the command output rather than a "tests pass" claim.

### Changed
- README restructured for a first-time reader: what these skills are *for* comes
  before the install mechanics, and the family table carries an accurate one-line
  description of each skill.
- Registry descriptions rewritten to match what each skill does today, and pins
  refreshed (super-ux 0.23.0, task-pipeline 0.18.0, make-skill 0.6.0,
  sheleg-design 1.0.0, seo-aeo-audit 0.5.0).

### Fixed
- **The registry could advertise a version the submodule did not contain.** The
  validator compared `skills.json` to `.gitmodules` only, so a gitlink pointing
  at any commit of the right repo passed — and two pins were in fact wrong when
  this was written. It now reads the version out of each submodule's own
  `package.json` and fails on disagreement, with a CI self-test proving it.
- The README claimed task-pipeline runs **nine** gated stages while the table two
  sections above said ten — a contradiction left over from the tenth stage
  landing in task-pipeline 0.16.0.
- British spellings (`materialise`) in the README, launcher, validator and
  changelog; the repo standard is US spelling.

## v0.7.2 — 2026-07-28

### Changed
- Pin `task-pipeline` 0.17.0. Scope now has a spine: the grill turns the request
  into an addressable **REQ list** where every row names how it is verified, the
  ids are traced through spec (`covers:`), plan (`Implements:`, gated on **set
  equality** against the brief), build and review, and a final **acceptance**
  stage accounts for every requirement with evidence before the run can close.
  An append-only carry-over ledger catches anything deferred, dropped or left
  half-done — deferred out loud is forgotten.
- Registry description updated to match.

## v0.7.1 — 2026-07-28

### Changed
- Pin `task-pipeline` 0.16.1 — the tenth stage landed in 0.16.0 while fifteen
  places, the npm description among them, still promised nine.

## v0.7.0 — 2026-07-28

### Changed
- Author link moved from `svlab.online` to **https://sshlg.me** across every
  README, every repo homepage and the GitHub organization profile.
- Family table refreshed: new pins (super-ux 0.21.0, task-pipeline 0.16.0,
  make-skill 0.5.1, sheleg-design 0.9.0, seo-aeo-audit 0.5.0) and descriptions
  that match what each skill now does — the screens layer, decomposition and
  the loop guard, Agent Skills conformance, per-pack token layers.

## v0.6.1 — 2026-07-28

### Changed
- Pin `make-skill` to 0.4.1 — its `validate` workflow had been red since v0.3.0
  because the negative self-test targeted a template renamed three releases
  earlier.

## v0.6.0 — 2026-07-28

### Changed
- README is English-only and leads with what the family gives you before the
  install mechanics; author and links block added.
- Registry pins refreshed to the descriptions-and-canon releases across all five
  skills.

## v0.5.5 — 2026-07-28

- **seo-aeo-audit bumped to v0.4.1** in the registry and the submodule pin: the
  bundled page auditor now refuses non-http(s) URL schemes and redirects (a
  crafted URL list could previously have made it read local files via `file://`),
  and the repo gained a `SECURITY.md` stating what runs, what it touches and how
  to verify it.
- README rewritten around the five-skill family, the install channels and the
  one-channel-per-agent rule; `npx sshlg-skills` short form is now the primary
  path since the launcher is published on npm.

## v0.5.4 — 2026-07-28

- **seo-aeo-audit bumped to v0.4.0** in the registry and the submodule pin (was
  0.3.1). That release ran ten per-track extraction passes over the full source
  corpus and one reconciliation pass over all 19 contracts: +1,725 lines, sixteen
  contradictions resolved by naming both studies and demoting contested
  directions, duplication removed with a single owner per fact, and the coverage
  gaps filled (hreflang and international duplication, fabricated information
  gain, licensing posture, rank-tracker vendor continuity, EU DMA exposure).
- Registry `desc` updated to match.

## v0.5.3 — 2026-07-28

- **seo-aeo-audit bumped to v0.3.1** in the registry and the submodule pin
  (was 0.2.0). Two releases landed: v0.3.0 added the ranking model, the on-page
  completeness sweep, the tooling/evidence ladder and the post-click track
  (conversion elements, call and offline attribution, paid × organic alignment);
  v0.3.1 ran a consistency pass over the whole flow — one evidence ladder, one
  stance on structured data, reconciled page-experience and keyword framing,
  tier discipline in every new contract — and rewrote the README around install,
  update, the audit flow, what knowledge ships inside and how fresh it is.
- Registry `desc` updated to match.

## v0.5.2 — 2026-07-28

- **seo-aeo-audit bumped to v0.2.0** in the registry and the submodule pin. That
  release adds a dated Google update timeline (every core, spam and Discover
  update from March 2025 to June 2026, plus the platform changes that retired old
  tactics), an update-response protocol wired into the audit flow, a refresh
  routine with named sources, and SEJ's *SEO Trends 2026* distilled into the
  existing contracts.
- Registry `desc` updated to match.

## v0.5.1 — 2026-07-28

- **seo-aeo-audit bumped to v0.1.0 → v0.1.1** in the registry and the submodule
  pin. That release fixes the make-skill gotcha the first cut tripped over — the
  deliverable skeletons lived only at the repo root, which the skills CLI does not
  ship, so non-Claude agents received a SKILL.md pointing at files they could not
  read — plus a broken cross-reference anchor, mixed British/American spelling
  across the contracts, and two auditor defects (navigation labels inflating the
  word count, robots directives matched as substrings).

## v0.5.0 — 2026-07-28

- **New family member: `seo-aeo-audit` v0.1.0** ([ssheleg/seo-aeo-audit](https://github.com/ssheleg/seo-aeo-audit)) —
  evidence-first website audit for search **and** answer engines that ends in a
  prioritized change plan. Ten tracks (access & indexation economics,
  canonicalization, architecture & link equity, intent & SERP fit, content value,
  extractability/AEO-GEO, entity & brand consensus, experience signals, risk &
  threats, measurement), an evidence-tier triage model
  (`priority = (impact × confidence) / effort`), an explicit myth guard, and a
  stdlib-only page auditor that measures the answer-engine read budget.
- Registered in `skills.json`, added as a submodule at `skills/seo-aeo-audit`,
  README family table and RU section updated.

## v0.4.1 — 2026-07-27

- **task-pipeline bumped to v0.12.0** in the registry and the submodule pin
  (was 0.10.0). That release makes the intake grill mandatory and **built in** —
  the `grill-me` / `grilling` dependency is gone, the doctrine is ported in-house
  with domain awareness (CONTEXT.md glossary challenges, ADR discipline) and an
  autonomy sweep that pre-resolves every stage-1→9 blocker — and replaces
  per-stage model tiering with one provider-agnostic model confirmed up front.
- Registry `desc` and the README family table updated to match.

## v0.4.0 — 2026-07-25

- **Enforce "one channel per agent" automatically.** The skills CLI auto-detects
  Claude Code and writes `~/.claude/skills/<id>` even when it is never named as a
  target, so every `install`/`update` silently recreated plain copies that shadow
  the Claude plugin. The launcher now prunes those copies after any skills-CLI
  step while the plugin channel is active (skipped under `--no-claude`, where the
  plain copies are the intended channel). Verified live: 7 shadows → 0.

## v0.3.1 — 2026-07-25

- Pin bump: sheleg-design **0.7.0** (style-agnostic build recipe, release
  workflow, RU README). Family now pinned at super-ux 0.19.0, task-pipeline
  0.10.0, make-skill 0.3.0, sheleg-design 0.7.0.

## v0.3.0 — 2026-07-25

Launcher hardening — four defects an adversarial audit proved by execution.

- **FIX: `update` silently moved the pins, even with `--claude-only`.** The
  submodule step ran before any flag branch and used `--remote --merge`, so a
  "Claude-only" run fast-forwarded a submodule to its upstream tip and left the
  superproject dirty — destroying the pinned-snapshot contract. It now runs only
  when not `--claude-only`, uses `--init --recursive` (materialize, don't move),
  and moves pins **only** behind the new explicit `--bump-pins`.
- **FIX: every `claude plugin` failure was swallowed.** Those `run()` results were
  discarded, so a completely failing `claude` still exited 0 (worst with
  `--claude-only`, where nothing else could set the flag). All four calls now feed
  the exit status — verified with a failing stub on PATH: exit 1.
- **FIX: the CI could not catch a bad `skillNames`.** Both workflows checked out
  `submodules: false`, and the cross-check was guarded by `if isdir(...)` — so it
  skipped silently and a bogus id passed green. Workflows now check out
  `submodules: recursive`, and the validator **fails loudly** when a submodule
  isn't materialized instead of skipping.
- **`skills update` now runs one call per skill id** so a single bad id can't fail
  the batch; contradictory `--claude-only --no-claude` and a valueless `--agent`
  now exit 2; `spawnSync` uses `shell` on Windows (npx/claude are `.cmd` shims);
  `list` falls back to versions recorded in `skills.json` when run from an npx
  tarball (it printed `v?` for everything, including the release smoke test).
- README's `update` section now matches the launcher (no `--agent`, adds
  `--bump-pins`).

## v0.2.1 — 2026-07-25

- Pins bumped to the review-pass releases: super-ux **0.19.0** (contracts now ship
  with every skill), task-pipeline **0.10.0** (brief template reachable on every
  channel, current super-ux chain), make-skill **0.3.0** (stopped shipping a
  placeholder skill; validator enforces the canon), sheleg-design 0.6.0.

## v0.2.0 — 2026-07-24

- **Fix: `update` never updated super-ux.** A repo can ship several skills under
  different ids — super-ux ships `ux-foundation`/`ux-flows`/`ux-scenarios`/
  `ux-audit` and there is no skill called `super-ux` — but the launcher passed the
  repo names to `skills update`, which matches INSTALLED SKILL ids. super-ux was
  silently skipped on every update. `skills.json` entries now carry `skillNames[]`
  (the ids actually shipped) and the launcher updates those; the validator
  enforces the field and cross-checks it against the skills each submodule ships,
  so the regression cannot come back.

## v0.1.3 — 2026-07-24

- **Tolerate stray non-flag arguments.** zsh does not treat `#` as a comment by
  default, so `... install # note` passed `#` into the launcher and it hard-failed
  with "unknown option: #". Now only `-`/`--`-prefixed unknowns error; bare stray
  tokens are ignored with a notice, so the intended command still runs.

## v0.1.2 — 2026-07-24

- Bumped submodule pins to the current release of each skill: super-ux 0.18.0,
  task-pipeline 0.9.0, **make-skill 0.2.0** (correct multi-agent + cross-platform
  distribution guidance), sheleg-design 0.6.0.

## v0.1.1 — 2026-07-24

- **Fix multi-agent install.** The vercel `skills` CLI does not split a
  comma/space-joined `--agent` value (it read `cursor,opencode,…` as one invalid
  agent). The launcher now passes one repeated `--agent <name>` flag per agent, so
  `install` reaches the whole default agent set (and `--all`/`--agent a,b`) in one
  `skills add` call per skill.

## v0.1.0 — 2026-07-24

Initial release — the ssheleg skill-family umbrella.

- **Submodules** (`skills/`): super-ux, task-pipeline, make-skill, sheleg-design
  (→ `ssheleg/sheleg-design-skill`), wired via `.gitmodules` (https urls, clonable
  without SSH).
- **Launcher/updater** `bin/sshlg-skills.js` (zero-dep): `install` / `update` /
  `list` / `agents`. A thin orchestrator over the vercel `skills` CLI (70+ agents),
  `claude plugin` (Claude Code), and `git submodule` (pinned snapshots). Non-Claude
  agents via the skills CLI; Claude Code via its plugin to avoid a shadow duplicate.
  Flags: `--agent`, `--all`, `--no-claude`, `--claude-only`.
- **`skills.json`** — source of truth (repos, plugin ids, default agent set).
- **Validator** (`test/validate.py`, stdlib): package/version, bin resolves, files
  whitelist, CHANGELOG version match, and `.gitmodules` ↔ `skills.json` ↔ on-disk
  submodule agreement. CI runs it plus a negative self-test and `node --check`.
- **Distribution:** `npx github:ssheleg/sshlg-skills` (no publish needed),
  `git clone --recursive` + `install.sh`, and (optional) npm `sshlg-skills`.
