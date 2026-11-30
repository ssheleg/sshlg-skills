# B-369 first step: where the family's skills write reports (2026-11-30)

Backlog row: [B-369](../backlog.md) (ST-12 with SD-SKL-03). Read at hub `main` `d7047786`; every
member was read at the commit its gitlink pins there (`git ls-tree origin/main skills/`), with
`git grep` over that commit, not over a working copy. Links below are commit-addressed.

## What was asked

When the adapter's local artifact store and its MCP operation `artifacts.record` exist
(fabric-agent-adapter, due 2026-12-03), every report a family skill writes calls it with the
report's path, hash and project, and degrades to a logged skip when the store is absent. This
step lists the points where a pinned member writes a report file, so each member knows where
the call goes. No member changes before `artifacts.record` is on the adapter's `main`.

## Baseline

No pinned member names `artifact/1` or `artifacts.record` today: `git grep -l -E
'artifacts\.record|"artifact/1"|artifact/1'` at the pin prints nothing in agent-stack,
make-skill, seo-aeo-audit, super-ux, task-pipeline and sheleg-design.

## Write points

| # | Member (pin) | What is written | Where it is written | Kind |
|---|---|---|---|---|
| W1 | task-pipeline `fa142f13` | `project-audit` JSON sidecar | [`audit.py:1393`](https://github.com/ssheleg/task-pipeline/blob/fa142f1342352caccdabe7b3ad469e3a55cd70bb/plugins/task-pipeline/skills/project-audit/scripts/audit.py#L1393); folder by [`SKILL.md:252`](https://github.com/ssheleg/task-pipeline/blob/fa142f1342352caccdabe7b3ad469e3a55cd70bb/plugins/task-pipeline/skills/project-audit/SKILL.md#L252) (`docs/reports/<date>-<topic>/` via `--out`) and [`commands/project-audit.md:18`](https://github.com/ssheleg/task-pipeline/blob/fa142f1342352caccdabe7b3ad469e3a55cd70bb/plugins/task-pipeline/commands/project-audit.md#L18) | script |
| W2 | task-pipeline | `project-audit` HTML page (only with `--report`) | [`audit.py:1397`](https://github.com/ssheleg/task-pipeline/blob/fa142f1342352caccdabe7b3ad469e3a55cd70bb/plugins/task-pipeline/skills/project-audit/scripts/audit.py#L1397) | script |
| W3 | task-pipeline | stage 10 acceptance report (`specs/<topic>-acceptance.md`) | [`references/artifacts.md:40`](https://github.com/ssheleg/task-pipeline/blob/fa142f1342352caccdabe7b3ad469e3a55cd70bb/plugins/task-pipeline/skills/task-pipeline/references/artifacts.md#L40), [`:169`](https://github.com/ssheleg/task-pipeline/blob/fa142f1342352caccdabe7b3ad469e3a55cd70bb/plugins/task-pipeline/skills/task-pipeline/references/artifacts.md#L169) | doctrine (the agent writes it) |
| W4 | task-pipeline | a review round's `summary.md` and `ledger.json` | one script under `plugins/task-pipeline/skills/task-pipeline/scripts/`, lines 344 and 345 at the pin; its file name is given to task-pipeline on the board (thread `a32db889`), kept out of this public file by the IP gate | script |
| W5 | task-pipeline | `design-review/1` report of the design tester | [`agents/design-tester.md:85`](https://github.com/ssheleg/task-pipeline/blob/fa142f1342352caccdabe7b3ad469e3a55cd70bb/plugins/task-pipeline/agents/design-tester.md#L85) (path named by the dispatcher) | subagent doctrine |
| W6 | task-pipeline | `agent-review/1` report of the agent tester | [`agents/agent-tester.md:83`](https://github.com/ssheleg/task-pipeline/blob/fa142f1342352caccdabe7b3ad469e3a55cd70bb/plugins/task-pipeline/agents/agent-tester.md#L83) (path named by the dispatcher) | subagent doctrine |
| W7 | super-ux `ad65da18` | `ux-audit` report `docs/ux/audits/YYYY-MM-DD[-scope].md` | [`skills/ux-audit/SKILL.md:231`](https://github.com/ssheleg/super-ux/blob/ad65da1842c9faa04dfc9083cfe1abe911630254/plugins/super-ux/skills/ux-audit/SKILL.md#L231) | doctrine |
| W8 | seo-aeo-audit `9649d477` | audit `docs/seo/audit-<date>.md` and plan `docs/seo/plan-<date>.md` | [`SKILL.md:267`](https://github.com/ssheleg/seo-aeo-audit/blob/9649d47780c0539061277ba83a93ea779377cb35/plugins/seo-aeo-audit/skills/seo-aeo-audit/SKILL.md#L267), [`:270`](https://github.com/ssheleg/seo-aeo-audit/blob/9649d47780c0539061277ba83a93ea779377cb35/plugins/seo-aeo-audit/skills/seo-aeo-audit/SKILL.md#L270), [`commands/seo-aeo-audit.md:33`](https://github.com/ssheleg/seo-aeo-audit/blob/9649d47780c0539061277ba83a93ea779377cb35/plugins/seo-aeo-audit/commands/seo-aeo-audit.md#L33) | doctrine |
| W9 | seo-aeo-audit | build-time brief `docs/seo/brief-<date>.md` | [`SKILL.md:65`](https://github.com/ssheleg/seo-aeo-audit/blob/9649d47780c0539061277ba83a93ea779377cb35/plugins/seo-aeo-audit/skills/seo-aeo-audit/SKILL.md#L65) | doctrine |

## Not write points (recorded so nobody adds a call there)

- **make-skill** `1c3c5f83`: the conformance audit reports its gap table in the conversation and
  writes no file ([`commands/skill-audit.md:28`](https://github.com/ssheleg/make-skill/blob/1c3c5f83a73fa87139a7c4f5e879e5a67ea26f73/plugins/make-skill/commands/skill-audit.md#L28),
  [`SKILL.md:225`](https://github.com/ssheleg/make-skill/blob/1c3c5f83a73fa87139a7c4f5e879e5a67ea26f73/plugins/make-skill/skills/make-skill/SKILL.md#L225)).
  It owes the call only if it starts writing a report file.
- **seo-aeo-audit** `docs/seo/experiments.md` is appended, not dated (`SKILL.md:272`): it is a
  register, not a report; record it only if the store's contract asks for living documents.
- **sheleg-design**: its `docs/reports/2026-11-23-ui-guidelines/` is the member repository's own
  research, not a report the skill writes in a user's project.
- **agent-stack, agent-sync, sheleg-dev, telegram-dev, web3d-dev, xr-dev**: no report file
  written by a skill at their pins (same `git grep`).
- `project-reports` and the reports catalogue belong to obsidian-memory-vault, not to this
  hub (B-369's own scope).

## The shape each member owes (proposed, to be bound to the adapter's contract on 2026-12-03)

After the file is written and closed: call `artifacts.record` with the path relative to the
project root, the SHA-256 of the bytes written, and the project. When the store or the MCP tool
is absent, print one line `artifacts.record: skipped (<reason>)` and continue; the report is the
deliverable, the record is not. Scripts (W1, W2, W4) can do this in code behind a helper; the
doctrine points (W3, W5 to W9) get one sentence in the step that writes the file. The hub's check
(the last part of B-369) asserts that each member listed above names the call at those points.

## Sent

- task-pipeline and super-ux: one board message, thread `a32db889`, message `cad1e8c4`
  (2026-11-30 09:26 UTC), a notice, not a request: nothing changes before `artifacts.record` is
  on the adapter's main.
- seo-aeo-audit: the board refused the message (`not_authorized`: the board files the
  seo-aeo-audit Project under another business than this hub's, and a thread may not join two
  businesses, nor may this hub open one with that Project alone). The list for it is this file
  (W8, W9); the hub carries it into the member when B-369's member step runs, as the pin owner.
