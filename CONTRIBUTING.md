# Contributing

Thank you for your interest in Junior Composer Friend. Contributions are welcome, though this is a small personal project without a formal roadmap.

## Bug reports

Open an issue describing:
- what you did
- what you expected
- what actually happened

Include your browser if relevant.

## Bug fixes

Open a pull request directly. No prior issue needed for bug fixes.

## Feature requests and feature PRs

Before implementing a new feature, open an issue to describe your idea and get approval from the maintainer. PRs for unapproved features will not be merged.

## Code requirements

- All CI checks must pass (type check, lint, unit tests).
- Test coverage must not decrease. Add tests for any new logic.
- Keep changes focused — one concern per PR.
- UI changes follow the [style guide](docs/style-guide.md).

## Development setup

```sh
npm install
npm run dev
```

Run tests:

```sh
npm run test:unit
npm run test:cov
```

Run linters:

```sh
npm run format
npm run lint
npm run build
```

## Working with Claude Code

This repo is developed with [Claude Code](https://docs.anthropic.com/en/docs/claude-code). Besides [`CLAUDE.md`](CLAUDE.md), the instructions it reads at every task, it keeps a versioned project memory that anyone can read:

| Where | What | Who changes it |
|---|---|---|
| [`.claude/decisions/`](.claude/decisions/README.md) | Decisions taken with the maintainer: what, why, what was rejected (lightweight ADRs) | Claude, only with the maintainer's agreement |
| [`.claude/wiki/`](.claude/wiki/README.md) | Pitfalls and non-obvious context that would waste time to rediscover | Claude, kept up to date |
| [`backlog/`](backlog/README.md) | Work for later, one file per ticket (problem, proposal, impact); deleted once done | Claude or the maintainer |
| [`.claude/skills/memory-lint/`](.claude/skills/memory-lint/SKILL.md) | `/memory-lint`, run from time to time: checks the three folders above against their rules and against the code, fixes the wiki, and lists what needs the maintainer (decisions, duplicate or conflicting tickets) | Maintainer |
| [`.claude/skills/review-plan/`](.claude/skills/review-plan/SKILL.md), [`review-code/`](.claude/skills/review-code/SKILL.md) | `/review-plan` and `/review-code`, run by Claude for big changes (criteria in `CLAUDE.md`): 3 agents review the plan (in `.claude/plans/`, gitignored), then the code, each from a different angle; Claude consolidates, fixes what is clear and submits the points to decide, the tickets to create and the checks to do by hand. Reviewers' angles in `review-code/angles.md` | Maintainer |
| `.claude/settings.json`, `.claude/hooks/` | Guardrails: Claude never pushes; formatting on each edit, and lint, types and related tests on the changed files before Claude hands back | Maintainer |

Why: the code says *how* and git says *when*; these files keep the *why* and the traps, so that the next session, human or AI, does not have to rediscover them. Each folder's README holds its rules.
