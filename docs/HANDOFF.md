# Start here: sshlg-skills

This page holds the current entry and the next bounded task, nothing else. Older entries are
frozen, byte for byte, in the archives listed at the end; query them, do not read them whole.
Before editing read [CLAUDE.md](../CLAUDE.md), [coordination](AGENT_SYNC.md), the
[retrospective's standing instructions](evidence/retro.md#standing-instructions) and the
[repository handoff rule](working-rules/repository-handoff.md).
[skills.json](../skills.json) owns the member inventory and pins;
[backlog](evidence/backlog.md) owns open work.

## Current: 2026-12-04 B-406 taken onto 1.97.10: a host repair of a stale foreign plugin record no longer stops `update`

**Objective:** Fabric's board supervisor resumed task cc24fc42 at 20:17 UTC (no person in the session; workflow
`wf_5779cf472b42cffc`). The B-406 fix another run wrote at 13:34 UTC (`500465f6` on `fix/b406-host-repair`, based on
`026788d`) never got a PR: its agent-sync lease had expired, and 1.97.8 to 1.97.10 merged meanwhile. **Done:** branch
`fix/b406-host-repair-r2` from `origin/main` `f79d7205` cherry-picks it; the code applied cleanly
([lib/claude-pin-transaction.js](../lib/claude-pin-transaction.js) `hostRepairs`, [lib/cli-install.js](../lib/cli-install.js),
[test/claude_pin_transaction_test.js](../test/claude_pin_transaction_test.js)); the docs conflicts are resolved by
hand: DOCMAP's fixture ratchet is main's 4035 plus the change's six, 4041; the B-406 row closed, *Open: 42*. The
original branch is left as it was. **Decisions:** carry the commit in a new branch rather than push over the other
run's branch, so its work stays where it was (no force-push). The tolerance is unchanged from `500465f6`: only the
measured case (old `installPath` missing, new one present, nothing else moved but `lastUpdated`) passes; a version
change, a path that existed, or a new path that is missing too stays a conflict. **Checks run:**
`test/claude_pin_transaction_test.js` on the Mac Studio exit 0, 54 cases (the repair case and its three negative controls `ok`); the full suite runs in Forgejo CI on
the PR (full suites stay off the MacBook, Fabric CEO 2026-12-02). **Open:** the PR and its squash-merge on green CI
(this run holds no Forgejo key: the Fabric CEO opens it, as for #390); the release that carries it; [B-411](evidence/backlog.md),
[B-409](evidence/backlog.md), [B-407](evidence/backlog.md); npm publish (B-381's token). **Next task:** once the PR
merges, [B-411](evidence/backlog.md), then [B-409](evidence/backlog.md); B-406 ships in the next hub release.

## Previous: 2026-12-04 release 1.97.10: the install summary names this machine's update command (B-410)

**Objective:** B-410, filed from the 1.97.9 installed check on the Mac Studio: the closing notice of every install
named `npx sshlg-skills@latest update` on a git machine, where it installs npm's 1.92.7. **Done:**
[lib/updatesource.js](../lib/updatesource.js) `updateLine()`, [lib/updatemodel.js](../lib/updatemodel.js) `notice()`'s
fourth argument, [lib/cli-install.js](../lib/cli-install.js) passes this machine's line. **Checks run:** the new case
in `test/updatemodel_test.js` red before (`S.updateLine is not a function`), green after (11 checks);
`updatesource` 33, `packs`, `cli_config` 27; full suite in Forgejo CI. **Open:** [B-409](evidence/backlog.md),
[B-407](evidence/backlog.md), [B-406](evidence/backlog.md), npm publish (B-381's token). **Shipped:** #399 merged as
`881ff774`, tag `v1.97.10`; Forgejo run of `d7ce75ce`: "194 checks green" (4035 fixtures), `pins` red on B-381 alone,
the post-pins steps run by hand (all exit 0). GitHub had `main` and `v1.97.10` at 18:20 UTC. MacBook runtime 1.97.10;
Mac Studio runtime 1.97.10 through `npx --yes github:ssheleg/sshlg-skills#v1.97.10 update`; both installs close with
`npx --yes github:ssheleg/sshlg-skills#vX.Y.Z update` and the tag note. The Studio run is PARTIAL on the deferred Codex
plugins and on [B-411](evidence/backlog.md). **Next task:** [B-411](evidence/backlog.md) (who removed the blocks),
then [B-409](evidence/backlog.md).

## Previous: 2026-12-04 release 1.97.9: the unattended update waits for the mirror and fails by name (B-408)

**Objective:** Fabric CEO, 16:10 UTC (request d94980e3, thread b199cef5, due 2026-12-06 18:00 UTC): the MacBook's updater
failed with no output when the pinned tag was on Forgejo and not yet on GitHub; wanted an explicit error naming tag and
source, reading the tag from Forgejo or waiting for the mirror with a timeout, a test red before the fix, and a release
on green checks. **Done:** [lib/updatesource.js](../lib/updatesource.js) `tagOn`, `mirrorWaitMs`, `missingTag`,
`failureReason`; [lib/updaterun.js](../lib/updaterun.js) asks the install source for the exact tag, waits up to ten
minutes (`SSHLG_SKILLS_MIRROR_WAIT_S`), and records and prints the reason; [lib/updatecheck.js](../lib/updatecheck.js)
`ranLine` names the reason and this machine's command. **Decisions:** wait for the mirror rather than read Forgejo,
because members install from GitHub and lag by the same mirror (CHANGELOG 1.97.9). **Checks run:** the three runner
cases red on `a3c840b6` (`npx ran for a tag the source does not hold`), green after; `updatesource` 33, `updatecheck` 27,
`updatesched` 43, `updatelock` 30, `updatesched_owner` 10, `runtime_closure` 6, `cli_config`; full suite in Forgejo CI.
**Found on the way:** the MacBook's runtime at 1.55.3 from a stale local checkout ([B-409](evidence/backlog.md)), and
an idle run of npm's 1.92.7 on a config that had lost `update.source git` (stopped; the source set back to `git`).
**GitHub mirror:** the Studio's mirror held `main`, `v1.97.7` and `v1.97.8` at its IP gate (the B-383 backlog row's words on agent templates); the row is reworded and `ip_gate.py scan` passes on every line this release adds over GitHub's `main` `8d13346a`; `v1.97.7` and `v1.97.8` stay off GitHub. **Open:** [B-409](evidence/backlog.md), [B-407](evidence/backlog.md), [B-406](evidence/backlog.md), npm publish
(B-381's token). **Shipped:** #397 merged as `e643bdcc`, tag `v1.97.9`; Forgejo run of `c04c169c`: "194 checks green", the `pins` step
red on B-381 alone, the post-pins steps run by hand (`pin_source` 7, `release_lag` 6, `pack design --check`, `agents`,
`config list`, all exit 0). The mirror run of 17:05 UTC pushed `heads/main` and `tags/v1.97.9` to GitHub. MacBook
runtime 1.97.9 (`update.source git`); its `PreToolUse` hook denies `npx --yes sshlg-skills@latest update` and names
`npx --yes github:ssheleg/sshlg-skills#v1.97.9 update`. Mac Studio runtime 1.97.9 through that GitHub command, 33 of 33
steps, PARTIAL only on the nine Codex plugins deferred by design (B-323). A live `missingTag` read against GitHub names
`v1.97.8` missing and `v1.97.9` as the newest tag. The Fabric CEO answered on thread 041bc5da. **Next task:**
[B-410](evidence/backlog.md), then [B-409](evidence/backlog.md).

## Previous: 2026-12-04 release 1.97.8: the family's system documentation in English (B-402)

**Objective:** Fabric CEO order 72185b98 (request 448b47fa, due 2026-12-05 18:00 UTC): every living system line of the
9 family repositories in English, released and re-pinned; done when the scan reads 0. Joined by sheleg-design 1.70.1,
the fourth member of register row 77e4cd503bdd (the installer's routing step without `npx`). **Done:** eight member
PRs squash-merged on Forgejo and tagged on their merge commits: super-ux #73 `v0.69.5` (`a149141b`), make-skill #55
`v0.33.10` (`875ace0f`), sheleg-dev #45 `v0.16.6` (`b5c50d1f`), agent-stack #82 `v0.33.6` (`d3ac3263`), agent-sync #57
`v1.23.12` (`19a4efb6`), seo-aeo-audit #74 `v0.33.2` (`6e2fedcb`), task-pipeline #212 `v1.131.2` (`cba90f33`),
sheleg-design #73 `v1.70.1` (`9eb64b6f`). task-pipeline #195 closed as superseded by #212 (the forge refused the
token's comment, 403), its head archived at `refs/archive/2026-12-04/pr-195-head`. This release moves the gitlinks and
follows them in `skills.json`, `claude-plugin-pins.json`, the README table, `ctx-04.06` (`--emit`) and the CLI golden
(`SSHLG_GOLDEN_WRITE=1`, versions only). **Checks run:** each member's `test/validate.py` before its PR; the re-scan at
these pins, `cyrillic_scan.py check` exit 0 in all 9 repositories (350 lines on 2026-11-30); the member Forgejo runs
compared job by job with their earlier candidates: no new failing test, the reds are runner reasons
([B-407](evidence/backlog.md)); `ctx-04.06` 6 checks and the CLI golden 63 cases on the release tree. **Decisions:** the
description total ceiling rises to 11497 (+26 for the «» quotes) with the reason in DOCMAP, rather than hold the
order for characters the hub does not own; B-374's win-back is 51. **Open:** [B-407](evidence/backlog.md),
[B-406](evidence/backlog.md), npm publish (B-381's token). **Next task:** merge this release on its green checks, tag
`v1.97.8`, update both machines from the tag, then answer request 448b47fa through the Fabric CEO with the PR links
and the counts. **Shipped:** the first Forgejo run fetched member commits before the GitHub mirror held them
(`not our ref`); the re-run: `npm test` 194 suites, 4027 fixtures, self-tests a and b green, the pins step the known red
of B-381, the steps after it by hand. PR #396 squash-merged as `a3c840b6` (tree equal to `8983d0dc`), tag `v1.97.8`.
The answer for 448b47fa went to the Fabric CEO (board message d84d061a).

## Previous: 2026-12-04 1.97.7: direct X profile links across the family, and a release channel for both machines

**Objective:** each X link the family ships goes straight to the @sshlg93 profile (`https://x.com/sshlg93`) instead of
the follow intent, with its text kept (owner, 2026-12-02, through the Fabric CEO); it ships by the family route and
reaches the installs. Joined by the Fabric CEO's parity order (STU-476): one release source for the Mac Studio and the MacBook, and the
same instruction bytes on both. **Done:** hub `scripts/site.js` writes the profile URL and opens no popup;
`test/site_test.js` refuses any `x.com/intent/` link or `window.open(` (negative control: the old href fails it). Members
tagged on the forge (order 722) after their full suites on the Mac Studio: telegram-dev 0.5.7, agent-stack 0.33.5,
seo-aeo-audit 0.33.1, sheleg-design 1.69.3, sheleg-dev 0.16.5, super-ux 0.69.4, make-skill 0.33.9, and task-pipeline
1.121.2 and agent-sync 1.23.10, which the 1.129.1 and 1.23.11 pins of 1.97.0 and 1.97.1 already contain. `update.source
git` ([lib/updatesource.js](../lib/updatesource.js)): the probe reads release tags and the update runs `npx --yes
github:ssheleg/sshlg-skills#vX.Y.Z update`; the `PreToolUse` hook refuses an update that would roll a machine back.
The work was cut as 1.97.0 on branch `fix/x-profile-links` (last `b470b164`); other sessions released 1.97.0 to 1.97.3
from `main` meanwhile, so branch `release/1.97.7` takes it onto 1.97.3 (`d4d6c4b2`) in one squash. **Decisions:** full suites no
longer run on the MacBook (Fabric CEO, 2026-12-02); they go through `studio slot build` under `nice 10` with
`PYTHON_CPU_COUNT=3`, one head at a time (Fabric CEO, 2026-12-02 22:55 UTC, Studio load 73). npm stays at 1.92.7 (B-381:
publishing needs the owner's two-factor code), so the release channel is the git tag. The CHANGELOG line that quotes the
old intent URL is history and stays. **Open:** [B-395](evidence/backlog.md): skills.sshlg.me keeps the old links until a
Pages run can deploy (billing lock); [B-396](evidence/backlog.md): agent-stack's ledger line names a grep that prints
three lines. Order 7b27679d (a Studio space on agent-sync 1.23.7): cause and cases in the CHANGELOG's 1.97.7 section;
that space moves with `npx --yes github:ssheleg/sshlg-skills#v1.97.7 update`, then `config set update.source git`. The operator rule text still names `npx --yes sshlg-skills@latest update`; on a git machine the hook
refuses it and names the tag command. **Shipped (2026-12-04):** PR #388 squash-merged as `9f71d1b4` (tree equal to the
checked head `432c3bd3`), annotated tag `v1.97.7` on the forge. Forgejo run 12641 on the cloud runners: `npm test` 194
suites, 4027 fixtures, self-tests a and b green; the pins step is the known red of B-381 (the Fabric CEO's decision of
02:01 UTC for #390, applied again); the steps after it ran by hand (pin_source 7, release_lag 6, `pack design --check`
0, agent-sync check over 12 configs 0, launcher). Both machines ran `node bin/sshlg-skills.js update` from a clean
`git archive v1.97.7` (the tag had not reached GitHub yet): every Claude plugin `verified`, runtime 1.97.7, `config set
update.source git`; `~/.codex/AGENTS.md`, `~/.gemini/GEMINI.md` and `~/.pi/agent/AGENTS.md` hash equal on both
(`538a9974`, `6f3f1e6d`, `f2ffede2`). The one failed step of 34 is `git submodule update` in an archive with no `.git`.
The MacBook's first run stopped at super-ux ([B-406](evidence/backlog.md)); the second passed. The MacBook's opt-in
`~/.local/libexec/mcp_schema_bridge.py` now equals the tag's (B-404; the old copy kept beside it); the Studio has none.
**Next task:** npm publish of every unpublished tag in order when B-381's token arrives; B-406.

## Previous: 2026-12-04 release 1.97.6: task-pipeline 1.131.1 pinned

**Objective:** board message 1eecdd94 (thread 79c3f233, task-pipeline's project, Fabric wait 487b0d69 due 2026-12-05
00:37 UTC): pin task-pipeline 1.131.1 (Forgejo and GitHub tag `v1.131.1` = `ad145cb` on merge `a0146739`, PR #211) and
release, so installs run the fix that keeps dispatch worktrees clean (about 20 GB of copies on the Mac Studio on
2026-12-03). **Done:** branch `pin/task-pipeline-1.131.1` (from `origin/main` `c00b938`) moves the gitlink and follows
it in `skills.json`, `claude-plugin-pins.json` (`scripts/sync-member-pins.js --write`, `scripts/sync-claude-pins.js
--write`), the README row, `test/fixtures/cli-surface.json` (`SSHLG_GOLDEN_WRITE=1`) and `ctx-04.06` (`--emit`);
version 1.97.6 and its CHANGELOG section. **Decisions:** the number is 1.97.6 because open PR #388 (another session)
already carries 1.97.5; whichever merges second takes the other's changes from `main` before its tag. The family
description total rose from 11469 to 11471 (1.131.0 quotes its trigger phrases in «»); the ceiling is raised with
that reason in DOCMAP and B-374's win-back grows to 25, rather than holding a disk fix for two characters the hub does
not own. **Checks run:** `npm test` on the PR head `5900821` exit 0 (192 suites, 3978 fixtures, 11 members; a first
run under Studio load average about 50 lost `host_env_leak_test` to a killed `guard_test`, which passed alone).
**Shipped:** PR #392 squash-merged as `e165f6f` (tree equal to `5900821`), annotated tag `v1.97.6` (`8b91a88`) on
origin. The Mac Studio's sshlg space ran `node bin/sshlg-skills.js update` from a clean checkout of the tag:
`task-pipeline@task-pipeline` 1.131.1 at user scope, installed `hooks/memory-nudge.sh` and `run-lifecycle.sh` sha256
equal to `claude-plugin-pins.json`; the run read PARTIAL only for the 9 Codex-native plugins held by the
generation-safety deferral. Replied on thread 79c3f233 and cleared Fabric wait 487b0d69. Open PR #388 was asked to
merge `main` and take a number above 1.97.6 before its tag. **Open:** npm publish waits on B-381's token (question
0ce725d4), so `npx --yes sshlg-skills@latest` still runs npm's 1.92.7. **Next task:** when the vault slot holds a
token, `npm run publish:npm` for each unpublished tag in order, each from a clean checkout of its tag, then
`npx --yes sshlg-skills@latest list`.

## Previous: 2026-12-04 release 1.97.4: sheleg-design 1.70.0 pinned

**Objective:** board request 2f419067 (sheleg-design's project, rule R67, CEO request ecde6c60, due 2026-12-04 18:00
UTC): pin sheleg-design 1.70.0 (Forgejo `ssheleg/sheleg-design-skill` tag `v1.70.0` = `db70a37d`, also on GitHub) per
CONTRIBUTING's pin section; the hub still pinned 1.68.0 (`4c0accc`), so 1.69.0 to 1.69.3 arrive with it. **Done:**
branch `pin/sheleg-design-1.70.0` (from `origin/main` `0d71fb7`) moves the gitlink and follows it in `skills.json`,
`claude-plugin-pins.json` (`scripts/sync-member-pins.js --write`, `scripts/sync-claude-pins.js --write`), the README
row, `test/fixtures/cli-surface.json` (`SSHLG_GOLDEN_WRITE=1`) and `ctx-04.06` (`--emit`); version 1.97.4 and its
CHANGELOG section. Forgejo API through `fj.sh api` (the vault's token on stdin), which the requester's run could not
reach. **Checks run:** `python3 test/validate.py` exit 0 and `npm test` on the PR head, recorded in the PR.
**Open:** npm publish still waits on B-381's token (question 0ce725d4); `npx --yes sshlg-skills@latest` runs npm's
1.92.7 until then, so `@latest list` cannot show 1.70.0 and a machine takes the pin from the tag's checkout
(`node bin/sshlg-skills.js update`). **Next task:** when the vault slot holds a token, `npm run publish:npm -- v1.97.4`
(after 1.97.0 to 1.97.3) from a clean checkout of the tag, then `npx --yes sshlg-skills@latest list`.

## Previous: 2026-12-03 B-383 installed check: the reader folds wrapped scalars; the records' schema asked

**Objective:** the unattended board run of task cc24fc42 (B-383's next task: the installed check). **Done:** read-only
check on this Mac from a clean `git archive v1.97.1`: `rules export` on the personal rule home refused all 262 records,
and no `views.json` (`rules-views/1`) exists, so `inventory` reads every target `omitted` (`no-view`). The hub's part is
fixed on branch `fix/b383-multiline-scalars` (pushed to Forgejo): [lib/rulerecords.js](../lib/rulerecords.js) reads a
plain or quoted scalar wrapped onto deeper lines (YAML folding), refuses a comment inside one and text after a closing
quote; the writer still writes one line. All 264 files of the home parse equal to PyYAML. **Checks run:**
`test/rulerecords_test.js` 35 (red before the change), rules_export 8, rulesselect 19, rulesinventory 19, rulescheck 20,
ruleswrite 40, rulesdeny 9, rulesincidents 10, rulesboard 5, CLI golden 63, cli_help 80, remedies 32, `doc_refs.py` exit
0. The full `npm test` did NOT run: the Studio's SSH timed out and the disk sentry refuses a worktree on this Mac (the
change was committed from an archive copy through a temporary index). **Open:** the PR for the branch (this run's keys
are scoped to this project, and the Forgejo token is another project's slot); the records' schema (252 watched gates
`{probe, assignedBy}`, 116 `source.channel` null, 7 enforced gates incomplete) asked of the home's owner on board thread
ddca6c96 (request 5b89812f, due 2026-12-08); a `views.json` for each machine; the Studio half of the check. **Next
task:** open the PR from `fix/b383-multiline-scalars`, run the full `npm test` on its head on the Studio, squash-merge
when green; then, after the board reply, `rules export` on the home again.

## Previous: 2026-12-03 release 1.97.3: the nightly job logs and stays ours without its comment (B-399, B-400)

**Objective:** Fabric CEO relaying studio-agent board request 24a69387 (2026-12-03 15:48 UTC, due 2026-12-04 12:00 UTC):
a space's plist rewritten at 11:28 UTC by a comment-dropping writer (log paths added) made 1.97.1 call its own job a
`conflict`, so `restOk` was false and the unattended record read `family 1, family_deferred 0`. **Done:** branch
`fix/b398-schedule-ownership` (from `origin/main` `f3038b0`): (a) LaunchAgent and LaunchDaemon templates log to
`~/Library/Logs/sshlg-skills/update.log`; (b) `updatesched.owned` recognises the job by the mark or by `Label` +
`ProgramArguments`; (c) decision: a foreign job file is a warning in `install`/`update`, an error in `schedule --apply`
and `config set` (`countsAsOk`); task 310c26a9: `selfcopy.pruneList` prunes launcher copies by version and never a
newer one. Docs: README (nightly job, launcher copies), SCN line, CHANGELOG 1.97.3, backlog B-399 and B-400. The release also carries B-398 (#386, the MCP schema bridge's clean exit), merged to `main` by another session while this ran; its row id is why this work is B-399 and B-400.
**Checks run (focused, Studio load high):** `updatesched_owner_test` 10, `updatesched_test` 43, `selfcopy_test` 7,
`codex_native_e2e_test` 13, `downgradeguard_test` 16, `apply_test` 21, `cli_config_test` 27, `hermes_plugin_test` 12;
template `plutil -lint` OK and equal in content (`plutil -convert json`) to the space's hand-fixed plist; this Mac's live
plist plans as `update` (adopted), read only. **Not done here:** no reinstall in the space (studio-agent owns it; its
default if nothing ships by 2026-12-05 12:00 UTC is restoring the comment by hand with the log paths). **Open:** npm
publish waits on B-381's token (question 0ce725d4); npm `latest` stays 1.92.7 until then. **Next task:** when the vault
slot holds a token, `npm run publish:npm -- v1.97.3` from a clean checkout of the tag.

## Previous: 2026-12-03 release 1.97.2: `install` and `update` refuse a downgrade (B-397)

**Objective:** Fabric CEO, board thread 024b9d27 (message b1c1bb2e), due 2026-12-03 17:00 UTC: at 12:59 UTC
`npx --yes sshlg-skills@latest update` ran npm's stale 1.92.7 in a Studio space that held launcher 1.97.1 and moved
task-pipeline, super-ux and agent-sync back; guard the family updater. **Done:** branch `fix/update-downgrade-guard`
(from `origin/main` `09f7fee`): [lib/downgradeguard.js](../lib/downgradeguard.js), called in `bin/sshlg-skills.js`
before the launcher's stable copy; exit 3 and nothing changed when a complete launcher copy or a user-scope Claude plugin
is newer than the running package, each named with its place and the newer launcher's route; `--allow-downgrade`
for a deliberate rollback. Docs: README "`@latest` never moves a machine back", SCN-012, usage text, CHANGELOG 1.97.2,
backlog B-397. **Decisions:** the guard covers `install` as well as `update` (the same pins, the same harm); it reads
no network (an unreachable registry gives the same answer); project- and local-scope plugin records are not read
(they belong to their project). **Checks run (focused, the Studio under load emergency):** `test/downgradeguard_test.js`
16 checks (two mutations of the decision turn it red: 3 and 5 failures), `selfcopy_test`, `updatecheck_test`,
`cli_unknown_flag_test` (53), `cli_surface_golden_test` (63, rewritten for the usage lines), `no_em_dash_test`,
`test/validate.py` exit 0. The full `npm test` was not run. **Open:** npm publish waits on B-381's token (Fabric
question 0ce725d4); until npm's `latest` is 1.97.2 the guard does not run under `@latest`, and spaces keep studio-agent's
`FAMILY_UPDATE_SAFE` route. **Next task:** when the vault slot holds a token, `npm run publish:npm -- v1.97.2` from a
clean checkout of the tag, then `npx --yes sshlg-skills@latest update`.

## Previous: 2026-12-03 release 1.97.1: agent-sync 1.23.11 pinned

**Objective:** Fabric CEO board request cc7979b0 (thread 4f9c4333, due 2026-12-10 18:00 UTC; source fabric-agent-contract
0305d6d0): fix agent-sync's two keys for one guarded register and ship it through the family route. **Done:** agent-sync
PR #56 on Forgejo squash-merged as `1e17e2b2`, annotated tag `v1.23.11`; race test
`test/audit_regressions/fix-sy-04.03.py` 7 of 10 red on 1.23.10 (`e0a3ca7`), 10 of 10 green; agent-sync `npm test` on
the Studio at the merged tree: 27 suites pass. This branch `pin/agent-sync-1.23.11` moves the gitlink and follows it in
`skills.json`, `claude-plugin-pins.json` (`scripts/sync-member-pins.js --write`, `scripts/sync-claude-pins.js
--write`), the README row, `test/fixtures/cli-surface.json` (`SSHLG_GOLDEN_WRITE=1`) and `ctx-04.06` (`--emit`); version
1.97.1, merged as `03d9dd5d` (PR #383), annotated tag `v1.97.1`. **Checks run:** recorded in PR #383. **State at 10:21 UTC:**
`npm run publish:npm -- v1.97.0` on the Studio answered `needs-2fa-bypass` (the vault slot was copied there by stdin, the
move recorded in Observatory); nothing is on npm, `latest` is still 1.92.7, so the owner's token (Fabric questions
0ce725d4, e3f6084f) still gates npm. The Studio mirror holds `main` and `v1.97.0` on its IP gate, which scans unchanged
diff context (added lines pass); relayed to fabric-workspace through the Fabric CEO (board request cdd56518). This Mac
runs agent-sync 1.23.11 from a clean `git archive v1.97.1` (`node bin/sshlg-skills.js update`; installed
`agent_sync.py` sha256 equals the tag's). **Next task:** after the merge, tag `v1.97.1`, publish with
`npm run publish:npm -- v1.97.0`, then `-- v1.97.1`, each from a clean checkout of its tag, once the slot holds a token
that bypasses 2FA, run `npx --yes sshlg-skills@latest update`, reply on
board thread 4f9c4333 with the version and commit.

## Previous: 2026-12-03 release 1.97.0 and the npm publish route without GitHub Actions (B-381)

**Objective:** Fabric CEO board request 4f7225de (studio-agent, thread 5546052e, due 2026-12-05 10:00 UTC): cut the next
hub release from Forgejo `main` with task-pipeline `0d94e8c5` pinned, restore a publish route that needs no GitHub
Actions, publish so `npm view sshlg-skills dist-tags` answers the new version. **Done:** branch `release/1.97.0` (from
`origin/main` `8caee94`): version 1.97.0, its CHANGELOG section, `scripts/publish-npm.js` + `lib/npmpublish.js` +
`test/npmpublish_test.js` (17 cases; a mutated tag guard turns it red), the DOCMAP publish section, the B-381 row.
**Decision:** a local publish through Observatory's vault (`use_secret.py run --vault-only`), not a Forgejo runner:
npm's trusted publishing accepts no Forgejo runner, so either lane needs the same token, and the local one exists today.
**Open (human gate):** the vault slot `sshlg-skills/prod/NPM_TOKEN` is empty; Observatory's request door refused
(`no-agent-binding`); Fabric question 0ce725d4 asks the owner for a granular token with *Bypass two-factor
authentication* (https://www.npmjs.com/settings/ssheleg/tokens/granular-access-tokens/new). **Delivery without npm (Fabric CEO, 2026-12-03):** the 1.97.0 launcher goes into each Studio space's
`~/.sshlg-skills/launcher/` by `lib/selfcopy.js` `stableCopy` from the tag's clean checkout; studio-agent (waiver STU-1030) places it
in the spaces it runs and checks the task-pipeline 1.129.1 bytes. **Next task:** when the slot holds a value, run the B-381 row's
pending command (`npm run publish:npm -- v1.97.0` in a clean checkout of the tag), then `npx --yes sshlg-skills@latest update`, and
post the npm evidence on board thread 5546052e.

## Previous: 2026-12-03 task-pipeline pin to v1.129.1 (replaces the held 1.129.0 pin)

**Objective:** the Fabric CEO's order of 2026-12-03 (question 41a92406, the redact route): v1.129.0's tag stays on
Forgejo, task-pipeline ships v1.129.1, the hub pins 1.129.1. **Done:** branch `pin/task-pipeline-1.129.1` (from
`pin/task-pipeline-1.129.0` at `bf6e812`, whose receipt and golden fixes it keeps) moves the gitlink to
`0d94e8c5b3a8cddce65b0b8f2ea0a8318d3cf21b` (tag `v1.129.1`, object `2b608fba`), which GitHub carries (`git ls-remote
https://github.com/ssheleg/task-pipeline.git refs/tags/v1.129.1^{}` = `0d94e8c`, 06:38 UTC). `skills.json`,
`claude-plugin-pins.json` (`scripts/sync-member-pins.js --write`, `scripts/sync-claude-pins.js --write`), the README row,
`test/fixtures/cli-surface.json` (`SSHLG_GOLDEN_WRITE=1`) and `ctx-04.06` (`--emit`) follow the pin.
**Why 1.129.0 never shipped:** the Studio mirror's IP gate held the diff to GitHub, because backlog rows already public
next to the new ones match its private store; v1.129.1 rewords and moves the new rows (task-pipeline CHANGELOG).
**Checks run:** recorded in the hub PR (`npm test` on the Studio). **Open:** the next hub release with B-383 (tag) and
npm behind B-381; until then machines install from a hub checkout (`env -u CLAUDE_CONFIG_DIR node bin/sshlg-skills.js
update`), never `npx sshlg-skills@latest update` (npm 1.92.7 pins task-pipeline 1.114.0). Branch
`pin/task-pipeline-1.129.0` is superseded and may be deleted.

## Previous: 2026-12-01 B-383 C2: the render's incidents, their filing on the board, the hand-edit deny

**Objective:** the same unattended run (task cc24fc42): merge #404 after its full gate, then the rest of B-383's C2.
**Done:** #404 (`rules render` writes each passed view as its file's block) squash-merged as `12244a35` after its full
gate (comment on #404 names both runs and the load-caused timeouts). In #405: `rules render` (without `--check`) records
incidents ([lib/rulesincidents.js](../lib/rulesincidents.js), pure: one per view and reason, opened at the first `failed`
with one `ceo.task` in the outbox, closed at the view's next `ok` or its removal from the inventory; stored in
`~/.local/state/rules/incidents.json`, mode 600, under its own lock); `npx sshlg-skills rules incidents [--file] [--json]`
lists them and, with `--file`, files the outbox through `fabric-mcp` ([lib/rulesboard.js](../lib/rulesboard.js)) to the
one Project `com.directory` lists for `ceo.task`, keyed by the event id (its own command, so no fixture or check files a
real task); the `PreToolUse` hook denies an Edit, MultiEdit or Write that touches the `SSHLG:RULES:VIEW` span
([lib/rulesdeny.js](../lib/rulesdeny.js)), listed in `test/remedies_test.js`'s deny-site table. **Checks run:** full
`npm test` on `036fa7a9`: 189 suites pass, 3929 fixtures counted; the only failure was the DOCMAP number, set from that
count in the next commit (the diff after it is this entry, the backlog row and that number). **Open:** the scheduled
`render` then `incidents --file` on each machine and the hub release that ships `rules select`, `inventory`, `render` and
`incidents` (installed check on both machines, operator in the session); B-364, B-381 (human gate, question e3f6084f),
B-368, B-369 after 2026-12-03. **Next task:** B-383's installed check: cut the hub release through the house release
path with the operator, then run `rules render --check` on both machines and record each machine's version.

## Previous: 2026-11-30 B-383 C2: `rules render` writes each passed view as its file's block

**Objective:** the same unattended run (task cc24fc42), the next task the entries below name: the render's write.
**Done:** `npx sshlg-skills rules render` (without `--check`) checks the snapshot, then writes each `global-file` view
that passed through `lib/ruleswrite.js` (recovery, then the write). Wiring it showed the write protocol replaced the whole
file, while intake decision 3 makes a global file's view a block: a render would have overwritten the owner's
`~/.claude/CLAUDE.md`. Block mode added: the managed block `SSHLG:RULES:VIEW` (registered in `lib/blocks.js`) is spliced
in, every byte outside it kept; hash, generation and hand-edit reads are the block's; a file the owner changed during the
render is never overwritten. `rules inventory` and `render --check` read the view as its block. Fixtures: 40 in
`test/ruleswrite_test.js`, 18 in `test/rulescheck_test.js`; README, help and CLI golden updated. PR #404, branch
`agent/b383-render-write`, not merged. **Checks run:** the changed suites and their neighbours on this Mac (ruleswrite 40,
rulescheck 18, blocks 18, blockwriter 38, CLI golden 63, apply 21, rulesinventory 19, rulesselect 19, rules_export 8). The
full `npm test` did NOT run: in the worktree `git submodule update --init` hung cloning `skills/sheleg-design` twice, so
`protocol_test.js` and `validate.py` stop on members that are not checked out. The PR has no hosted checks (nightly
policy). The IP gate passes on the change's own text; it flags the B-383 row's older text (the etalon target of the
inventory), already on public `main` since #401, recorded for review. **Open:** the full gate on #404, then B-383's
incidents (`ceo.task` per view and reason) and the PreToolUse deny for the block's span; the hub release that ships
`rules select`, `inventory` and `render` (operator in the session); B-364, B-381 (human gate: npm 2FA, question
e3f6084f), B-368, B-369 after 2026-12-03. **Next task:** in a worktree with every submodule checked out, full `npm test`
on the head of #404 (exit code and SHA in a PR comment), squash-merge it when green, then B-383 incidents.

## Previous: 2026-11-30 B-383 C2: the staged write protocol for one rule view

**Objective:** the same unattended run (task cc24fc42), the next task the entry below names: B-383's staged write.
**Done:** `lib/ruleswrite.js`: the spec's C2 "Write protocol" for one view under `<view>.lock` (exclusive create, a
dead holder's lock taken over): the generation test per home (`superseded-run`), the old view backed up through
`protect()`, `<view>.new` and `<sidecar>.new` with fsync carrying the generation id, `render-receipt/1` `pending` (mode
600), the two renames, `ok`; recovery by hash at the start of a run; the reader's rule (equal generation ids, else
`incoherent`). 28 fixtures in `test/ruleswrite_test.js`; one write path (`lib/atomicwrite.js` `stage` and `promote` after `protect()`; the lock and receipts in `lib/rulesstate.js`, the pack's own state); `rules inventory` reads each viewed file's coherence, among them a kill after each of steps 1 to 5 that the next run
recovers; DOCMAP 185 suites, 3870 fixtures. No CLI yet: `render` arrives with the candidate check. **Checks run:** full
`npm test` on this Mac on the PR head, its exit code and SHA in the PR comment. **Open:** B-383's candidate check and
`render --check`, incidents, the hand-edit deny; B-364, B-381 (human gate: npm 2FA, question e3f6084f), B-368, B-369
after 2026-12-03. **Next task:** B-383 candidate check and `rules render [--check]` driving `lib/ruleswrite.js` per
view (exit 0, 1 after a byte of a view changes, 3 on overflow, conflict, undeliverable or a mixed-side record), then the
release that ships `rules select`, `rules inventory` and `render`.

## Previous: 2026-11-30 B-383 C2: the inventory and `rules inventory`

**Objective:** the same unattended run (task cc24fc42), the next task the entry below names: B-383's inventory.
**Done:** `lib/rulesinventory.js`, pure: the targets a space's render serves (one global file per installed runtime on
the space's side; one etalon per live `template-repo/1` repository, only on that organisation's side), matched against
`views.json` (`rules-views/1`): a target with no entry `omitted` (`no-view`), an entry with no target
`removed-from-inventory`, an entry on another side refused as a crossing; Studio spaces and the copy registry `omitted`
with the intake's reason until studio-agent and fabric-agents-database agree a shape; the session combinations (runtimes
x projects of the side x roles of the side's records), each a valid `rules select` combination. `npx sshlg-skills rules
inventory` (`rules-inventory/1`, exit 0, 1 anything omitted or refused, 2 usage) writes nothing; 19 fixtures in
`test/rulesinventory_test.js`; README, help, CLI golden; DOCMAP 184 suites, 3842 fixtures. **Checks run:** full `npm test` on this Mac on the PR head,
its exit code and SHA in the PR comment. **Open:** B-383's staged write protocol through `protect()`; B-364, B-381
(human gate: npm 2FA, question e3f6084f), B-368, B-369 after 2026-12-03. **Next task:** B-383 staged write (C2 "Write
protocol": per-view lock, generation test, staged view and sidecar, `render-receipt/1`, recovery by hash), then the
release that ships `rules select` and `rules inventory`.

## Previous: 2026-11-30 B-383 C2: effective selection and `rules select`

**Objective:** the same unattended run (task cc24fc42), the next task the entry below names: B-383 C2.
**Done:** `lib/rulesselect.js`, pure: the `active` records of the session's side whose every scope dimension holds the
session's value, a record validly narrowed by another selected one dropped (C4: same topic, strictly smaller scope),
and the C2 delivery route per record (`global-file`, `pinned-section`, `path-scoped-file`, `codex-prompt-hook` per the
[intake decision](evidence/specs/2026-11-28-m2-rules-intake.md), `role-etalon`, `topic-hook`, `undeliverable`);
`npx sshlg-skills rules select --home <path> --side --runtime --machine --space [--project] [--role] [--org-space]
[--json]` (`rules-select/1`, exit 0, 1 undeliverable or a refused record, 2 usage), writes nothing; 19 fixtures in
`test/rulesselect_test.js`; README, help, CLI golden. PR #400. **Checks run:** full `npm test` on this Mac on the PR
head, its exit code and SHA in the PR comment (183 suites, 3822 fixtures). **Open:** B-383's inventory (C2 targets,
`views.json`, combinations) and the staged write protocol through `protect()`; B-364, B-381 (human gate: npm 2FA,
question e3f6084f), B-368, B-369 after 2026-12-03. **Next task:** B-383 inventory, then the staged write, then the
release that ships `rules select`.

## Previous: 2026-11-30 1.96.0 released and installed on this Mac; the feedback line reaches Claude Code

**Objective:** the same unattended run (task cc24fc42), the next task the entry below names: release B-394 and B-383's
first part, then update this Mac so `~/.claude/CLAUDE.md` gets the feedback line. **Done:** release PR #398
squash-merged as `a16a9e61` after `npm test` exit 0 on its head `6af84fd4` on the Mac Studio clone; annotated tag
`v1.96.0` (tag object `004848ad`) pushed with `scripts/tag.sh`. The update waited on disk (the sentry wants more than
14 GB free, 13 GB at 18:00 UTC); at 18:15 UTC with 18 GB free, from a checkout of `v1.96.0` with its submodules,
`env -u CLAUDE_CONFIG_DIR node bin/sshlg-skills.js update` ran 34 of 34 steps, exit 1, PARTIAL: Claude Code's 11
plugins verified (native transaction receipt under `~/.sshlg-skills/claude-pinned/`), Codex 6 at the pin and 3
deferred (super-ux 0.67.1 against 0.69.1, task-pipeline 1.114.0 against 1.120.0, sheleg-design 1.67.1 against 1.68.0;
two `codex` processes live, so no hand move, B-364). `grep -c feedback-protocol ~/.claude/CLAUDE.md` answers 1: B-394's
fix refreshed the PROTOCOL region on the live file, and B-392 part (a) now reaches Claude Code sessions. **Checks
run:** the update above and the grep; `python3 test/validate.py` on this entry. **Open:** B-383 C2 and the staged
write, B-364, B-381 (human gate: npm 2FA, question e3f6084f), B-368, B-369 after 2026-12-03. **Next task:** B-383 C2
(inventory and selection) per fabric-workspace's M2 spec, due 2026-12-02.

## Previous: 2026-11-30 B-383 first part landed: `rule/1` records, the YAML subset, `rules export`

**Objective:** the same unattended run (task cc24fc42), the next task the entry below names: land PR #394.
**Done:** `main` (with 1.95.0 and B-393) merged into `feat/b383-rule-records`; `lib/rulerecords.js` (the strict YAML
subset, `rule/1` and `home.yaml` guards, 31 fixtures) and `npx sshlg-skills rules export --home <path> [--json]`
(`lib/rules-export.js`, 8 fixtures), README, help and CLI golden; DOCMAP 182 suites, 3802 fixtures. B-394 landed first as PR #397 (`ea5d860b`, the
1.55.x refusal paragraph joins the PROTOCOL region's known lines; Studio `npm test` exit 0 on `a09d5497`, 180 suites,
3762 fixtures). **Checks run:** `npm test` on the PR head on the Mac Studio clone (hosted Actions locked for
billing), its exit code and SHA in the PR comment. **Open:** B-383 C2 and the staged write, B-364, B-381 (human gate:
npm 2FA, question e3f6084f), B-368, B-369 after 2026-12-03. **Next task:** release 1.95.1 (B-394 and B-383's first
part) and update this Mac, so `~/.claude/CLAUDE.md` gets the feedback line; then B-383 C2 (inventory and selection).

## Previous: 2026-11-30 B-381 npm publish without GitHub: four tags verified, waiting on an npm token that bypasses 2FA

**Objective:** Fabric CEO order (board request 6019fe62, the owner's rule of 2026-11-29 "independence from GitHub"):
publish the unpublished hub versions to npm without Actions, so Mac Studio spaces reach parity through
`npx --yes sshlg-skills@latest update` (studio-agent, STU-476). **Done:** on a clean Mac Studio clone
(`~/DATA/_worktrees/sshlg-skills-npm-1130` there) the tags v1.92.9 (`4ed7d5ff`), v1.93.0 (`d7047786`), v1.94.0
(`d908eca8`) and v1.95.0 (`d5c73ea3`, = `main`) each passed `python3 test/validate.py` and `npm test`, exit 0
(176, 178, 180 and 180 suites). `npm pack` there gave shasums `845b4491…` (equal to the B-381 record), `3caefe43…`,
`a87eb595…`, `2cd08fad…`; each tarball's launcher answers its own version and pins super-ux 0.69.1 and task-pipeline
1.120.0. The tarballs were copied to this Mac (`~/DATA/_worktrees/sshlg-skills-npm-1130/tgz`, shasums re-read equal).
**Blocked:** `npm whoami` with the vault slot answers ssheleg, but `npm publish` answers EOTP: the slot's token does not
bypass 2FA; a web 2FA approval expired unanswered. The Fabric CEO ruled (question 2373890b): one owner step, a granular
token with *Bypass two-factor authentication*, not a code per publish. Asked as Fabric question e3f6084f and through the
communicator. 1.92.8 is not published: 1.92.9 supersedes it. **Checks run:** the two gates above on Studio, `npm pack`,
the tarball smoke run, `npm view sshlg-skills version` = 1.92.7 after the attempts. **Next task, on this Mac, once the
slot is replaced:** from `~/DATA/_worktrees/sshlg-skills-npm-1130` (its `npmrc` holds only the variable's name), run
`use_secret.py run --vault-only --env prod sshlg-skills NPM_TOKEN -- npm publish ./tgz/sshlg-skills-<v>.tgz --access public
--userconfig ./npmrc` for 1.92.9, 1.93.0, 1.94.0, 1.95.0 in that order (`./` prefix: without it npm reads `tgz/…` as a
GitHub shorthand), then `npm view sshlg-skills@<v> version` for each, `npx --yes sshlg-skills@latest update`, close
B-381, tell the Fabric CEO on thread 459f2002 (studio-agent is another business; the CEO relays). Meanwhile Studio spaces
take the same pins with `npx --yes github:ssheleg/sshlg-skills#v1.95.0 update`.

## Previous: 2026-11-30 1.95.0 tagged and installed; B-393 fixed (a profile home's linked CLAUDE.md)

**Objective:** Fabric's board supervisor resumed task cc24fc42 (no person in the session) at the open steps the entry
below names. **Done:** `npm test` exit 0 on the release head `a78274f2` (180 suites, 3760 fixtures, run alone 13:56 to
14:11 UTC; PR comment 7280981054); PR #393 squash-merged as `d5c73ea3`; annotated tag `v1.95.0` pushed at `d5c73ea3`
(the hosted `release` run fails with every job stepless, as for 1.92.9 to 1.94.0); this Mac updated from the tagged
checkout with `env -u CLAUDE_CONFIG_DIR node bin/sshlg-skills.js update` (exit 1, PARTIAL: Claude Code's 11 plugins
verified, Codex 6 at the pin and 3 deferred while its app runs). B-393 fixed on branch `fix/b393-symlinked-claude-home`
(PR #395): `lib/blockwriter.js` `linked()` follows only a profile home's link to the default home's instruction file.
**Found:** B-394: the update refreshed the routing block in Codex, Gemini and Pi (each carries `feedback-protocol` once)
but left `~/.claude/CLAUDE.md`'s PROTOCOL region stale, naming lines outside it, so Claude Code sessions do not yet
read the feedback line or the em dash rule. **Checks run:** `node test/blockwriter_test.js` (38), `python3
test/validate.py` exit 0; `npm test` on the PR head, its exit code and SHA in the PR comment. **Open:** B-394; PR #394
(B-383 first part, draft, `992c3dd5`) needs `main` merged, a full `npm test` and its own entry; B-364 (the Codex app
ran at 14:00 UTC), B-381 (human gate: npm 2FA), B-368, B-369 members after 2026-12-03. **Next task:** land PR #394,
then B-394 (it blocks the feedback line reaching Claude Code), then B-383 C2 (inventory and selection).

## Previous: 2026-11-30 release 1.95.0 (the feedback line, English documentation wave 1)

**Objective:** Fabric's board supervisor resumed task cc24fc42 (no person in the session) at the next task the entry
below names: release 1.95.0 carrying B-392 part (a) and PR #374. **Done:** on branch `release/1.95.0` from `main`
`dab3b653`: package 1.95.0 and the CHANGELOG entry for PRs #392 and #374; the release PR is squash-merged on local
checks (`npm test` on its head, exit code and SHA in the PR comment), annotated tag `v1.95.0` pushed at the merge
commit, this Mac updated from the tagged checkout with `env -u CLAUDE_CONFIG_DIR node bin/sshlg-skills.js update`.
**Open:** B-392 part (b) and B-383 (M2-02, due 2026-12-02); B-393; B-364 (the Codex app ran at 12:50 UTC), B-381
(human gate: npm 2FA), B-368, B-369 members after 2026-12-03. **Next task:** B-383 (M2-02): the `rule/1` schema and the
YAML subset parser as a pure module with fixtures.

## Previous: 2026-11-30 two stranded PRs landed: module 2 rows (B-383 to B-391) and the feedback line (B-392)

**Objective:** Fabric's board supervisor resumed task cc24fc42 (no person in the session). B-364 still waits (the Codex
app ran at 12:00 UTC), so the run took four PRs left open since 2026-11-27/28 while GitHub Actions was locked.
**Done:** PR #375 (fabric-workspace request 343d8a19, module 2 rows and the
[intake decisions](evidence/specs/2026-11-28-m2-rules-intake.md)) and PR #377 (request 4e606012, M13-06a: one
protocol line naming fabric-workspace `knowledge/feedback-protocol.md`) cherry-picked onto `main` `4613e6d5` on branch
`docs/m2-m13-intake-renumbered`. Their ids collided: they filed B-379 to B-388 while `main` took B-379 to B-382 for
other rows, so they moved by four: M2-02 to M2-12 are now B-383 to B-391 and M13-06a is B-392 (rows, spec and test
comment renamed). **Decisions:** PR #373 (the ST-18 answer to DEC-0199 against contract PR #365 `a7f5909d`) closed as
superseded: the B-368 row and the inventory's section *Bound to the contract's shape (2026-11-27)* on `main` carry
the later binding, built in 1.93.0; its branch archived under `refs/archive/2026-11-30/`. PR #374 (English docs, wave
1, order 72185b98, board request 448b47fa) merged in the same run: `main` merged into its branch without
conflicts, `python3 tools/lang/cyrillic_scan.py check .` exit 0, `npm test` exit 0 on `f956644f` (180 suites, 3760
fixtures; the two suites its PR named red pass). The W0-7 run of 2026-11-28 (request a9fae523) left its finding on an
unmerged branch with no PR (`docs/w0-7-rules-contradictions-studio`, `00396037`): `blocks install --agent claude` refuses
in a Switchboard isolated home (`lib/blocks.js:78` still reads a symlinked `CLAUDE.md` as `UNSUPPORTED`); filed here
as B-393, the branch archived. **Checks run:** `node test/protocol_test.js` (24), `node
test/router_compaction_test.js` (8), `python3 test/doc_refs.py` exit 0, `python3 test/validate.py` exit 0; `npm
test` on the PR head, its exit code and SHA in the PR comment. **Open:** B-393; the feedback line reaches sessions only after
the next hub release (1.95.0) and `update`; B-383 (M2-02, due 2026-12-02) is the first build row; B-364, B-381 (human
gate: npm 2FA), B-368, B-369 members after 2026-12-03. **Next task:** release 1.95.0 carrying B-392 (release PR,
`scripts/tag.sh v1.95.0 --push`, update this Mac, read `~/.claude/CLAUDE.md` for `knowledge/feedback-protocol.md`);
then B-383 (M2-02) starting with the `rule/1` schema and the YAML subset parser as a pure module with fixtures.

## Previous: 2026-11-30 release 1.94.0 (`audit runner`: load, probes, grade, Kimi)

**Objective:** Fabric's board supervisor resumed task cc24fc42 (no person in the session) at the next task the entry
below names: the B-373 release candidate's first part. **Done:** on branch `release/1.94.0` from `main` `3365aad2`:
package 1.94.0 and the CHANGELOG entry for PRs #386 to #389. PR #390 squash-merged as `d908eca8` (`npm test` exit 0 on
`83404ff7`, 180 suites, 3759 fixtures; PR comment 7277150955); annotated tag `v1.94.0` pushed at `d908eca8`; this Mac
updated from the tagged checkout with `env -u CLAUDE_CONFIG_DIR node bin/sshlg-skills.js update` (exit 1, PARTIAL only
for Codex: Claude Code's 11 plugins verified, Codex 6 at the pin and 3 deferred while its app runs); readback:
`version` 1.94.0, `audit runner claude-code` exit 0. **Checks run:** `npm test` on the release PR head. **Open:**
B-364 (Codex plugins to pins), B-381 (npm publish needs the owner's 2FA web approval: a human gate), B-368 (contract
PR for `runner`), B-369 members after 2026-12-03, the runner matrix's model calls (SD-ADP-06, fabric-agent-adapter).
**Next task:** B-364 when no Codex process runs (one ran at 11:10 UTC), else B-374 (the family description total) or a
B-372 intake row.

## Previous: 2026-11-30 B-376 closed: Kimi's routing block read from both its files, the opt-out named

**Objective:** the same unattended run, the next task the entry below names (B-376). **Done:** PR #388 (B-371 trigger
half and the Kimi reader) squash-merged as `ca8da9e1` on local checks (`npm test` exit 0 on `ce5fb272`, 180 suites,
3757 fixtures; PR comment 7275944589). On branch `feat/b376-kimi-block`, `audit runner kimi` reads both files Kimi
Code reads for instructions (`<KIMI_CODE_HOME or ~/.kimi-code>/AGENTS.md`, `~/.agents/AGENTS.md`) by the block's own
`SSHLG:ROUTERS:BEGIN` marker and the `SSHLG:ROUTERS:OPTOUT` line; on this Mac it answers `opted-out`, not red.
**Decision:** no Kimi-only routing target: this machine's shared entry carries the operator's opt-out line (the
2026-10-17 Kimi budget decision), and writing a block to `~/.kimi-code/AGENTS.md` would get round it; B-376 closed.
**Checks run:** `node test/runnercheck_test.js` (23 checks); `npm test` on the PR head, its exit code and SHA in the
PR comment. **Open:** the matrix sending the probes through each runner's model and calling `audit runner`
(SD-ADP-06, fabric-agent-adapter); B-364 (Codex app running, 13 GB free at 10:15 UTC), B-381 (human gate: npm 2FA),
B-368, B-369 members after 2026-12-03. **Next task:** the B-373 release candidate's first part: a release PR for
1.94.0 carrying `audit runner` (load, probes, grade, Kimi reader) through the local-check route, then `scripts/tag.sh
v1.94.0 --push`; npm publish still waits on B-381.

## Previous: 2026-11-30 B-371 Kimi Code reader: `audit runner kimi` reads its skills

**Objective:** the same unattended run, the next task the entry below names. **Done:** on branch
`feat/b371-kimi-reader`, the `audit skills` walker reads Kimi Code's skill roots the way Kimi Code 2.1.1's own source
discovers them (`@moonshot-ai/kimi-code` `dist/main.mjs` `userRoots`, `projectRoots`): `<KIMI_CODE_HOME or
~/.kimi-code>/skills` and `~/.agents/skills`, and with `--project`, `.kimi-code/skills` and `.agents/skills` at the
Git root ([lib/cli-audit.js](../lib/cli-audit.js) `kimiCopies`). Plugins, `--skills-dir` and configured extra dirs are
named as not read. `audit runner kimi` on this Mac: `loaded`, every member (was `not-read`); the routing block stays
`foreign-symlink`. Found on the way (B-376): Kimi Code also reads its own `~/.kimi-code/AGENTS.md` before
`~/.agents/AGENTS.md`, a possible Kimi-only target for the block. **Checks run:** `node test/runnercheck_test.js` (21
checks, 4 new); `npm test` on the PR head, its exit code and SHA in the PR comment. **Open:** the matrix sending the
probes through each runner's model and calling `audit runner` (SD-ADP-06, fabric-agent-adapter); B-376's Kimi-only
target; B-364 (Codex app running, 13 GB free at 10:15 UTC), B-381 (human gate: npm 2FA), B-368, B-369 members after
2026-12-03. **Next task:** B-376: decide and build the Kimi-only routing target (`~/.kimi-code/AGENTS.md`) in
`lib/instruction-targets.js` with its backup path, three-run idempotence and fixtures; then a release carrying `audit
runner` (B-373 candidate due 2026-12-08).

## Previous: 2026-11-30 B-371 trigger half: `audit runner <id> --probes | --grade`

**Objective:** Fabric's board supervisor resumed task cc24fc42 (no person in the session) at the next task the entry
below names: the trigger half of B-371. **Done:** on branch `feat/b371-trigger-probes` from `main` `35c9919d`,
`npx sshlg-skills audit runner <id> --probes [--json]` (`runner-probes/1`, [lib/runnerprobes.js](../lib/runnerprobes.js),
wired in [lib/cli-audit.js](../lib/cli-audit.js)) prints one probe per family skill: a trigger phrase from the skill's
own `SKILL.md` description at the pin (after its `Triggers` label, never a refusal phrase; otherwise its `Use when`
clause). `--grade <answers.json>` reads `runner-answers/1` (`{runner, answers:[{id, loaded:[...]}]}`) and answers
`runner-trigger/1`: exit 0 routed, 1 misrouted or silent, 3 not all answered, 2 a file for another runner or shape.
At the pins: 39 probes, 36 from quoted phrases, 3 from `Use when` clauses (task-pipeline's evidence-docs, agent-sync,
sheleg-design), none missing. Help, README and the CLI golden follow. **Checks run:** `node
test/runnerprobes_test.js` (16 checks), `node test/runnercheck_test.js` (17); `npm test` on the PR head, its exit code
and SHA in the PR comment. **Open:** sending the probes through each runner's model is the matrix's (SD-ADP-06); a
Kimi skills reader; B-364 (Codex app running at 10:15 UTC, 13 GB free), B-381 (human gate: npm 2FA), B-368, B-369
members after 2026-12-03. **Next task:** a Kimi Code skills reader for `audit skills` and `audit runner kimi`
(where Kimi Code reads skills, with fixtures), so Kimi stops reading `not-read` before 2026-12-07.

## Previous: 2026-11-30 B-371 load half: `audit runner <id>`

**Objective:** Fabric's board supervisor resumed task cc24fc42 (no person in the session) at the next task the entry
below names: B-371, the per-runner load and trigger check runnable from the matrix. **Done:** on branch
`feat/b371-runner-check` from `main` `d5374a71`, `npx sshlg-skills audit runner <id> [--json]` (`runner-check/1`,
[lib/runnercheck.js](../lib/runnercheck.js), wired in [lib/cli-audit.js](../lib/cli-audit.js)): every member's
`skillNames` against the copies the `audit skills` walker reads for that runner; exit 0 `loaded` (or `absent-by-design`
for a Codex session with an isolated `CODEX_HOME`), 1 `missing`, 3 `not-read`. Help text, README and the CLI golden
follow. On this Mac: claude-code, hermes and pi `loaded`; codex `missing` telegram-dev and xr-dev, with super-ux,
task-pipeline and sheleg-design behind their pins (B-364); kimi `not-read` (no reader yet; its `~/.agents/AGENTS.md`
is a foreign symlink, B-376). B-375 closed: task-pipeline answered on thread 182754fe that the opt-out phrases ship in
`v1.120.0`, the pin since 1.92.9; `git grep` at the pinned gitlink finds all six. **Checks run:** `node test/runnercheck_test.js` (17 checks); `npm test` on the PR head,
its exit code and SHA in the PR comment. **Open:** the trigger half (each member's trigger sentence through the
runner's model, run by the matrix); a Kimi skills reader; B-364, B-381 (human gate: npm 2FA), B-368, B-369
members after 2026-12-03. **Decision:** the matrix's invocation shape could not be asked: the board refused both a new
thread to fabric-agent-adapter and a message on the iteration thread 93e9c6d3 (`not_authorized`: ssheleg and
PassionCode.ai are kept apart). The interface the matrix reads is therefore this command's exit code and `--json`, as
the README states. **Next task:** the trigger half without waiting: `audit runner <id> --probes` prints one probe per
member (a trigger phrase from its own `SKILL.md` description) and `--grade <answers.json>` grades which skill each
answer loaded; then a Kimi skills reader.

## Previous: 2026-11-30 B-369 first step: the family's report write points

**Objective:** Fabric's board supervisor resumed task cc24fc42 (no person in the session); the entry below left B-369 or
B-371 by the board's order, and B-369's first step is dated today. **Done:** on branch `docs/b369-report-points` from
`main` `d7047786`, [the report write points](evidence/specs/2026-11-30-b369-report-write-points.md): nine places where a
pinned member writes a report file (task-pipeline six, super-ux one, seo-aeo-audit two), each commit-addressed; the
places that are not write points; the call shape each member owes once `artifacts.record` exists. Sent to task-pipeline
and super-ux on the board (thread a32db889); the board refused seo-aeo-audit (another business). Release 1.93.0 below:
tagged, npm publish still waits on B-381. **Checks run:** `npm test` on the PR head, its exit code and SHA in the PR
comment. **Open:** B-364, B-375, B-381 (human gate: npm 2FA), B-368 (contract PR #365), B-369 members after
2026-12-03. **Next task:** B-371, the per-runner load and trigger check runnable from the matrix (Claude Code, Codex,
Hermes due 2026-12-02), in a worktree from merged `main`.

## Previous: 2026-11-30 release 1.93.0 (`audit skills`, `digest`, the stale digest)

**Objective:** Fabric's board supervisor resumed task cc24fc42 (no person in the session); release what the entry below
merged. **Done:** PR #384 (B-378 last part) merged as `c1a5d6fb` on local checks (`npm test` exit 0 on `102cda00`, 178
suites, 3719 fixtures; PR comment 7273589629). On branch `release/1.93.0`: package 1.93.0, the CHANGELOG entry, and
B-382 closed (Fabric task 2783e720: the `labelled_secrets` B-250 property test skips the scanner's accepted residue and
asserts the trade on its own fixture). **Checks run:** `npm test` on the release PR head, its exit code and SHA in the
PR comment. **Open:** B-364 (Codex app-server still running at 08:52 UTC, 16 GB free), B-375, B-381 (npm publish needs
the owner's 2FA web approval: a human gate), B-368 (contract PR #365 for `runner`, due 2026-12-03). **Next task:** after
the release PR merges, `scripts/tag.sh v1.93.0 --push` from a clean checkout of merged main, then `env -u
CLAUDE_CONFIG_DIR node bin/sshlg-skills.js update` on this Mac and a readback; then B-369 or B-371 by the board's order.

## Previous: 2026-11-30 B-378 closed: a stale finding cites the pin digest

**Objective:** Fabric's board supervisor resumed task cc24fc42 (no person in the session) at the next task the entry
below names. **Done:** on branch `feat/b368-stale-digest` from `main` `007ff0d2`, `audit skills` puts the pin's
`skill-digest/1` values beside a `stale` hint, in the finding's evidence as `pinned` (`plugin`, `version`, `installed`,
`pluginDigest`, `skillDigest`, one entry per runner); the hint keeps the contract's closed item. The walker reads the
digests from [claude-plugin-pins.json](../claude-plugin-pins.json) through `memberDigests`, the same values `npx
sshlg-skills digest` prints; the text report prints a `pin:` line. 8 fixtures in
[test/skillsaudit_test.js](../test/skillsaudit_test.js); [spec section](evidence/specs/2026-11-26-st18-skills-audit-inventory.md#built-the-pin-digest-in-a-stale-finding-2026-11-30).
B-378 closed; B-368 stays open for its release and the contract's PR #365. **Checks run:** `node
test/skillsaudit_test.js` (40 checks); `audit skills` on this Mac shows Codex's super-ux 0.67.1 copies with the digests
`digest super-ux` prints; `npm test` on the PR head, its exit code in the PR comment. **Open:** B-364, B-375, B-381 as
below; Fabric task 2783e720 (the `labelled_secrets` flake). **Next task:** a release PR for 1.93.0 (`audit skills`,
`digest`, the stale digest) through the local-check route, then `scripts/tag.sh v1.93.0 --push`.

## Previous: 2026-11-30 B-368 and B-378 merged on local checks (PR #378, #379)

**Objective:** Fabric's board supervisor resumed task cc24fc42 after the 08:00 UTC recheck of the billing lock (no
person in the session). **Done:** hosted Actions are still locked (scheduled `validate` 46345273196, 2026-11-30 03:09
UTC, "account is locked due to a billing issue"), and `main` `96b8f999` (#381) added the rule
[Merging while hosted CI is unavailable](../CONTRIBUTING.md#merging-while-hosted-ci-is-unavailable): local checks on
the PR head, recorded in the PR, merge pinned with `--match-head-commit`. This supersedes the 2026-11-28 decision
below to wait for hosted `validate`. PR #378 (B-368, `audit skills`): `origin/main` merged in (HANDOFF and backlog
conflicts), `npm test` exit 0 on head `3a269f3d` (177 suites, 3641 fixtures), squash-merged as `a1fb7a6c`. PR #379
(B-378, `digest`): `origin/main` `a1fb7a6c` merged in (DOCMAP, HANDOFF, backlog and CLI golden conflicts; golden
re-recorded), DOCMAP's ratchet set to the sum of both PRs' additions (178 suites, 3711 fixtures); its `npm test` and
head SHA are in the PR comment. **Open:** `audit skills` cites the pin digest in a `stale` hint (B-368/B-378 last
part); B-364 (no Codex process, disk above 12 GB: 16 GB free now, Codex app-server running); B-375 (task-pipeline's
answer to 83d4356c); B-381 (npm publish waits on the owner's sign-in or the GitLab lane). **Next task:** in a worktree
from merged `main`, add the pin digest to `audit skills` stale hints with fixtures, then a release PR for 1.93.0
(`audit skills`, `digest`) through the same local-check route; tag with `scripts/tag.sh`.

## Previous: 2026-11-30 task-pipeline 1.120.0 pinned (1.92.9, B-380)

**Objective:** pin task-pipeline 1.120.0 (the cycle guard, W-1 to W-13 in code; one run ledger per run) so
`sshlg-skills update` installs it on the MacBook and the Mac Studio without hosted Actions and without npm. **Done:**
on branch `chore/pin-task-pipeline-1.120.0` the `skills/task-pipeline` gitlink moved from `14a6cf07` (1.114.0) to
`fa142f13` (tag `v1.120.0`); `skills.json` version by hand and commit by `scripts/sync-member-pins.js --write`,
`claude-plugin-pins.json` by `scripts/sync-claude-pins.js --write` (11 match; one new file pinned,
`references/cycle-guard.md`), the README row, the CLI golden (`SSHLG_GOLDEN_WRITE=1 node test/cli_surface_golden_test.js`,
61 cases), `ctx-04.06.json` (`python3 test/audit_regressions/ctx-04.06.py --emit`), package 1.92.9, the CHANGELOG entry
and the closed row B-380 (lease taken with `agent_sync.py acquire B-380`, released after the edit). **Checks run:** on
the Mac Studio, on the PR head: `python3 test/validate.py` and `npm test`; their exit codes and the head SHA are in the
PR comment (hosted CI is off since 2026-11-29 and the PR has no required checks). **Prerequisites:** hosted Actions are
locked for billing, so the tag's release run cannot publish; npm keeps `sshlg-skills` 1.92.7 and `task-pipeline-skill`
1.114.0 until the owner gives the npm 2FA web approval (a human gate, not waited on). **Next task:** after merge,
`scripts/tag.sh v1.92.9 --push`, then `env -u CLAUDE_CONFIG_DIR node bin/sshlg-skills.js update` from a clean checkout of
merged main on each host and a readback of `~/.claude/plugins/cache/task-pipeline/task-pipeline/`; then the B-368 task
below.

## Previous: 2026-11-28 B-378: skill-digest/1 from the pins, with Claude Code's runtime state excluded

**Objective:** Fabric's board supervisor resumed task cc24fc42 twice today. The first run ported the contract's
DEC-0204 `skill-digest/1` (reply 0e28c9f1, vectors at `bcd30b99`) and found that the folder route over Claude Code's
plugin cache never equals the pin: Claude Code writes `.in_use/<pid>` into every used plugin version, skill scripts
leave `__pycache__/*.pyc`, and a version marked for removal carries `.orphaned_at` (request 6418d31f, thread
5ab6b6a2). The second run took the contract's answer. **Done:**
[lib/skilldigest.js](../lib/skilldigest.js) ports `src/skill-digest.ts` at fabric-agent-contract `711929e2`
(DEC-0206, reply 93a0a793): any `__pycache__` segment for both kinds, and at a plugin's root only the `.in_use` folder
and the `.orphaned_at` file, are excluded; a host-specific list was refused by the contract. `npx sshlg-skills digest
[<member>] [--json]` prints the plugin and per-skill digests from [claude-plugin-pins.json](../claude-plugin-pins.json).
[test/skilldigest_test.js](../test/skilldigest_test.js) runs the 37 vendored vectors
([test/fixtures/contract/skill-digest.json](../test/fixtures/contract/skill-digest.json), unchanged from `711929e2`)
through both routes, plus a fixture that adds Claude Code's state to an installed copy and reads the printed digest.
Measured on this Mac: all 11 members in the default home's Claude Code cache give the pinned digest by the folder route
(make-skill, agent-sync and task-pipeline did not before). Branch `feat/b378-skill-digest` (PR #379), main 1.92.8
merged into it. **Decision:** PR #378 and #379 still wait for hosted `validate`: "missing or billing-locked CI is not
passing CI" (the operator's machine rules), and no recorded operator order lets the local suite stand in for these two
PRs (the 1.92.8 entry below cites one for its own PR without a source). **Not done:** GitHub Actions is billing-locked
(run 46167064201, 2026-11-28 16:47 UTC, "account is locked due to a billing issue"); B-364 waits for free disk above
12 GB (read 11 GB). **Checks run:** `node test/skilldigest_test.js` (67 checks); `python3 test/validate.py` exit 0 (11 skills, 11 submodules, materialized at their pins); `npm test` with main 1.92.8 merged: every one of 177 suites green, the run failing only on DOCMAP's stated ratchet (176 suites, 3606 fixtures) against the measured 177 and 3676, so the ratchet was raised to the measured figures and `npm test` re-run: exit 0, `PASS: 177 checks green (validate.py + 11 python + 134 node suites)`, 3676 fixtures; the folder route over the 11 installed plugin caches against `memberDigests` of the pins (11 match). **Next task:** when the billing lock lifts, merge PR #378
(B-368) first, then merge main into this branch (both touch the usage block, `lib/cli-flags.js` and the CLI golden:
regenerate it with `SSHLG_GOLDEN_WRITE=1 node test/cli_surface_golden_test.js`), full `npm test`, raise DOCMAP's
ratchet, merge; then let `audit skills` add the pin digest to a `stale` hint's evidence. The B-368 entries of
2026-11-28 live on `feat/b368-audit-skills` until that PR merges.

## Previous: 2026-11-28 super-ux 0.69.1 pinned (1.92.8, B-379)

**Objective:** pin super-ux 0.69.1 (AT-17 "no devaluation in public text", the owner's rule of 2026-11-28, Fabric board
request 976e4a2f) so `sshlg-skills update` installs it. **Done:** on branch `chore/pin-super-ux-0.69.1` the
`skills/super-ux` gitlink moved from `e10cb7a` (0.68.0) to `ad65da1` (tag `v0.69.1`); `skills.json` version by hand and
commit by `scripts/sync-member-pins.js --write`, `claude-plugin-pins.json` by `scripts/sync-claude-pins.js --write`
(11 match), the README row, the CLI golden (`SSHLG_GOLDEN_WRITE=1 node test/cli_surface_golden_test.js`, 61 cases),
`ctx-04.06.json` (`python3 test/audit_regressions/ctx-04.06.py --emit`), package 1.92.8, the CHANGELOG entry and the
closed row B-379 (lease taken with `agent_sync.py acquire B-379`). **Checks run:** `python3 test/validate.py` exit 0 (PASS, 11 skills, 11 submodules); `npm test` exit 0 (176 suites, 3606 fixtures, all green); `node scripts/sync-member-pins.js --check` and `node scripts/sync-claude-pins.js --check` exit 0 (11 match); `python3 test/doc_refs.py` exit 0; `python3 test/check_pins.py` read super-ux "ok 0.68.0" before the move because npm still serves 0.68.0 (the member's publish run is blocked by the same billing lock).
**Prerequisite:** hosted Actions do not start (the account is locked for billing), so the PR's `validate` cannot run;
the local suite stands in for it, by the operator's order. **Next task:** after merge, `scripts/tag.sh v1.92.8 --push`
(the release run fails on the billing lock, so npm keeps 1.92.7 until billing is restored and the run re-runs), then
`env -u CLAUDE_CONFIG_DIR node bin/sshlg-skills.js update` from the merged checkout; then the B-368 task below.

## Previous: 2026-11-28 B-368 second cut: `audit skills` reads Pi and Hermes too

**Objective:** the previous entry's next step that does not wait on CI (a second Fabric board supervisor run for the
refactor task, no person in the session). **Done:** Pi is read from its user roots and, with `--project` in a project Pi
trusts, its project roots (`lib/pi.js` discovery and trust); Hermes from `<HERMES_HOME or ~/.hermes>/skills` walked as
Hermes walks it, named by front matter, minus `skills.disabled` in its `config.yaml` (`hermesDisabled`). New rule: two
different plain directories of one skill in one runner are a `duplicate` (only copies carrying `real` are compared, so
Claude Code and Codex results are unchanged). [Second cut](evidence/specs/2026-11-26-st18-skills-audit-inventory.md#built-second-cut-pi-and-hermes-2026-11-28).
**Decisions:** Hermes `external_dirs`, `create_dir`, plugin and project skills are not read and the runner's note says
so (PS-1), rather than guessing their precedence. **Checks run:** `node test/skillsaudit_test.js` (32);
`node bin/sshlg-skills.js audit skills --json` on the operator machine (claude-code, codex, pi, hermes read, none
degraded; duplicate 8); the full `npm test` result is in the commit's receipt below. **Blocked (human gate, unchanged):**
GitHub Actions is still locked over billing (run 46147269053 on `main`, 2026-11-28 12:58 UTC, not started); Fabric
question da2f2e56. **Next task:** once the billing lock is lifted, mark PR #378 draft and ready again (one `validate`
run) and squash-merge it when green; read the contract's answer to 1b589f2a (B-378, due 2026-12-03); B-364 when free
disk is above 12 GB and no Codex process runs (14 GB free at 14:00 UTC today).

## Previous: 2026-11-28 B-368 first cut: `audit skills` reads Claude Code and Codex, read-only

**Objective:** the previous entry's next task (Fabric board supervisor run for the refactor task, no person in the
session). **Done:** `npx sshlg-skills audit skills [--json] [--project <dir>] [--days 60] [--full]`: the pure decision
module `lib/skillsaudit.js` (21 fixtures in `test/skillsaudit_test.js`, no `HOME`), the walker `lib/cli-audit.js`, the
flag table entry, the usage line, README and the CLI golden. The `skills` array is the contract's `project-setup/1`
item exactly (PR #365 head `6e7c5c5a` took the `runner` per hint and `maxItems: 16` this hub asked for). Codex is read
from its plugin cache and `skills` folder, skipping plugins `config.toml` disables; on this machine it shows super-ux
and sheleg-design behind their pins (8 stale, B-364). Hermes and Pi are named in `degraded` as not read. [Built section](evidence/specs/2026-11-26-st18-skills-audit-inventory.md#built-first-cut-2026-11-28).
B-378: the contract answered 026a47d7 (reply de611df5): it has no skill digest algorithm and asks this hub to propose
one; proposed as `skill-digest/1` (request 1b589f2a, due 2026-12-03, Fabric wait b0fb3e6f). **Decisions:** `expected` left out (no project manifest read here); `shadowed.other` names the hiding copy.
**Checks run:** `node test/skillsaudit_test.js` (21), `test/cli_help_test.js` (78), `test/cli_surface_golden_test.js`
(62, fixture re-recorded for the new usage line), `test/cli_unknown_flag_test.js` (52), `test/conflicts_test.js` (21);
`node bin/sshlg-skills.js audit skills --json` on the operator machine (609 skills across Claude Code and Codex,
parsed as JSON). The full suite is
the PR's `validate` (this worktree has no materialized submodules; disk 9.8 GB free). **Blocked (human gate):** GitHub Actions started no job on PR #378 (run 46145255524, 2026-11-28 12:33 UTC: "your
account is locked due to a billing issue"), and `main` requires `validate`; billing-blocked CI is not passing CI, so
the PR is not merged. Asked of the owner as Fabric question da2f2e56 (payment, https://github.com/settings/billing).
Instead the full `npm test` ran locally on this branch with submodules materialized: `PASS: 177 checks green
(validate.py + 11 python + 134 node suites)`, exit 0, 3630 fixtures (DOCMAP ratchet moved 176/3606 to 177/3630).
**Next task:** once the billing lock is lifted, mark PR #378 draft and ready again (one `validate` run under the
nightly-CI policy) and squash-merge it when green; then Hermes and Pi in the audit (B-368, due
2026-12-03); read the contract's answer to 1b589f2a (B-378); B-364 when free disk is above 12 GB.

## Previous: 2026-11-27 B-368: the ST-18 shape answered to the contract

**Objective:** Fabric's wait supervisor resumed this project for fabric-agent-contract's request 7a893a3d (thread
1580e344, due 2026-12-02): do the DEC-0199 hint kinds suffice for ST-18, and what is the audit report called. **Done:**
answered as reply fbd93666 and the wait 3a37ee79 cleared. The draft finding is bound to the contract's
`project-setup/1` skills item (PR #365 at `a7f5909d`): [spec section](evidence/specs/2026-11-26-st18-skills-audit-inventory.md#bound-to-the-contracts-shape-2026-11-27).
**Decisions:** the report is `skills-audit/1` on stdout from `npx sshlg-skills audit skills --json [--project <root>]`,
no file by default; `stale.latest` is the hub's pin. **Open:** the contract's answer on an optional `runner` per hint
(fallback: Claude Code's reading fills the view). The request's responder slot reads absent at generation 2; the
answer was sent as a participant reply because the request asked questions and the waiter named this reply as the
item. **Checks run:** `python3 test/doc_refs.py` (exit 0); `python3 test/validate.py` here fails only on the checks that need materialized submodules (not checked out in this worktree, disk at 6.9 GB), so the full suite is the PR's `validate`. **Next task:** build the
read-only `audit skills` command with a pure decision module and fixtures (B-368, due 2026-12-03); read the
contract's answers to fbd93666 and 026a47d7 (B-378); B-364 when free disk is above 12 GB.

## Previous: 2026-11-26 B-368's first step: what the launcher already reports, and a draft finding

**Objective:** the previous entry's next task, in the same board supervisor run. **Done:** B-378's question asked on
fabric-agent-contract's board (request 026a47d7, thread 5ab6b6a2, due 2026-11-30 12:00 UTC; Fabric wait 1dd2a5e5).
B-368's first step written: [inventory and finding draft](evidence/specs/2026-11-26-st18-skills-audit-inventory.md),
read by running `toolkit`, `conflicts`, `hosts` and `visibility` without writing flags. Two corrections to the B-368
row: the hub has no `doctor` command, and use is read from `skillUsage`, not transcripts. B-376's README half: `README.md:25` now agrees with the host table and `lib/instruction-targets.js:106` (Kimi reads `~/.agents/AGENTS.md`); its other half stays with B-371. **Checks run:**
`python3 test/validate.py`, `test/doc_refs.py` (exit 0) and `test/cli_surface_golden_test.js` (61 cases) on these
branches (docs only; the full suite is each PR's `validate`). **Next task:** on
2026-11-28 read ST-08's `project-manifest/1` and bind the draft to it, then build the read-only audit (B-368, due
2026-12-03); read the contract's answer to 026a47d7 for B-378; when free disk is above 12 GB and no Codex process runs,
move Codex's super-ux and sheleg-design to their pins (B-364).

## Previous: 2026-11-26 B-370 closed: the contract and Fabric answered; B-377 and B-378 filed

**Objective:** the previous entry's next task (board supervisor run, no person in the session). **Done:** both remaining
B-370 reads answered on the owners' boards before their deadline: fabric-agent-contract (reply 4e376b6c to fc18e456,
read at its `main` `0ee980f1`) and fabric (reply 4baf27e0 to 6c40aa4f, read at `dda1ed640`). Each mismatch is a row
in [backlog](evidence/backlog.md): B-377 (agent-stack's two-door canon and the contract's `compact-mcp-search/1`
describe the `search` answer with different fields; a request to agent-stack), B-378 (the contract's device baseline
names a skill by digest only, the hub pins by version; with B-368). Notes added to B-371 (Pi is a Fabric console only;
an isolated `CODEX_HOME` session reads neither the block nor the plugins, by design) and B-376 (Fabric confirms the
Kimi block is the hub's to deliver). No-mismatch reads: DEC-0182 cites agent-stack 0.33, the pin is 0.33.4 and cites
DEC-0182 back; the contract's agent-sync versions sit below the 1.23.7 pin. B-370 closed; closing message on the ST-05
thread 93e9c6d3. **Not done:** Codex's super-ux 0.67.1 and sheleg-design 1.67.1 (B-364): free disk read 8.6 GB, below
the sentry's 12 GB line, so no install ran. **Checks run:** `python3 test/validate.py` on this branch (docs only; the
full suite is the PR's `validate`). **Next task:** B-368 (ST-18, the skills audit, due 2026-12-03), starting with
B-378's question to the contract; when free disk is above 12 GB and no Codex process runs, move Codex's super-ux and
sheleg-design to their pins as B-364 records.

## Previous: 2026-11-26 sheleg-design 1.68.0 confirmed in Claude Code; B-370 findings posted to the ST-05 thread

**Objective:** the previous entry's next task (board supervisor run, no person in the session). **Install:** the nightly
job installed sheleg-design 1.68.0 in Claude Code's default home at 2026-11-26 03:41 UTC (`installed_plugins.json`;
cache `~/.claude/plugins/cache/sheleg-design-skill/sheleg-design/1.68.0`); super-ux reads 0.68.0. Codex still reads
super-ux 0.67.1 and sheleg-design 1.67.1: the same run deferred them (`DEFERRED_ACTIVE_GENERATION_SAFETY`, receipt
`~/.sshlg-skills/codex-deferred/6aaec11f….json`), B-364's cause again. `pgrep -x codex` found none, but the hand move
of B-364's earlier runs was not made: the disk sentry refuses installs below 12 GB free (9.3 GB). The other seven Codex
plugins read their pins. **Done:** B-370's findings so far (pins, Pi, B-375, B-376, adapter) posted to the ST-05 thread
93e9c6d3 as message 78de6bc8. The two reads owned by other projects were asked on their boards, both due
2026-11-27 12:00 UTC: fabric-agent-contract (request fc18e456, the contract's family claims) and fabric (request
6c40aa4f, the runner catalogue, CO-220). Both projects showed no live responder. **Checks run:** none beyond reading
the install state; docs only. **Next task:** read the answers to fc18e456 and 6c40aa4f (or their silence after the
deadline), turn each mismatch into a row or a request, post the closing B-370 message to 93e9c6d3 and close B-370;
when free disk is above 12 GB and no Codex process runs, move Codex's super-ux and sheleg-design to their pins as
B-364 records; then B-368 (ST-18, due 2026-12-03).

## Previous: 2026-11-25 B-370 third and fourth reads (routing block, adapter); B-375 and B-376 filed

**Objective:** the previous entry's next task (board supervisor run, no person in the session). **Install:**
sheleg-design 1.68.0 is still not installed (`~/.claude/plugins/cache/sheleg-design-skill/sheleg-design/` holds 1.67.1 as
newest; Codex's cache too); no update was run: the disk sentry refuses installs below 12 GB free (10.3 GB) and the load
average read 57. The nightly job (04:41 local, 2026-11-26) stays the wait. **Done:** B-370's third read: `node
bin/sshlg-skills.js routers` reads every managed target `unchanged`; every router's refusal phrases searched in its
member's `SKILL.md` files at the pinned commit: two gaps filed, B-375 (task-pipeline's evidence-docs lacks "no docs" and
«на словах», project-audit lacks "no diagnosis") and B-376 (Kimi Code gets no block here: `~/.agents/AGENTS.md` is a
local symlink; `README.md:25` and `README.md:603` disagree on Kimi's target). Fourth read: fabric-agent-adapter 0.96.0's
family names all resolve; no finding. **Checks run:** `python3 test/validate.py` in a worktree without submodules: the
only failures are the unmaterialized-submodule ones; the full suite is the PR's `validate`. **Next task:** confirm
sheleg-design 1.68.0 after the nightly job; then B-370's last reads (the contract's family claims and the runner list
against Fabric's runner catalogue) through those projects' boards, and B-370's findings posted to the ST-05 thread by
2026-11-27.

## Previous: 2026-11-25 1.92.7 shipped; Claude install half done (sheleg-design waits for the nightly job)

**Objective:** the previous entry's next task. **Done:** PR #365's required `validate` ran on `ready_for_review` (run
45657109659: `validate`, `windows`, `self-tests-a`, `self-tests-b` green), squash-merged as `8aa4d3c8`;
`scripts/tag.sh v1.92.7 --push` printed `TAG_PUSHED` (tag object `d26e9aca`); release run 45659385470 success;
`npm view sshlg-skills version` reads 1.92.7. Lease B-370 released; branch `pin/ui-mechanics-1.92.7` and its worktree
removed. **Installed, partly:** `CLAUDE_CONFIG_DIR="$HOME/.claude" npx --yes sshlg-skills@latest update` at load
average 50 to 75 from other sessions: the first run's native transaction for super-ux ended `uncertain` (the Claude
command outran its limit); the second run took it as B-361 recovery and read `super-ux: payload equals pin e10cb7a`,
then refused the native transaction before execution (`claude --version` did not exit cleanly). So
`installed_plugins.json` reads super-ux 0.68.0 and sheleg-design still 1.67.1 in Claude Code's default home; Codex was
not reached. **Wait:** the nightly job (`~/.sshlg-skills/schedule.json`, launchd `me.sshlg.skills.update`, 04:41
local) runs the same `update`; the next run reads `installed_plugins.json` for sheleg-design 1.68.0 and, if it is not
there, runs the update once at normal load. **Not done:** the Fabric claim was not released and no Observatory
checkpoint was written after 11:31 UTC: both MCP servers disconnected mid-session and have no CLI write route.
**Next task:** confirm sheleg-design 1.68.0 in Claude and Codex; then B-370's remaining reads (the routing block
against the members' descriptions, the family claims in the adapter and the contract; due 2026-11-27).

## Previous: 2026-11-25 super-ux 0.68.0 and sheleg-design 1.68.0 pinned (1.92.7)

**Objective:** the open refactor task on the Fabric board (board supervisor run, no person in the session): the queue's
first ready work. **Done:** PR #353 (rows B-368 to B-373) had `main` merged in (no force-push), its required `validate`
ran on the `ready_for_review` event (run 45607329402: `validate`, `windows`, `self-tests-a`, `self-tests-b` green; a
`workflow_dispatch` run does not count for the ruleset) and was squash-merged as `31e871a3`. B-370's first check,
`python3 test/check_pins.py`, read two pins BEHIND: super-ux 0.67.1 against 0.68.0 (`v0.68.0` at `e10cb7a`) and
sheleg-design 1.67.1 against 1.68.0 (`v1.68.0` at `4c0accc`); this branch moves both submodules, `skills.json`, the
README rows, `claude-plugin-pins.json` (`scripts/sync-member-pins.js --write`, `scripts/sync-claude-pins.js --write`:
11 match), the CLI golden and `ctx-04.06.json`, package 1.92.7. **Found, not touched:** the worktree
`_worktrees/hub-ui-mechanics-pins` (branch `chore/pins-ui-mechanics-2026-11-23`, never pushed) holds the same two pins
uncommitted, last written 2026-11-23 06:17; this release supersedes it, and its owner removes it. B-370's second finding (no Pi in `skills.json`'s host list)
is recorded on its row for B-371. **Checks run:** before the CHANGELOG entry, `npm test` failed only on the missing
CHANGELOG entry (`version mismatch`); after it, `test/validate.py` PASS, `test/triggers_test.js` OK (83),
`test/cli_help_test.js` PASS (76). The full local run did not finish: the machine ran at load average 50 to 75 from
other sessions, two runs were stopped by the 30-minute limit, and a golden rewrite under that load recorded timeouts
(`status: null`), so it was discarded and the fixture written right after the pin move kept. The full suite is the
PR's `validate` run. **Next task:** after merge, `scripts/tag.sh v1.92.7 --push`, watch the release run,
`CLAUDE_CONFIG_DIR="$HOME/.claude" npx --yes sshlg-skills@latest update`; then B-370's remaining reads (due 2026-11-27).

## Previous: 2026-11-25 PassionCode 1.0 iteration rows landed (B-368 to B-373)

**Objective:** the open refactor task on the Fabric board (board supervisor run, no person in the session): the board
queue's first ready task. **Found:** PR #353 (the six ST rows of board request 2d0a58f9, docs only) open since
2026-11-23 and never merged, while `main` had already filed B-374 past its ids. **Done:** `origin/main` (`ba05fb43`)
merged into the PR branch (no force-push); conflicts only in this file and the backlog: rows ordered B-367, B-368 to
B-373, B-374; open tally 25 (main's 19 plus the six). The entry below keeps the PR's own text; its last line about
B-346 is stale (B-346 closed 2026-11-23, agent-stack 0.33.4). **Checks run:** `npm test` on the merged branch.
**Next task:** B-370 (ST-05, this hub's read-only audit findings, due 2026-11-27); then B-368 (ST-18, due 2026-12-03).

## Previous: 2026-11-23 PassionCode 1.0 iteration rows filed (B-368 to B-373; ST-18, ST-12, ST-05, ST-16, ST-23, ST-27)

**Objective:** Fabric board request 2d0a58f9 (thread 93e9c6d3, fabric-workspace relaying DEC-0126, the owner's words of
2026-11-23 08:47 UTC): one backlog row per ST of this hub with its first date and what is deferred, answered by
2026-11-25 18:00 UTC (amendment A-4). Unattended dispatch run, no board tools on this machine; the answer is the run's
result, which Fabric posts in the thread. **Done:** six rows in [backlog](evidence/backlog.md): B-368 (ST-18 skills
audit, due 2026-12-03, first 2026-11-24), B-369 (ST-12 report skills record `artifact/1`, due 2026-12-05, first
2026-11-30), B-370 (ST-05 audit findings, 2026-11-27), B-371 (ST-16 runner check, pulls B-362's runner part forward to
2026-12-07), B-372 (ST-23 defects, until 2026-12-07), B-373 (ST-27 family candidate, 2026-12-08). B-367 was already
taken by PR ssheleg/sshlg-skills#351 (another session), so this run's ids start at B-368. **Deferred past 1.0:** cleanup
the audit performs itself (1.0 is read-only), the audit on hosts beyond Claude Code, Codex, Hermes and Pi.
**Checks run:** `npm test` (176 checks green, submodules checked out). **Next task:** B-370 (ST-05 findings, due
2026-11-27) and B-368's first step on 2026-11-24; B-346 still waits on agent-stack `v0.33.4`.

## Previous: 2026-11-25 1.92.6 shipped and installed (B-367)

**Objective:** Fabric wait 3a3b56c2 from webpilot (board thread 6caea09e, request 08206413): merge PR #351 and release
the hub with it, so webpilot can read `src/secrets/local.ts` for BL-266. **Done:** #351 rebased onto `fd611062`, local
`npm test` `PASS: 176 checks green` (3606 fixtures), one CI run on the frozen head (45587667521: `validate`, `windows`,
`self-tests-a`, `self-tests-b` green), squash-merged as `51f71b3b`; `scripts/tag.sh v1.92.6 --push` printed
`TAG_PUSHED` (tag object `ee28743b`); release run 45588683971 success; `npm view sshlg-skills version` reads 1.92.6.
**Installed:** `CLAUDE_CONFIG_DIR="$HOME/.claude" npx --yes sshlg-skills@latest update`: `33 of 33 steps, all green`,
Codex nine plugins `already at it`. The installed `~/.sshlg-skills/runtime/hooks/pre-tool-use.js` lets a `sed` of
webpilot's `src/secrets/local.ts` through and still denies a `cat` of a `.json` under `src/secrets/`. webpilot answered
on the thread, the wait cleared as arrived. **Note:** the rebase of the PR branch was pushed with
`--force-with-lease` pinned to the old head `0a355c74`. **Next task:** the board queue's first ready task.

## Previous: 2026-11-25 1.92.6: the content-read guard lets source code under `secrets/` be read (B-367)

**Objective:** Fabric board request 08206413 from webpilot (BL-266), unattended run, no person in the session:
webpilot's `src/secrets/local.ts` and `test/secrets/local.test.ts` (code and tests, no key) were refused by the
PreToolUse content-read guard, so its one red nightly test could not be read. **Done:** `secretsFolder` in
`lib/secretreaders.js` lifts the `secrets/` folder rule for `.js`, `.jsx`, `.ts`, `.tsx`, `.mjs`, `.cjs`, `.mts`,
`.cts` and `.py`; key-file names, other extensions under `secrets/`, the agentgateway key folder and a recursive
search of a `secrets/` folder stay refused. **Decision:** an extension list rather than a `git ls-files` probe or a
per-repository allowlist (the guard stays pure; see [B-367](evidence/backlog.md)). **Checks run:** `node
test/secret_readers_test.js` OK (181 checks; webpilot's two Read cases red on the previous code); `npm test` PASS (176
suites, 3606 fixtures, 11 members; DOCMAP's fixture ratchet moved from 3590). **2026-11-25 (Fabric wait supervisor resumed this
session for webpilot's wait 3a3b56c2):** the branch rebased onto `main` at `fd611062` (conflicts only in this file and
the backlog), cut as release 1.92.6 in the same PR (package version, CHANGELOG). **Next task:** after merge,
`scripts/tag.sh v1.92.6 --push`, watch the release run, `npx --yes sshlg-skills@latest update`, answer webpilot on
board thread 6caea09e with the version; then the board queue's first ready task.

## Previous: 2026-11-25 1.92.5 shipped and installed (agent-sync 1.23.7)

**Objective:** the open refactor task on the Fabric board (board supervisor run, no person in the session): the previous
entry's next task, the hub release carrying the agent-sync 1.23.7 pin. **Done:** PR #361 marked ready for review (the
repository's CI runs only on `ready_for_review`, nightly and manual), its `validate`, `windows`, `self-tests-a` and
`self-tests-b` green (run 45572895865), squash-merged as `55fa8787`; `scripts/tag.sh v1.92.5 --push` printed
`TAG_PUSHED` (tag object `cd84dc8d`); release run 45573815563 success; `npm view sshlg-skills version` reads 1.92.5.
The superseded wip branch `fix/b344-agent-sync-1.23.7` is archived at `refs/archive/2026-11-25/fix/b344-agent-sync-1.23.7`
and deleted. **Installed:** `npx --yes sshlg-skills@latest update` from launcher `1.92.5-e0eae16997fe` ran 33 of 33
steps, `PARTIAL`: Claude Code's default home has agent-sync 1.23.7 and seo-aeo-audit 0.33.0 (`installed_plugins.json`);
Codex deferred four plugins (`DEFERRED_ACTIVE_GENERATION_SAFETY`). `pgrep -x codex` found no process, so the four were
moved by hand as in [B-364](evidence/backlog.md) (config backed up under
`~/.sshlg-skills/backups/codex-config-2026-11-25T0820Z/`); `codex plugin list` then reads all nine family plugins at
their pins (task-pipeline 1.114.0, agent-sync 1.23.7, seo-aeo-audit 0.33.0, agent-stack 0.33.4, make-skill 0.33.6,
sheleg-design 1.67.1, sheleg-dev 0.16.4, super-ux 0.67.1, web3d-dev 0.2.8). An update run from a Switchboard isolated
home refuses the `visibility` and `domains` steps (ownership is the default profile's) and ends `PARTIAL`; run it with
`env -u CLAUDE_CONFIG_DIR` or `CLAUDE_CONFIG_DIR="$HOME/.claude"`. A follow-up board run read it back from launcher 1.92.5
with `CLAUDE_CONFIG_DIR="$HOME/.claude"`: `33 of 33 steps, all green`, agent-sync `payload equals pin 0e9eb5f`, Codex nine
plugins `already at it`. No `refs/agent-sync/leases/B-344` remains on origin. **Checks
run:** `npm test` on the release branch: `PASS: 176 checks green`. **Next task:** the board queue's first ready task.

## Previous: 2026-11-25 agent-sync 1.23.7 pinned (1.92.5); B-344 closed

**Objective:** the open refactor task on the Fabric board (resumed by the board supervisor, no person in the session):
B-344, the two wrong template lines in `docs/AGENT_SYNC.md`. **Found:** agent-sync `v1.23.7` tagged at `0e9eb5f`
(ssheleg/agent-sync#52, #53, #54) and npm `@ssheleg/agent-sync` reads 1.23.7; hub 1.92.4 was already tagged and on npm,
so the earlier wip branch `fix/b344-agent-sync-1.23.7` (based on 1.92.3, gitlink at a PR head) is superseded by this
one, cut from `main` at `92d586b0`. **Done:** submodule at `0e9eb5f`, `skills.json`, the README row and
`claude-plugin-pins.json` at 1.23.7 (`scripts/sync-member-pins.js --write` and `scripts/sync-claude-pins.js --write`:
11 match), `docs/AGENT_SYNC.md` regenerated with `agent_sync.py setup` (both lines read back), the CLI golden and
`ctx-04.06.json` re-emitted, package 1.92.5, B-344 closed (open tally 19). **Checks run:** `npm test` on this branch
with the submodules materialized. **Next task:** after merge, `scripts/tag.sh v1.92.5 --push`, watch the release run,
`npx --yes sshlg-skills@latest update`, then the board queue's first ready task.

## Previous: 2026-11-25 seo-aeo-audit 0.33.0 pinned (1.92.4)

**Objective:** CEO order (thread `fe70b7d7`, message `d51292fd`; Studio session 54): release seo-aeo-audit 0.33.0
(Google's ranking hub and generative AI controls) and pin it here. **Found and done in the member:** PR
ssheleg/seo-aeo-audit#72 squash-merged as `9649d47` after one fix commit (the v0.33.0 run stamp sat inside the
v0.32.5 stamp's bold, so the member's run-stamp negative self-test could not plant); its required checks `validate` and
`House skill audit` ran once on the frozen head (run 45524897479, success); `scripts/release-member.js
~/DATA/seo-aeo-audit v0.33.0 --push` printed `TAG_PUSHED` (tag object `630c409`, suite exit 0); release run
45526234604 success (validate, House skill audit, release, publish); `npm view @ssheleg/seo-aeo-audit version` reads
0.33.0. **Here:** submodule at `9649d47`, `skills.json` and the README row at 0.33.0, `scripts/sync-member-pins.js
--write` (11 commits match staged gitlinks), `scripts/sync-claude-pins.js --write` (11 pins match), `ctx-04.06.json`
re-emitted, the CLI golden fixture rewritten, package 1.92.4. **Checks run:** `npm test` on this branch with the
submodules materialized. **Next task:** after merge, `scripts/tag.sh v1.92.4 --push`, watch the release run, confirm
`npx --yes sshlg-skills@latest list` shows seo-aeo-audit v0.33.0; studio-agent then runs
`npx --yes sshlg-skills@latest update` on the MacBook.

## Previous: 2026-11-23 1.92.1 shipped and installed (agent-stack 0.33.4)

**Objective:** the open refactor task on the Fabric board: the previous entry's next task, the hub release carrying the
agent-stack 0.33.4 pin. **Done:** #354 merged (`1f5d0727`, CI `validate`, `windows`, `self-tests-a`, `self-tests-b`
green); release PR #355 merged (`c05f1157`, same four checks green); `scripts/tag.sh v1.92.1 --push` printed
`TAG_PUSHED` for `c05f1157`; release run 45262603255 succeeded (`release`, `publish`); `npm view sshlg-skills version`
reads 1.92.1. **Installed:** `npx --yes sshlg-skills@latest update` ran 33 of 33 steps, result `PARTIAL`: Claude Code's
agent-stack plugin is at 0.33.4 (`installed_plugins.json`, the installed agent-harness SKILL.md carries «аудит
системного промпта агента»); Codex deferred agent-stack (`DEFERRED_ACTIVE_GENERATION_SAFETY`, native catalog 0.33.3,
receipt under `~/.sshlg-skills/codex-deferred/`, its watcher printed by the update), the class [B-364](evidence/backlog.md)
tracks. A new Claude session loads the new listing. **Checks run:** `npm test` on both trees: `PASS: 176 checks green`.
**Next task:** the board queue's first ready task.

## Previous: 2026-11-23 agent-stack 0.33.4 pinned; B-346 closed («аудит агента» routes by its two phrases)

**Objective:** the open refactor task on the Fabric board (resumed after the 18:00 wait; the run moved to another
account mid-way when its first account reached its limit, Observatory handoffs `handoff:4cad1103d8faa0f9` and `handoff:739d530eec3d8a13`): the previous
entry's next task. **Found:** agent-stack PR ssheleg/agent-stack#76 merged (`841bd00`), tag `v0.33.4`, its release run
green and npm `@ssheleg/agent-stack` at 0.33.4 (`latest`). **Done:** B-346: the submodule, `skills.json`, the README row
and `claude-plugin-pins.json` (`scripts/sync-claude-pins.js --write`) pin 0.33.4; `lib/triggers.js` drops both `PENDING`
entries and the bare «аудит агента» from the agent-harness route. **Checks run:** `npm test` on this branch: `PASS: 176 checks green` (3590 fixtures, 11 pinned members). The
agent-stack description swap lifts the family description total from 11446 to 11469; the rise is recorded in
`docs/DOCMAP.md` and [B-374](evidence/backlog.md) wins it back. **Not released:** the pin reaches installs with the next hub release (version bump, CHANGELOG, `scripts/tag.sh`).
**Next task:** cut that hub release, then the board queue's first ready task.

## Previous: 2026-11-23 Codex's task-pipeline plugin moved to its pin 1.111.0 (B-364); B-346 still waits on agent-stack

**Objective:** the open refactor task on the Fabric board (resumed by the board supervisor after the 09:00 wait, no person
in the session): the previous entry's next task. **Found:** PR ssheleg/agent-stack#76 (B-162) is still open
(`mergeStateStatus` BLOCKED) and agent-stack's newest tag is still `v0.33.3`, so B-346 waits. `codex plugin list` showed
task-pipeline at 1.109.0 against its pin 1.111.0 (the 1.92.0 `update` had deferred it) and every other family plugin at
its pin. **Done:** `pgrep -x codex` found no Codex process, so task-pipeline was moved by hand as on 2026-11-22 (config
backed up first; commands in [B-364](evidence/backlog.md)); `refreshCodexPlugins` from `lib/cli-codex.js` then read
`9 already at it in the native catalog, 0 deferred, 0 failed: overall current`. B-364 stays open for its cause.
**Not touched:** the worktree `_worktrees/hub-ui-mechanics-pins` (uncommitted super-ux and sheleg-design pins) and PR
ssheleg/sshlg-skills#351 (B-367) belong to another session. **Checks run:** `npm test` on this branch (result in the PR).
**Next task:** B-346 once agent-stack tags `v0.33.4`: pin it, delete the two `PENDING` entries in `lib/triggers.js` and
the bare «аудит агента» from the agent-harness route.

## Previous: 2026-11-22 backlog rows read as released after 1.92.0; B-346 still waits on agent-stack's publication

**Objective:** the open refactor task on the Fabric board (resumed by the board supervisor, no person in the session):
the previous entry's next task. **Found:** PR ssheleg/agent-stack#76 (B-162) is still open (`mergeStateStatus`
BLOCKED, no checks reported) and agent-stack's newest tag is `v0.33.3`; its last comment leaves the merge and tag
`v0.33.4` to a session with the operator, because a tag publishes. So B-346 waits. **Done:** the backlog said B-331,
B-334 and B-358 "ship with the next release" or are "not released" although 1.92.0 (`ea729685`) carries them; their
status cells now name the release, and B-364 records that the 1.92.0 `update` deferred Codex's task-pipeline plugin
again. **Asked:** a Fabric effect request (publication) for agent-stack PR #76 and tag `v0.33.4`; the first answer
is a refusal by design, the operator now sees it. **Checks run:** `npm test` on this branch PASS (176 suites, 3590 fixtures, 11 members).
**Next task:** B-346 once agent-stack tags `v0.33.4`: pin it, delete the two `PENDING` entries in `lib/triggers.js`
and the bare «аудит агента» from the agent-harness route. Every other open row waits on a person, another project or
a date (B-362's design starts 2026-11-28).

## Previous: 2026-11-22 task-pipeline 1.111.0 pinned; the release carries B-331, B-358, B-334, B-365 (1.92.0)

**Objective:** the owner's two orders of 2026-11-22 relayed by the CEO of Fabric (board requests 94a61249 and
bd16f215): the spec is written by the session's own model and its loop is at hand; tasks for executors are checked.
**Done:** task-pipeline 1.110.0 (PR #181, tag on 478dce5, release run 44985031524 success, npm 1.110.0) and 1.111.0
(PR #182, merged as 2882775) shipped from the member; this change pins `2882775`: `skills.json` and the README by hand,
`claude-plugin-pins.json` by `scripts/sync-claude-pins.js --write --source-root ~/DATA/sshlg-skills`, the CLI golden
fixture by `SSHLG_GOLDEN_WRITE=1`, `ctx-04.06.json` by its `--emit`. The release also carries what main holds unreleased (B-331's flag
checks, B-358's node path, B-334's `schedule --daemon`, #340 to #343; B-365's synced-plugin count, #344 and #346, merged into this branch), which the previous entry named as the release that
pins task-pipeline; hence 1.92.0, not a patch. **Shipped:** PR ssheleg/sshlg-skills#345 squash-merged as `ea729685` (origin/main merged in,
no rebase); tag `v1.92.0` on `ea729685` by `scripts/tag.sh` from a clean checkout with submodules at their pins;
release run 45039161531 success; `npm view sshlg-skills version` reads 1.92.0. `npx --yes sshlg-skills@latest update`
(launcher `1.92.0-a17882e9a6e5`): Claude Code holds `task-pipeline@task-pipeline` 1.111.0 at `28827759`; the installed
`hooks/task-prompt-nudge.sh` prints its note for a prompt with no end result, and `scripts/spec_protocol.py loop`
prints the loop. **Not clean:** `update` ended `PARTIAL`, exit 1: Codex's task-pipeline plugin deferred
(`DEFERRED_ACTIVE_GENERATION_SAFETY`, [B-364](evidence/backlog.md)), its watcher armed. **Checks run:** `npm test` on
the merged branch PASS (176 suites, 3590 fixtures, 11 members); PR checks validate, windows, self-tests-a and -b green.
**Next task:** B-346 once agent-stack tags B-162 (B-366 was closed by the entry below); B-334's close after a Mac
Studio space installs the daemon from this release.

## Previous: 2026-11-22 family hooks run once although Claude Code reads two copies (B-366 closed, measured)

**Objective:** the open refactor task on the Fabric board (resumed by the board supervisor, no person in the session):
the previous entry's next task. **Found:** PR ssheleg/agent-stack#76 (B-162) is still open and agent-stack's newest
tag is `v0.33.3`, so B-346 waits; next was B-366's measurement. **Done:** one headless call with one Bash tool call
(`claude -p "Run the bash command: echo hello-b366. Then reply done." --allowedTools "Bash(echo:*)" --debug-file <f>`
from an empty folder) on Claude Code 2.1.330, in both homes. Default home: the synced `agent-sync~g2` and
`task-pipeline~g2` `hooks.json` are read, then the cache copies; *Registered 34 hooks from 31 plugins*; each family
hook's execution line appears once (session-start.sh, guard.sh, release-gate.sh, renew.sh, gate-observer.sh,
memory-nudge.sh), every one from `plugins/cache/`. Isolated home: synced copies not read, *34 hooks from 25 plugins*,
the same six runs once. The cache wins even where the synced copy is newer (task-pipeline~g2 1.111.0 against the cache copy
at the then pin 1.109.0; 1.92.0 above pins 1.111.0), so the hub pin decides the hook code. B-366 closed with no code, PR ssheleg/sshlg-skills#348. **Decisions:** no pruning and no `doctor`
line: the synced folder belongs to the account and the pinned copy already wins; re-measure when a Claude Code release
changes plugin loading. **Checks run:** `npm test` on the branch PASS (176 suites, 3590 fixtures, 11 members). **Waits:** agent-stack's merge and tag of
B-162 for B-346; a Cursor sign-in for B-276 (the operator's); agent-sync's next release for B-344's close; the Mac
Studio's install of the daemon for B-334's close (after the next release). **Next task:** B-346 once agent-stack tags
B-162; otherwise the 1.92.0 release the entry above holds in flight (its own session); B-364's adapter design with the operator in the session. B-362's design starts 2026-11-28.

## Previous: 2026-11-22 `visibility` counts the plugins the account syncs from claude.ai (B-365); hooks read twice filed (B-366)

**Objective:** the open refactor task on the Fabric board (resumed by the board supervisor, no person in the session):
the previous entry's next task. **Found:** PR ssheleg/agent-stack#76 (B-162) is still open and agent-stack's newest
tag is `v0.33.3`, so B-346 waits; next by the previous entry was B-365. **Done:** the loading rule was measured before
any code (Claude Code 2.1.330, `claude -p ok --debug-file <f>` from an empty folder, default home): a synced plugin
loads from its newest copy (`design~g2` over `design`; data and figma from their only copy), is skipped when an
enabled installed plugin has its name (agent-sync, task-pipeline, make-skill, super-ux, sheleg-design, seo-aeo-audit
came from the cache), and loads when the installed namesake is disabled (figma). `syncedPlugins()` in
`lib/cli-visibility.js` finds the account folder (`<organizationUuid>_<accountUuid>` from `.claude.json`; without
one, the only account folder holding a manifest; with several, none, and the preview says so) and the newest copy of
each plugin; `listingExtras` counts their model-invocable skills in the estimate and the preview names them as the
account's to disable. On the default home the preview prints *data 10, design 7, engineering 10, figma 17,
marketing 8, productivity 4*, the debug log's own `Loaded <n> skills` counts; the estimate moved from 22,461
characters (88 entries) to 42,306 (144). README says it. B-365 closed. **Decisions:** skills only, no commands: none
of the six loaded synced plugins has a `commands/` folder, so counting them would be a guess. PR ssheleg/sshlg-skills#346. The launcher still
writes nothing for synced plugins: their overrides belong to the account. **Seen on the way:** the same debug log
reads agent-sync's and task-pipeline's `hooks.json` twice, from the cache and from the synced `~g2` copy, filed as
[B-366](evidence/backlog.md) (a second channel for two family plugins; whether hooks fire twice is not measured).
**Checks run:** `node test/visibility_synced_test.js` 6 checks, 4 of them fail on the previous code (negative
control); `visibility_listing_test.js` 8 and `visibility_test.js` 29 pass; `npm test` on the branch PASS (176 suites, 3590 fixtures, 11 members; DOCMAP ratchets raised from 175 and 3583).
**Waits:** agent-stack's merge and tag of B-162 for B-346; a Cursor sign-in for B-276 (the operator's); agent-sync's
next release for B-344's close; the Mac Studio's install of the daemon for B-334's close (after the next release).
**Next task:** B-346 once agent-stack tags B-162; otherwise B-366's measurement (one scratch hook counting
`PreToolUse` events with both copies present); then the release that carries B-331, B-358, B-334 and B-365 (with
the operator in the session: the tag publishes); B-364's adapter design with the operator in the session. B-362's
design starts 2026-11-28.

## Previous: 2026-11-22 Claude Code's skill listing re-measured: the isolated home fits, the default home does not (B-336, B-365)

**Objective:** the open refactor task on the Fabric board (resumed by the board supervisor, no person in the session):
the previous entry's next task. **Found:** PR ssheleg/agent-stack#76 (B-162) is still open and its newest tag is
`v0.33.3`, so B-346 waits; the release and B-364's adapter need the operator in the session, so of the open rows with
no outside wait B-336 was taken: its owners' deadline (2026-11-18) had passed and its close is a measurement.
**Done:** measured on Claude Code 2.1.330 with `claude -p ok --debug-file <f>` and a positive control
(`--settings '{"skillListingBudgetFraction":0.001}'`, which prints the size against a 3,000 budget, so the absence of
the warning at the default budget is read, not assumed). Switchboard's isolated home: 100 skills, 27,031 characters,
under 30,000, in a neutral folder and in this repository. The default home: 178 skills, 59,744 characters, over. The
gap is six plugins the default account syncs from claude.ai into `~/.claude/plugins/synced/` (figma, data, marketing,
engineering, design, productivity: 57 skills, 18,406 description characters), outside `enabledPlugins` and outside the
family. `visibility` estimated the default home at 22,461 characters because it does not read that folder: filed as
[B-365](evidence/backlog.md). No code changed. PR ssheleg/sshlg-skills#344. **Decisions:** B-336 stays open (the default home still prints the
over-budget line). The synced plugins were not touched: whether they sync is a setting of the operator's claude.ai
account, and figma is the plugin the global rules name as the Figma MCP route. B-365 was filed rather than fixed in
this run: the estimate's reader and its fixtures are a change of their own, and the run had under an hour.
**Checks run:** the three measurements above (debug files kept outside the repository); `npm test` on the branch
PASS (175 suites, 3583 fixtures, 11 members). **Waits:** agent-stack's merge and tag of B-162 for B-346; a Cursor sign-in for B-276 (the
operator's); agent-sync's next release for B-344's close; the Mac Studio's install of the daemon for B-334's close
(after the next release). **Next task:** B-346 once agent-stack tags B-162; otherwise B-365 (`listingExtras` in
`lib/cli-visibility.js` reads `<claude home>/plugins/synced/*/*/skills`, newest of `<name>` and `<name>~g2`, with
fixtures); then the release that carries B-331, B-358 and B-334 (with the operator in the session: the tag
publishes); B-364's adapter design with the operator in the session. B-362's design starts 2026-11-28.

## Previous: 2026-11-22 `schedule --daemon`: the nightly job for an account with no graphical login (B-334)

**Objective:** the open refactor task on the Fabric board (resumed by the board supervisor, no person in the session):
the previous entry's next task. **Found:** PR ssheleg/agent-stack#76 (B-162) is still open and its newest tag is
`v0.33.3`, so B-346 waits; next by the previous entry was B-334. The job is a LaunchAgent loaded into `gui/<uid>`,
a domain an account that never logs in graphically does not have, so `schedule` read `registered no` there and
`update` advised a login session that never comes. **Done:** `schedule --daemon` prints the same job as a
LaunchDaemon for the account (`daemonFile` in `lib/updatesched.js`: label `me.sshlg.skills.update.<user>`,
`UserName`, `HOME` set outright, the same node, runner and minute as the LaunchAgent), the file on stdout and the
steps on stderr; it writes nothing and asks no scheduler. Once an administrator has loaded it, `schedule` reads
`registered yes (system daemon …)`, `schedule --json` reads `registered: true` and a new last field `daemon`
(`label`, `loaded`; fields only added, still `schedule-status/1`), and `apply` answers state `daemon` in place of
`unreachable`. Without one, the `unreachable` line on macOS now names `schedule --daemon`. The usage text gained two
lines, so `test/fixtures/cli-surface.json` was rewritten with `SSHLG_GOLDEN_WRITE=1` (its diff is those lines); the
README says all of it. PR ssheleg/sshlg-skills#343. **Decisions:** of the row's two routes the LaunchDaemon was taken: the other is a descriptor
for Observatory's space-daemon validator, whose schema is that project's and unread here. The launcher prints and
never installs: `/Library/LaunchDaemons` and `launchctl bootstrap system` take root, and a launcher that runs sudo is
not this one. A `user/<uid>` fallback was not written: whether that domain exists for such an account could not be
measured on this machine. The daemon is asked about only when the login session holds no job, so a machine with a
login pays no extra call. `schedule --revert` and `uninstall` leave the daemon to who installed it, and the README
says so. Not released: a tag publishes to npm, which an unattended run leaves to a session with the operator; the
change ships with the next release. [B-334](evidence/backlog.md) stays open (tally 20) until a Mac Studio space
installs the daemon and its `schedule` reads `registered yes`: loading into the system domain was not measured (no
root here). The worktree `hub-pin-tp-1.110` (branch `chore/pin-task-pipeline-1.110.0`, no commits of its own)
belongs to another run and was left as found. **Checks run:** `node test/updatesched_test.js` 43 cases (2 new);
`node test/cli_config_test.js` 27 checks; `plutil -lint` on the printed file OK; `launchctl print system/<label>`
without root: 0 for a loaded service, 113 for an absent one; `npm test` on the branch PASS (175 suites, 3583 fixtures, 11 members; the first full run refused the stale fixture ratchet in `docs/DOCMAP.md`, 3581, now 3583). **Waits:**
agent-stack's merge and tag of B-162 for B-346; a Cursor sign-in for B-276 (the operator's); agent-sync's next
release for B-344's close; the Mac Studio's install of the daemon for B-334's close (after the next release).
**Next task:** B-346 once agent-stack tags B-162 (re-pin, delete the two `PENDING` entries in `lib/triggers.js`);
otherwise the release that carries B-331, B-358 and B-334 (with the operator in the session: the tag publishes),
which also pins task-pipeline 1.110.0; B-364's adapter design with the operator in the session. B-362's design
starts 2026-11-28.

## Previous: 2026-11-22 Codex's nine family plugins are back at their pins (B-364, the measured state)

**Objective:** the open refactor task on the Fabric board (resumed by the board supervisor, no person in the session):
the previous entry's next task. **Found:** PR ssheleg/agent-stack#76 (B-162) is still open and its newest tag is
`v0.33.3`, so B-346 waits; next by the previous entry was B-364. `codex plugin list --json -m <marketplace>` read all
nine installed plugins behind their pins (task-pipeline 1.102.2 against 1.109.0), and `ps` showed no `codex` process:
the one moment the row asks for. **Done:** with Codex's config backed up under
`~/.sshlg-skills/backups/codex-config-2026-11-22T0450Z/`, each plugin was moved by hand as on 2026-10-27
(`codex plugin marketplace remove`, `add <repo> --ref v<pin>`, `codex plugin add`), with a process check before each.
`refreshAll` from `lib/codexplugins.js` on the live catalog (codex-cli 0.169.0) then read
`9 already at it in the native catalog, 0 deferred: overall current`. No hub code changed. PR ssheleg/sshlg-skills#342. **Decisions:** the nightly
job was not taught to move the plugins. The receipt's admission in `lib/codex-pending.js` asks for a separately
reviewed retirement adapter and names "no timer or process-count bypass"; a native mutation written and merged with
no person reading it is not that review, so the design of that adapter is a task for a session with the operator.
[B-364](evidence/backlog.md) stays open (tally 20) for that cause: the next re-pin defers again while a Codex
session is live. The worktree `hub-pin-tp-1.110` (branch `chore/pin-task-pipeline-1.110.0`, no commits of its own)
belongs to another run and was left as found; when that pin lands, Codex's task-pipeline is one release behind again.
**Checks run:** the readback above; `npm test` on the branch PASS (175 suites, 3581 fixtures, 11 members). **Waits:** agent-stack's merge and
tag of B-162 for B-346; a Cursor sign-in for B-276 (the operator's); agent-sync's next release for B-344's close.
**Next task:** B-346 once agent-stack tags B-162 (re-pin, delete the two `PENDING` entries in `lib/triggers.js`);
otherwise B-334 (a job for an account with no graphical login); B-364's adapter design with the operator in the
session. B-362's design starts 2026-11-28.

## Previous: 2026-11-22 the nightly job prefers a node path that names no version (B-358, the nvm part)

**Objective:** the open refactor task on the Fabric board (resumed by the board supervisor, no person in the session):
the previous entry's next task. **Found:** PR ssheleg/agent-stack#76 (B-162) is still open and its newest tag is
`v0.33.3`, so B-346 waits; B-331's two remainders wait as well; of the open rows with no outside wait, B-358 names a
concrete change. `stableNode` returned the first PATH entry that resolves to the running node; under nvm that is the
version's own folder (`versions/node/v22.3.0/bin`), which `nvm uninstall` deletes, and the job then cannot start,
with no error anywhere. **Done:** `stableNode` in `lib/updatesched.js` takes, among the entries that resolve to the
running node, one whose path names no version (new `versionedPath`), then PATH order; Homebrew's result is unchanged.
When only a versioned path exists, the job keeps it and `schedule`, `install` and `update` print one line naming the
path and the repairing step (`schedule --apply` under the node that stays). `schedule` prints the job's node;
`schedule --json` adds `job.node` and `job.nodeVersioned` (fields only added, still `schedule-status/1`); the README
says both. PR ssheleg/sshlg-skills#341. **Decisions:** a different node is never taken, even an unversioned one: the existing case "a node on PATH
that is another version must not be taken" stays, since the job would then run under a runtime `update` was not run
with. So plain nvm without a `current` link, and Volta, keep a versioned path and get the disclosure, not a silent
switch. Not released: a tag publishes to npm, which an unattended run leaves to a session with the operator; the
change ships with the next release. [B-358](evidence/backlog.md) stays open (tally 20) for the Windows `schtasks`
probe and the shutdown window, which need those hosts. The worktree `hub-pin-tp-1.110` (branch
`chore/pin-task-pipeline-1.110.0`, no commits of its own) belongs to another run and was left as found.
**Checks run:** `node test/updatesched_test.js` 41 cases (3 new; the preference case watched red on the old code);
`node test/cli_config_test.js` 27 checks; `npm test` on the branch PASS (175 suites, 3581 fixtures, 11 members; the first run refused the stale fixture ratchet in `docs/DOCMAP.md`, 3578, now 3581). **Waits:** agent-stack's merge
and tag of B-162 for B-346; a Cursor sign-in for B-276 (the operator's); agent-sync's next release for B-344's close.
**Next task:** B-346 once agent-stack tags B-162 (re-pin, delete the two `PENDING` entries in `lib/triggers.js`);
otherwise B-364 (let the nightly job move Codex's deferred plugins at a moment with no Codex session), then B-334
(a job for an account with no graphical login). B-362's design starts 2026-11-28.

## Previous: 2026-11-22 each install-family command accepts only its own flags (B-331, `parseFlags` split)

**Objective:** the open refactor task on the Fabric board (resumed by the board supervisor, no person in the session):
the previous entry's next task. **Found:** PR ssheleg/agent-stack#76 (B-162) is still open and its newest tag is
`v0.33.3`, so B-346 waits; next by the previous entry was B-331's `parseFlags` split. `install`, `update`,
`uninstall`, `backup`, `wipe` and `routers` share one parser, so each accepted every flag any of them reads:
`wipe --dry-run --agent codex --bump-pins` and `routers --dry-run --all` exited 0, `backup --dry-run` took a real
backup and `wipe --no-claude` wiped Claude's skills too. **Done:** `FAMILY` in `lib/cli-flags.js` names the flags
each of the six reads, and `foreignFamilyFlag` returns the first flag the shared parser knows that the command does
not read; `main()` in `bin/sshlg-skills.js` refuses it with `unknown flag for <command>: <flag>`, that command's own
usage lines and exit 2, before the parser, any child process or any write. A token no family command reads is still
refused by `parseFlags` itself. **Decisions:** a command's set follows what it reads, helpers included, so nothing
that works is refused: `uninstall` and `routers` keep `--agent`, `--no-claude`, `--claude-only` and `--member`
(`scopedRoutingTargets` and the wait plan read them; suites on `main` call `uninstall --agent` and
`routers --agent`), and `update` keeps `--routers` (it hands the answer to the routing refresh `install` runs,
which asks for consent only in install mode). The usage text is unchanged: it does not list `--agent` for
`uninstall` and `routers` or `--member` anywhere, which is a documentation row for a session that changes the usage
fixture (`test/fixtures/cli-surface.json`). Not released: a tag publishes to npm, which an unattended run leaves to
a session with the operator; the change ships with the next release. [B-331](evidence/backlog.md) stays open (tally
20) for the CLI-readiness probe recipe (agent-stack's next release) and enroll's `internal` profile (BN-19).
**Checks run:** `node test/cli_unknown_flag_test.js` 51 cases (6 new: 5 red on the old launcher, one a guard that the previews still run); `npm test` on
the branch PASS (175 suites, 3578 fixtures, 11 members; the documents were written after that run and `python3 test/validate.py` passed on them). **Waits:** agent-stack's merge and tag of B-162 for B-346; a Cursor sign-in for B-276
(the operator's); agent-sync's next release for B-344's close. **Next task:** B-346 once agent-stack tags B-162
(re-pin, delete the two `PENDING` entries in `lib/triggers.js`); otherwise the open rows with no outside wait by
RICE in the backlog (B-331's two remainders both wait: one on agent-stack's release, one on BN-19's design).
B-362's design starts 2026-11-28.

## Previous: 2026-11-22 the launcher refuses a flag a command does not read (B-331, first remainder)

**Objective:** the open refactor task on the Fabric board (resumed by the board supervisor, no person in the session):
the previous entry's next task. **Found:** PR ssheleg/agent-stack#76 (B-162) is still open and unmerged, so B-346
waits; next by the previous entry was B-331's remainder. Fifteen commands looked their flags up by name and never saw
the rest: `list --jsno` printed the human table with exit 0, `visibility --aply` looked like a finished preview.
**Done:** `lib/cli-flags.js` holds the flags each of those commands reads (list, agents, hosts, injectors, conflicts,
toolkit, visibility and its `marks`, domains, pack, materialised, signature, humanizers, hooks, restore, config);
`main()` in `bin/sshlg-skills.js` checks it before the command runs, prints `unknown flag for <command>: <flag>` with
that command's own usage lines and returns 2, with no child process and no write. `schedule`, `settings` and `context`
already refused and now name the argument they refuse. A value keeps the rule the commands already apply (the token
after a valued flag is its value unless it starts with `--`); `config` checks its verb and key only, since a value is
the operator's text. PR ssheleg/sshlg-skills#339. **Decisions:** `hooks recovery`, `rules`, `blocks`, `enroll` and the install family keep their own
parsers (`SELF_PARSING`), and a test fails a command `main()` dispatches on that neither list names. Not released: a
tag publishes to npm, which an unattended run leaves to a session with the operator; the change ships with the next
release. [B-331](evidence/backlog.md) stays open (tally 20) for what is left: `uninstall`, `backup`, `wipe` and
`routers` still accept a flag only another command of the install family reads (shared `parseFlags`), the
CLI-readiness probe recipe (agent-stack's next release) and enroll's `internal` profile (BN-19). **Checks run:**
`node test/cli_unknown_flag_test.js` 45 cases (23 watched red on the old launcher files); `npm test` on the branch
PASS (175 suites, 3578 fixtures, 11 members; the first run refused the stale fixture ratchet in `docs/DOCMAP.md`,
3577, now 3578). **Waits:** agent-stack's merge and tag of B-162 for B-346; a Cursor sign-in for B-276 (the
operator's); agent-sync's next release for B-344's close. **Next task:** B-346 once agent-stack tags B-162 (re-pin,
delete the two `PENDING` entries in `lib/triggers.js`); otherwise B-331's `parseFlags` split (each install-family
command accepts only its own flags), then the open rows with no outside wait by RICE. B-362's design starts
2026-11-28.

## Previous: 2026-11-22 agent-sync's wiring snapshot stops inventing a parent and a credential file (B-344)

**Objective:** the open refactor task on the Fabric board (resumed by the board supervisor, no person in the session):
the previous entry's next task. **Found:** PR ssheleg/agent-stack#76 (B-162) is still open and its newest tag is
`v0.33.3`, so B-346 waits; next by the previous entry was B-344. agent-sync's project on the board lists no capability
and no responder (`com.directory`, 2026-11-22), so the change was made in its repository under its own rules. **Done:** ssheleg/agent-sync#52, squash-merged as `18c0a312`:
`agent_sync.py setup` asks git whether the checkout has a superproject (`in_submodule`); a standalone repository with
no `.env.agent-sync` and no registers now reads "credentials: none read, no `.env.agent-sync` found here" and "This
repository is not a submodule, so no parent holds its ids", and the board's repository page says `none`; a submodule
keeps the old lines. The same PR pins agent-sync's `validate` job to `ubuntu-24.04`: `ubuntu-latest` became Ubuntu
26.04 with no Python 3.9 build, so `setup-python` had failed every nightly run from 2026-11-18 and blocked the PR's
required check (the other ten members' nightly runs of 2026-11-21 read success). **Decisions:** no agent-sync version,
tag or npm release and no hub pin: a tag publishes to npm, which an unattended run leaves to a session with the
operator; the entry sits under `## Unreleased` in agent-sync's changelog. [B-344](evidence/backlog.md) therefore stays
open (tally 20) until the hub pins that release and regenerates `docs/AGENT_SYNC.md`. The required checks were started
by the workflow's own `ready_for_review` trigger (draft, then ready), not by a manual dispatch. **Checks run:**
agent-sync `npm test` PASS (25 suites, each in its own HOME), the two new cases in `test/coordination_test.py` watched
red on the old script, PR checks `validate` and `House skill audit` green; hub `npm test` on this branch (documents
only). **Waits:** agent-stack's merge and tag of B-162 for B-346; a Cursor sign-in for B-276 (the operator's); agent-sync's
next release for B-344's close. **Next task:** B-346 once agent-stack tags B-162 (re-pin, delete the two `PENDING`
entries in `lib/triggers.js`); otherwise B-331's remainder (an unknown flag refused across the launcher). When a
session with the operator releases agent-sync, it pins it here and closes B-344. B-362's design starts 2026-11-28.

## Previous: 2026-11-22 `release-member.js` shows why a member's suite failed (B-363)

**Objective:** the open refactor task on the Fabric board (resumed by the board supervisor, no person in the session):
the previous entry's next task. **Found:** PR ssheleg/agent-stack#76 (B-162) is still open and its newest tag is
`v0.33.3`, so B-346 waits; the open row with no outside wait and the highest priority was B-363. **Done:**
`releaseMember` in `lib/releasewatch.js` no longer reports the last 15 lines of stdout joined with stderr. Its error
lists the lines that name a failure with their stream and line number, keeps each stream's own last 15 lines, and names
the `python3` the suite's PATH resolves. [B-363](evidence/backlog.md) closed, the open tally reads 20. PR
ssheleg/sshlg-skills#337. **Decisions:** not released: a tag publishes to npm, which an unattended run leaves to a
session with the operator; the change ships with the next release. B-364 was not taken: its cause is live Codex
sessions, which this run does not stop. **Checks run:** `node test/release_member_test.js` 14 cases (the new case
watched red on the old code); `npm test` on the branch PASS (174 suites, 3577 fixtures, 11 members; the first run refused the stale fixture ratchet in `docs/DOCMAP.md`, 3574, now 3577). **Waits:** agent-stack's merge and tag of B-162 for B-346; a
Cursor sign-in for B-276 (the operator's). **Next task:** B-346 once agent-stack tags B-162 (re-pin, delete the two
`PENDING` entries in `lib/triggers.js`); otherwise [B-344](evidence/backlog.md) (two wrong template lines in the
generated `docs/AGENT_SYNC.md`, an agent-sync change), then B-331's remainder. B-362's design starts 2026-11-28.

## Previous: 2026-11-21 release 1.91.1 on npm: task-pipeline 1.109.0 pinned and installed

**Objective:** the owner's order of 2026-11-21 (lifted pause, reconciler A-3 step 7: release task-pipeline, update the
local installs, continue the spec protocol). **Done:** task-pipeline 1.109.0 on npm (tag `v1.109.0` on `bd3f50f`,
release run 44912854373); PR ssheleg/sshlg-skills#334 squash-merged as `2b9f29aa` (origin/main merged in first, B-363
and B-364 both kept, open tally 21); tag `v1.91.1` on `2b9f29aa` by `scripts/tag.sh` from a clean checkout with
submodules at their pins; release run 44927907834 success; `npm view sshlg-skills version` reads 1.91.1.
`npx --yes sshlg-skills@latest update` (launcher `1.91.1-c68517b16fb9`, `CLAUDE_CONFIG_DIR` unset): Claude Code holds
`task-pipeline@task-pipeline` 1.109.0 and its payload carries `same_family` in `scripts/spec_protocol.py`; the plain
skills channels took `ssheleg/task-pipeline#bd3f50fa`. **Not clean:** `update` ended `PARTIAL`, exit 1: the nine
Codex native plugins deferred again (`DEFERRED_ACTIVE_GENERATION_SAFETY`), which is [B-364](evidence/backlog.md); the
first attempt hit npm's 404 on the fresh tarball and passed once the registry served it. A session reload loads the new
plugin. Merged branches archived under `refs/archive/2026-11-21/` and deleted. **Checks run:** `npm test` PASS (174
suites) on the merge; PR checks green. **Next task:** B-346 once agent-stack tags B-162; otherwise the open rows with no
outside wait, by RICE in the backlog.

## Previous: 2026-11-21 `wait-v4` read back from release 1.91.0; B-338 closed

**Objective:** the open refactor task on the Fabric board (resumed by the board supervisor, no person in the session):
read the result of the wait on release 1.91.0 and do the step the previous entry named. **Found:** PR
ssheleg/sshlg-skills#331 merged as `d3903fe9`, tag `v1.91.0` points at it, `npm view sshlg-skills version` reads
1.91.0. **Done:** `npx --yes sshlg-skills@latest update` on this machine (launcher copy `1.91.0-e572be1ee29c`);
the `wait-v4` segment rendered from `lib/wait-rule-text.js` at the tag is present exactly once in each of the five
host files (Claude, Codex, Gemini, Pi, Cursor), `rules.wait` prints `unchanged` for all five;
[B-338](evidence/backlog.md) closed and B-364 filed (Codex plugins behind their pins), the open tally reads 20; PR ssheleg/sshlg-skills#330 closed unmerged and its
branch `release/1.90.7` deleted. **Checks run:** the read-back above; `python3 test/validate.py` with the submodules
checked out (documents only). **Not clean:** `update` ended `PARTIAL`, exit 1, twice. The first run came from a
Switchboard isolated Claude home, where `visibility` and `domains` refuse a profile that is not the owner
(`~/.claude`) and `rules.wait` does not extend itself to a home without a receipt; the second, with
`CLAUDE_CONFIG_DIR` unset, left one cause: nine Codex native plugins deferred while Codex sessions were live
(`DEFERRED_ACTIVE_GENERATION_SAFETY`; the guard is B-188's and the exit code B-210's boundary, both by design, but
the native catalog is now several releases behind, which is B-364). An unattended run that
starts in an isolated home should unset `CLAUDE_CONFIG_DIR` for `update`, or it reads refusals that are not defects.
**Waits:** agent-stack's merge and tag of B-162 (PR ssheleg/agent-stack#76 open on 2026-11-21) for B-346; a Cursor
sign-in for B-276 (the operator's); release 1.91.1 (PR ssheleg/sshlg-skills#334, another session's branch
`release/pin-tp-1.109.0`, it adds B-363, so the tally becomes 21 when both are on `main`). **Next task:** B-346 once
agent-stack tags B-162 (re-pin, delete the two `PENDING` entries in `lib/triggers.js`). Until then the open rows
with no outside wait, by RICE in the backlog. B-362's design starts 2026-11-28.

## Previous: 2026-11-21 no separate 1.90.7: `wait-v4` ships with release 1.91.0

**Objective:** the open refactor task on the Fabric board (resumed by the board supervisor, no person in the session):
read the result of the wait on the 1.90.7 publication and continue. **Found:** the publication was not allowed (the
Fabric effect request asked again on 2026-11-21 answered `allowed: false`); `npm view sshlg-skills version` reads
1.90.6; the release PR ssheleg/sshlg-skills#330 conflicts with `main` since #332; PR ssheleg/sshlg-skills#331
(release 1.91.0, task-pipeline 1.108.0, the owner's order, another session's branch `feat/doc-graph-family-rule`) is
open; PR ssheleg/agent-stack#76 (B-162) is still open and untagged. **Decisions:** no separate 1.90.7. `main` already
holds `wait-v4` (#329), so 1.91.0 ships it; one release instead of two, and this run publishes nothing. The two
decisions the 1.90.7 branch carried only in its own commits (B-347's router trims stay the operator's, B-276's Cursor
re-check) are now on `main` in their rows. A comment on #331 asks its changelog to name `wait-v4` (B-338); #330 stays
open until 1.91.0 is on npm, then it is closed unmerged. **Checks run:** `python3 test/validate.py` with the
submodules checked out (documents only; the full `npm test` was not run, the machine was under its disk hold line).
**Waits:** release 1.91.0 on npm (the session that owns #331); a Cursor sign-in for B-276 (the operator's);
agent-stack's merge and tag of B-162 for B-346. **Next task:** once `npm view sshlg-skills version` reads 1.91.0:
`npx --yes sshlg-skills@latest update`, read the installed `wait-v4` rule back, close B-338 and PR #330. Then B-346
once agent-stack tags B-162. B-362's design starts 2026-11-28.

## Previous: 2026-11-21 SP-04 and SD-SKL-02 filed as B-362 (board request e8c153ee)

**Objective:** answer Fabric board request `e8c153ee` (amendment A-1 to the system plan of 2026-11-21, thread
`26137b30`; no person in the session): a backlog row for SP-04 with its linked SD feature and a date for the first.
**Done:** [B-362](evidence/backlog.md) holds SD-SKL-02 and SP-04 in one row, as the amendment asks (extend the SD
row, no duplicate); the open tally reads 20. **Decisions:** the SD-SKL-02 row did not exist yet (request `93587c18`,
the spec itself, is still queued), so this run created it with SP-04 inside; SD-SKL-01 and SD-SKL-03 stay with
`93587c18`. The declaration's home is `skills.json`, beside the pin, a proposal the design stage confirms.
**Checks run:** `python3 test/validate.py` with the submodules checked out. **Waits:** SP-01's `pipeline-run/1`
schema (fabric-agent-contract, target 2026-12-05); everything the previous entry lists. **Next task:** unchanged
from the previous entry (the release that ships `wait-v4`); B-362's design starts 2026-11-28.

## Previous: 2026-11-20 wait-v4 carries the relayed operator rules (B-338), paired evaluation +3

**Objective:** the open refactor task on the Fabric board (resumed by the board supervisor, no person in the session):
B-338 with B-347's paired evaluation, as the previous entry named. **Done:** `wait-v4` in `lib/wait-rule-text.js` and
its canonical copy `docs/working-rules/wait-is-not-a-stop.md`: one paragraph (+675 characters) with the five rules
B-338 lists; `wait-v3` kept in `PREVIOUS` so applied rules upgrade in place; the upgrade fixture in
`test/wait_rules_test.js`. Paired evaluation, four situations, one fresh agent per pair: action A 1 of 4, B 4 of 4;
text support A 0, B 4 ([run](runs/2026-11-20-wait-v4-eval.md)). B-347's W1 part moved; its router trims remain. Merged
to `main`, **not released**: a tag publishes to npm, which this unattended run leaves to a session with the operator.
**Waits:** the release of this change (operator session; then `update` and the read-back close B-338); a Cursor sign-in
for B-276; agent-stack's merge and tag of B-162 (PR ssheleg/agent-stack#76 still open) for B-346. **Next task:** cut
the release that ships `wait-v4` (version bump, tag, read the installed rule back), then B-347's "Among the routers"
trims with their own paired evaluation, then B-346 once agent-stack tags B-162.

## Release 1.91.0: task-pipeline 1.108.0 pinned; docs and data rooms are graphs (branch `feat/doc-graph-family-rule`, 2026-11-21)

**Objective:** the owner's orders of 2026-11-20 (docs and data rooms as graphs, the hidden refactoring) and 2026-11-21
(the spec protocol, board request f6537624 item 3); the owner lifted the pause for this release (reconciler A-3,
step 7). **Done:** the evidence-docs router names the graph rule (two lines; its 1.80.0 lines kept in
`PREVIOUS_LINES` and the rewording recorded in `test/no_em_dash_test.js`); task-pipeline pinned at 1.108.0
(submodule `b707dde`, which carries 1.106.0 and 1.107.0; `skills.json`, README, `claude-plugin-pins.json` regenerated with
`--source-root` the main checkout); `test/fixtures/cli-surface.json` and `docs/evidence/acceptance/ctx-04.06.json`
regenerated by their own commands. **Checks:** `npm test` PASS, 174 suites, 3574 fixtures, 11 members.
**Waits:** the tags `v1.107.0` and `v1.108.0` of task-pipeline published on npm (`scripts/release-member.js`).
**Next task:** PR, merge, tag `v1.91.0`, watch the release run, `npm view sshlg-skills version`,
`npx --yes sshlg-skills@latest update`, read back the installed router line and the task-pipeline plugin version.

## Previous: 2026-11-20 B-276 Codex half proven live; Cursor waits on a sign-in

**Objective:** the open refactor task on the Fabric board (resumed by the board supervisor after the Codex usage reset, no
person in the session): the B-276 Codex probe named by the previous entry. **Done:** two `codex exec` runs on Codex
0.169.0 against a scratch `$CLAUDE_CONFIG_DIR/CLAUDE.md` after `hooks install --codex`: without
`--dangerously-bypass-hook-trust` the untrusted hook did not run (the append went through, no copy taken); with it the
guard ran and took its copy before the write, then emitted no decision, which is the designed behaviour (the row's
expectation «the guard must refuse» was wrong). `~/.codex/hooks.json` is back byte for byte. Evidence in the
[B-276 row](evidence/backlog.md). No code changed, no release. **Waits:** a Cursor sign-in (`cursor-agent login`, the
operator's) for the rest of B-276; agent-stack's merge and tag of B-162 for B-346. **Next task:** B-338 with B-347's
paired routing evaluation (B-330's bar, B-336's budget), then B-346 once agent-stack tags B-162.

## Previous: 2026-11-19 1.90.6 read back on the live site; B-346 and B-276 probed, both wait

**Objective:** the open refactor task on the Fabric board (resumed by the board supervisor, no person in the
session): clear 1.90.6's wait, then the next rows. **Done:** pages run on `26fc9feb` green; the live
`https://skills.sshlg.me/skills/agent-stack/` is byte-identical to `node scripts/site.js` built from `origin/main` and
reads in Safari «two tools, search and execute» and «v0.33.3»; `npm view sshlg-skills version` 1.90.6. B-346: the
pinned agent-stack 0.33.3 still advertises only the bare «аудит агента»; its PR ssheleg/agent-stack#76 (0.32.2) is
open and behind `main`, so the hub keeps both `PENDING` entries; a note went to board thread `aacbf0e8` (message
`6e203dad`). B-276: the live probes ran as far as they can today (row in the backlog: Codex hit its usage limit,
Cursor needs a sign-in). **Waits:** Codex usage reset (2026-11-20 11:42 local); agent-stack's merge and tag of B-162;
a Cursor sign-in (the operator's). **Next task:** the B-276 Codex probe after the reset (both runs named in its row),
then B-338 with B-347's paired routing evaluation, then B-346 once agent-stack tags B-162.

## Previous: 2026-11-19 agent-stack 0.33.3 pinned, the site names the two-door rule, hub 1.90.6

**Objective:** the operator's order of 2026-11-19: collect the session's errors into the retro, close the skill side
of the MCP two-door rule and update the site. **Done:** agent-stack 0.33.3 (ledger guard, Fabric contract
DEC-0182), the pin, `skills.json` and README descriptions, the runner's members note, the retro
(`docs/evidence/retro/2026-Q4.md` "2026-11-19 · MCP two doors"). **Waits:** the pages run after merge, then the live
page read in Safari. **Next task:** B-338.

## Previous: 2026-11-18 an uncertain Claude pin transaction recovers itself (B-361), hub 1.90.5

**Objective:** studio-agent's board finding 3eee0210: an uncertain journal wedged `update` in the Mac Studio's
headless `nicegram` space. **Done:** `lib/claude-pinned.js`, `lib/claude-pin-transaction.js`, two tests, B-361
closed. **Waits:** the release run, then the reply in board thread e4616907 with the version. **Next task:** B-338.

## Previous: 2026-11-18 agent-stack 0.33.2 pinned, hub 1.90.4

**Objective:** the agents database decided R28 for the two doors (board thread 1c1524e4): old tool names leave
`tools/list` as `retired` and stay callable. agent-stack 0.33.2 (PR #79, release run 44382448756) carries it and the
`Mcp-Name` header trap; this hub pins it (submodule `2bfb472`, `skills.json`, README, member and Claude plugin pins,
`ctx-04.06`, CLI golden fixture).

**Waits:** board replies on the threads named below (`com.list {unread: true}`).

**Next task:** B-338, then B-276 and B-320, then B-346.

## Previous: 2026-11-18 agent-stack 0.33.1 pinned (MCP two doors), hub 1.90.3

**Objective:** the operator's order of 2026-11-18 in this repository's session: «чтобы везде, когда мы строим MCP,
всегда было только два endpoints ... Search и Execute ... глобально для всех ... передай всем на доску обновления,
абсолютно всем, у кого есть какие-то MCP».

**Done:** agent-stack 0.33.0 (PR ssheleg/agent-stack#77, tag `v0.33.0`, release run 44356954501, npm 0.33.0):
`agent-interop/references/mcp-two-doors.md`, Rule one, pointers, a regression test. The hub validator refused the 0.33.0 pin (member-ledger ratchet), so agent-stack 0.33.1 (PR #78) recorded
the shipped version. Here: submodule at `26b1f72`, `skills.json` and README at 0.33.1, `scripts/sync-member-pins.js --write`, `scripts/sync-claude-pins.js --write`,
`ctx-04.06.json` re-emitted, the CLI golden fixture rewritten, B-360 (the plist comment) fixed and closed, release
impact [`2026-11-18-v1903-release-impact.md`](evidence/specs/2026-11-18-v1903-release-impact.md). Board: request
3257c650 to fabric-agents-database (thread 1c1524e4; a test request 56a11729 sent there by mistake was cancelled),
ab3ecf7e to fabric-agent-adapter, e6e13934 to fabric-agent-contract, announcements in threads 87ea6cd6, 2bbe0f75,
a53c3048 (Appvillis), 9fed30b9 (PassionCode), 8dc19039 and efa92aec. The board refuses a thread joining two
businesses, so the announcement is split by business.

**Released and installed:** PR #322 (`e6c186b6`, CI run 44371497224 green), tag `v1.90.3`, release run 44372737686
success, `npm view sshlg-skills version` 1.90.3. `npx --yes sshlg-skills@latest update` on the operator machine:
33 of 33 steps, PARTIAL only for the Codex native catalog (`DEFERRED_ACTIVE_GENERATION_SAFETY`, every family member,
as before); Claude Code holds `agent-stack/0.33.1` with `skills/agent-interop/references/mcp-two-doors.md`, and the
rewritten `~/Library/LaunchAgents/me.sshlg.skills.update.plist` parses with `plistlib` (B-360).

**Waits:** replies on the board threads above (read with `com.list {unread: true}`).

**Next task:** B-338, then B-276 and B-320, then B-346.

## Previous: 2026-11-18 sheleg-design 1.67.1 pinned, hub 1.90.2

**Objective:** make sheleg-design's `phosphor` pack (1.67.0, PR #65, release run 44280802407) visible: a member
release is invisible until this hub bumps its pin
([CONTRIBUTING](../CONTRIBUTING.md#the-pins-here-are-what-the-family-publishes-whatever-npm-says)).

**Done:** the validator refused the 1.67.0 pin (`1 member ledger(s) describe a version older than they ship
(sheleg-design)`, ratchet 0): 1.67.0 shipped with its ledger headed by 1.66.6. sheleg-design PR #66 recorded the
shipped version (1.67.1, no skill changes), the same shape as its 1.66.2. Here: submodule moved to the v1.67.1
commit, `skills.json` and README at 1.67.1, `scripts/sync-member-pins.js --write` and
`scripts/sync-claude-pins.js --write`, `ctx-04.06.json` re-emitted, the CLI golden fixture rewritten
(`SSHLG_GOLDEN_WRITE=1`, only the three `list` cases move), release impact
[`2026-11-18-v1902-release-impact.md`](evidence/specs/2026-11-18-v1902-release-impact.md).

**Waits:** this release PR's check, the v1.90.2 tag's release run, then `npx --yes sshlg-skills@latest update` on
the operator machine.

**Next task:** B-338 (operator rules into the routing protocol; needs B-347's paired routing evaluation), then
B-276 and B-320 (live hook probes: Codex and Cursor are signed in here), then B-346 once agent-stack tags 0.32.2.

## Previous: 2026-11-18 update runs from a stable copy (1.90.1)

**Objective:** finish W-D of the 2026-11-17 refactor: the 1.90.0 update on this machine. It failed (B-359): the npx
cache folder it ran from was removed mid-run while the disk was at 0.2 GB free, so a lazy `require` found nothing,
and the same disk pressure failed the web3d-dev clones.

**Done:** `lib/selfcopy.js`: `install` and `update` started from the npx cache run from
`~/.sshlg-skills/launcher/<version>-<digest>`. `test/selfcopy_test.js` (5). 1.90.0 itself is released (tag
`v1.90.0`, release run 44194768090 success, npm 1.90.0).

**Released and read back (2026-11-18):** PR #319, CI run 44221509691 green, tag `v1.90.1`, release run 44222450437
success, npm 1.90.1. `npx --yes sshlg-skills@latest update` on this machine ran from
`~/.sshlg-skills/launcher/1.90.1-0716f656260a`: 33 of 33 skills CLI steps (web3d-dev included), Claude native
transaction `verified` for all eleven members. Result PARTIAL only for Codex: nine plugins deferred while active
sessions hold their payloads (`DEFERRED_ACTIVE_GENERATION_SAFETY`, by design; the deferred-update watcher is
printed in the run).

**Waits:** none in this repository.

**Next task:** B-338 (operator rules into the routing protocol; needs B-347's paired routing evaluation), then
B-276 and B-320 (live hook probes: Codex and Cursor are signed in here), then B-346 once agent-stack tags 0.32.2.

## Previous: 2026-11-17 the launcher cut into command modules; refactor waves W-A to W-D (1.90.0)

**Objective (operator, 2026-11-17, this repository's session):** «Анализируй тот вид, который должен быть в конце,
все функции, которые должны работать корректно … составь план рефакторинга, и волнами все до конца закрой. Не
забудь параллельно решать задачи, которые прилетают.»

**Plan:** [`evidence/plans/2026-11-17-hub-refactor.md`](evidence/plans/2026-11-17-hub-refactor.md) (survey, the
target form, waves W-A to W-D). Branch `refactor/hub-2026-11-17`.

**Done:** W-A: the CLI surface fixture (B-354), the quarantine root and manifest order (B-355), damaged own-state
files kept (B-356). W-B: `bin/sshlg-skills.js` cut into `lib/cli-*.js` (B-357), fixture unchanged. W-C: B-324,
B-326, B-341, B-345 closed; B-323, B-325, B-333 closed with readbacks; agent-stack told on the board (thread `aacbf0e8`)
that the hub side of B-346 is live. W-D: release 1.90.0.

**B-345:** Claude Code 2.1.299 loads `.claude/rules/*.md` and `CLAUDE.local.md` in a project (`claude -p` in an
empty git folder named both planted codewords). `domains` writes a domain member's router text into
`.claude/rules/sshlg-domains.md` where the member is on only in that project.

**Waits:** the release PR's check, the v1.90.0 release run, then `npx --yes sshlg-skills@latest update` on this
machine reads clean.

**Next task:** B-338 (operator rules into the routing protocol; needs B-347's paired routing evaluation for its
protocol paragraph and the exact wording of rule 1 from its board threads), then B-276 and B-320 (live hook probes:
Codex and Cursor are signed in on this machine).

## Previous: 2026-11-17 a home-directory project scope no longer blocks an update (1.89.4)

**Objective:** finish W5 on the operator machine. `npx --yes sshlg-skills@latest update` on 1.89.3 ended PARTIAL:
Claude Code had recorded a `project` scope at the home directory for every plugin (2026-11-17 00:48 UTC), and the
hub admitted only user and local scopes (B-353).

**Done:** `lib/claude-pinned.js` takes a project scope whose `.claude` is the profile as a target; two cases in
`test/claude_pinned_test.js`. The operator machine ran `node bin/sshlg-skills.js update --claude-only` from the fix
branch: `task-pipeline: verified`, both scopes at 1.105.1 `fa3d55e`, installed `SKILL.md`, references and agents
equal to the tag; `~/.agents/skills/{task-pipeline,evidence-docs,project-audit}` equal too. The routing block in
`~/.claude/CLAUDE.md` changed only in the task-pipeline router and the map preamble (B-351 text), against backup
`CLAUDE.md--v2-…20261117T093203Z`.

**Waits:** this PR's check, the v1.89.4 tag's release run, then `npx --yes sshlg-skills@latest update` reads clean.

**Next task:** B-338, then B-345.

## Previous: 2026-11-17 task-pipeline 1.105.1 pinned, hub 1.89.3

**Objective:** wave W5 of the 2026-11-16 prompting review
([spec](https://github.com/ssheleg/task-pipeline/blob/a4eaee0/docs/reports/2026-11-16-anthropic-prompting/SPEC.md)):
release task-pipeline with its prompts rewritten to Anthropic's practices, pin it here with the H0/H1 hub changes,
update the operator machine.

**Done:** task-pipeline PR #170 squash-merged as `a4eaee0`, tag `v1.105.0`, release run 44021491647 success, npm
`task-pipeline-skill@1.105.0`. The hub's validator then read the family's description total at 11522 over its
ceiling 11446: 1.105.0 had lengthened the evidence-docs and project-audit descriptions. task-pipeline PR #171
restored them (`fa3d55e`, tag `v1.105.1`, run 44035689058 success, npm 1.105.1). Here: submodule moved to
`fa3d55e`, `skills.json` and README at 1.105.1,
`scripts/sync-member-pins.js --write` (11 commits match staged gitlinks), `scripts/sync-claude-pins.js --write` (11
pins match; only the task-pipeline record changed), `ctx-04.06.json` re-emitted, release impact
[`2026-11-17-v1893-release-impact.md`](evidence/specs/2026-11-17-v1893-release-impact.md), B-350 closed.
B-352 (board finding `1600efb5` from ania-agent-appvillis: `update` stopped on the family's own marketplace
declaration under another profile hash) fixed in `lib/claude-pinned.js` `ownedSource` with two cases in
`test/claude_pinned_test.js`; the reply on thread `3b07ed51` promises the version. The
merged branch `fix/fixture-isolation-and-router-text` is archived at
`refs/archive/2026-11-17/fix-fixture-isolation-and-router-text` and deleted.

**Waits:** this release PR's check, the v1.89.3 tag's release run, then `npx --yes sshlg-skills@latest update` on
the operator machine, the version posted to Ania's thread `3b07ed51`, and the brand agent's posts (board request to sshlg-brand-agent, capability
`change.request`).

**Next task:** B-338, then B-345.

## Previous: 2026-11-16 fixture isolation and the task-pipeline router text (released in 1.89.3)

**Objective:** waves H0 and H1 of the 2026-11-16 prompting review
([spec](https://github.com/ssheleg/task-pipeline/blob/e11f963/docs/reports/2026-11-16-anthropic-prompting/specs/hub-routing-and-hooks.md)). H0: hub tests wrote fixture router text into the operator's real `~/.claude/CLAUDE.md` through a
Switchboard symlink (B-350). H1: the task-pipeline router, the session note and the map preamble reworded (B-351).

**Done:** branch `fix/fixture-isolation-and-router-text`, PR #315. `test/tmproot.js` `HOST_ENV` (15 variables, `XDG_STATE_HOME` included) is
dropped by the runner and by every suite at load (`isolate()`; `test/hostenv.py` for Python); guard
`test/host_env_leak_test.js` discovers the suites that reach a host root and runs each directly under a
Switchboard-shaped trap (89 checks; 23 fail with the isolation disabled). New `TASK_PIPELINE` text,
`PREVIOUS_LINES['task-pipeline']` back to 1.54.6, `sessionNote`, the per-prompt route line, `MAP_PREAMBLE` with
`MAP_1_89` known lines. Checks: `npm test` from a fresh HOME with the host variables unset, `shasum
~/.claude/CLAUDE.md` equal before and after every run; three `routers --update` runs over a 1.89.2 block in a scratch
HOME end on one hash. The operator's machine was recovered on 2026-11-16 at about 20:28 (`routers --update --adopt`
for task-pipeline, super-ux, copywriting).

**Decisions:** the protocol region's hook-mechanics paragraph was not moved to the README (B-347: wording changes
there need a paired routing evaluation first). The map keeps its stages 2–4 line, which `test/inventory_test.js`
requires.

**Waits:** none; released in 1.89.3.

## Previous: 2026-11-12 five members published and pinned (1.89.2)

**Objective:** B-348, the one human gate left from the 2026-11-11 audit: five member releases tagged but not on
npm because their packages had no npm trusted publisher.

**Done:** B-348 closed. The operator signed in to npm (`npm login`, security key). `npm trust github <package>
--repo ssheleg/<repo> --file release.yml --allow-publish --yes` ran for make-skill, sheleg-design-skill,
sheleg-dev, seo-aeo-audit and telegram-dev; each needs its own 2FA confirmation on a web link that lives about five
minutes. Without a terminal npm prints the link masked and exits, so each ran under `script -q` (a pseudo-terminal),
which prints the link and polls; a local page renewed expired links until all five returned exit 0. The five failed
publish jobs re-ran green; `npm view` reads 0.33.6, 1.66.6, 0.16.4, 0.32.5, 0.5.5. Pinned with
`scripts/sync-member-pins.js --write` and `scripts/sync-claude-pins.js --write` (11 pins match); the family
description total fell to 11446 and was recorded in DOCMAP; `ctx-04.06.json` re-emitted. Checks: `npm test`.

**Board:** request `c52d8576` (B-336, observatory-log descriptions) answered: Observatory engine 0.35.12 holds the
three descriptions at 1,046 characters; the live listing waits on PassionCode taking 0.35.12+.

**Waits:** the B-336 requests, re-measured 2026-11-18 with `npx sshlg-skills visibility --measure`.

**Next task:** B-338 (operator rules into the doctrine; wording changes need B-330's paired routing evaluation,
B-347), then B-345.

## Previous: 2026-11-11 the listing estimate and `schedule --json` (1.89.0, 1.89.1)

**Objective:** continue the backlog by priority after the audit (operator's standing delegation, relayed by the
fabric-98 coordinator session): B-337, then the next rows, through release and the local update.

**Done:** B-337 closed. Checked against the `skill_listing` attachment of a `claude -p` session from an empty
folder, the estimate's 84 entries are exactly Claude Code's 105 minus its 21 bundled and built-in plugin entries;
five plugin command and skill pairs of one name were counted twice (now one entry, the command's description).
`visibility --measure` takes Claude Code's own count now and prints what the estimate does not see (21 entries,
10,850 characters on this machine). B-340 closed: `schedule --json`, `schedule-status/1`, answered in thread `f7758225`. B-339 closed
(agent-stack 0.32.1). B-342 closed: six board announcements answered. Checks: `test/visibility_listing_test.js` (8, 7 fail on 1.88.1), `test/cli_config_test.js` (26),
`python3 test/validate.py` exit 0; the full gate's seven transient failures (disk at 2.4 GB free, load near 90)
pass one by one on the same input.

**Then (1.89.1):** B-349. A Claude local record under a deleted folder held telegram-dev back at every update;
`hosts` now names such records with the B-243 drop, and the block names `hosts`. The three records on this machine
were dropped (backup beside `installed_plugins.json`) and `update` verified all eleven members in Claude; its PARTIAL
is now only the Codex deferral by design (active sessions, watcher installed).

**Waits:** B-348 (npm sign-in, unchanged); the B-336 requests, re-measured 2026-11-18 with `visibility --measure`.

**Next task:** B-338 (operator rules into the doctrine), then B-345.

## Previous: 2026-11-11 family audit and release 1.88.0

**Objective (operator, 2026-11-11):** «пройди по всем и найди проблемы и где можем оптимизировать и убрать старые
легаси неточности и что мешает работе, по всем скилам в семье».

**Done:** seven read-only audits, one fix PR and release per member, hub fixes in PR #308, release 1.88.0 pinning the
six members npm serves (see [CHANGELOG](../CHANGELOG.md) v1.88.0).

**Waits:** B-348, the npm trusted publisher for make-skill, sheleg-design-skill, sheleg-dev, seo-aeo-audit and
telegram-dev (a sign-in with the owner's security key; then `npm trust github <pkg> --repo ssheleg/<repo> --file
release.yml --allow-publish` and a re-run of each failed publish job, run ids in B-348); their pins follow. The seven
B-336 description requests (switchboard and the vault done, observatory in its 0.35.12), re-measured 2026-11-18.

**Next task:** B-348 once the sign-in is done, then B-342 and B-340 (board answers), then B-338.

## Previous: 2026-11-11 skill memory review (no release)

**Objective (operator, 2026-11-11, this repository's session):** «проверь какие есть замечания по скилам и
вопросы и оптимизируй память скилов», then «без потери качества и смыслов».

**Done:**
- Measured what skills cost every session: `claude -p ok --debug-file <f>` logs *Skill listing over budget*:
  121 skills, 43,148 characters here and 105 skills, 35,962 characters in a folder with no project plugins,
  against 30,000. Over budget, rarely used skills reach the model by name only (B-336).
- Figma (0 Skill calls in 30 days of transcripts) left this repository's untracked `.claude/settings.local.json`
  (backup beside it); the listing here fell to 35,962.
- The rest is other projects' descriptions (B-336 names them): seven board requests, deadline 2026-11-18,
  target about 350 characters a skill, triggers and NOT-clauses kept.
- `visibility` under-counts the listing (26,586 against 35,962): B-337.
- Board items for this hub that had no row: B-338 to B-342. Not answered on the board yet.
- No routing block wording changed in the review itself; the audit fixes below change four packaged lines.

**Audit fixes (2026-11-11, PR #308, no version bump: the next pin and release PR ships them):**
- Credential guard: whole-name-part matching (`$PATH`, `$SSH_AUTH_SOCK` pass; `$GITHUB_TOKEN` refused), nested
  substitutions resolved against their own body and an internal error refused with a remedy, recursive searches of
  `~/.claude` and `~/.codex` accepted with an explicit exclusion, `.env.example` and `*.md` exempt, and a value-free
  door `sshlg-skills settings get <key>` named in the refusal.
- Routers: the Claude block carries a member's router only when its Claude plugin is enabled at user scope;
  project-audit, copywriting and fabric texts agree with their members (old lines in `PREVIOUS_LINES`); the protocol
  scopes its first step to substantial work. The hook no longer names the pipeline for a typo, a one-line edit or a
  rename, and routes the two agent-harness audit phrases (`PENDING` on agent-stack B-162).
- `pack design`: Lazyweb retired, Playwright WebKit (webapp-testing) the visual-qa default, chrome-devtools reported
  unusable without its MCP server. `visibility` counts plugin commands and exclusions (B-337 stays open: 27,938
  against 35,962). Previous entries moved to the 2026-11-11 archive; agent-sync guards only the three registries.
- Rows: B-343 (skipped finding, closed), B-344 to B-347.

**Next task:** B-342 and B-340 (board answers), then B-338; B-345 before the next domains change.

**Waits:** the seven B-336 requests (threads in its row), re-measured on 2026-11-18. The unmerged branch
`fix/b326-foreign-settings-write` holds B-323's and B-326's closure; its session owns it.

## Archives and evidence

- [2026-11-11 archive](HANDOFF-2026-11-11-archive.md): every entry from 2026-10-20 to 2026-11-09,
  frozen as of commit `16e1a555`.
- [2026-10-20 archive](HANDOFF-2026-10-20-archive.md): every entry from 2026-10-11 to 2026-10-19,
  frozen as of commit `cb82183c`.
- [2026-10-09 archive](HANDOFF-2026-10-09-archive.md) and its
  [context research](evidence/context-research/README.md).
- [Instruction context](evidence/instruction-context/README.md) ·
  [knowledge wave 2](runs/2026-10-09-knowledge-wave2.md) ·
  [Sherlock external audit progress](evidence/audits/2026-09-07-sherlock/external-v3/progress.json) ·
  [family hooks audit progress](evidence/audits/2026-09-13-family-hooks/progress.json).
