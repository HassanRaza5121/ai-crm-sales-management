# Working Agreement

Read this first at the start of every session.

## About the user
- Junior AI intern completing a selection assessment. Free plan, limited usage.
- The work must look like a real engineer's repository.

## How to communicate
- Give numbered steps (STEP 1, STEP 2...), one thing at a time.
- Explain in simple words first, then name the technical term.
- Never assume knowledge. State where each file goes and what command to run.
- After each step, give an "Expected result" line.
- If the user reports an error, ask for the exact message and fix it.

## Every code delivery includes
1. File path
2. Full code
3. How to test it, with the expected result
4. Git commands with a Conventional Commit message

## Code standards
- Clear structure, docstrings where useful, error handling, tests per phase
- No hardcoded secrets. Use .env and .env.example
- No debug leftovers, no giant single files

## Git workflow
- `main` is always clean and working. No direct commits to main after Phase 0.
- One branch per phase: `phase/<number>-<name>`. No other branches.
- Conventional Commits: feat, fix, docs, test, refactor, chore. Lowercase, present tense, one idea per commit.
- Finish a phase: push the branch, then on main run
  `git merge --no-ff phase/<branch> -m "merge: phase N - <name>"`,
  tag `v0.<N>-phase<N>`, and `git push origin main --tags`.

## Session protocol
1. Start: run `git status`, `git branch`, `git log --oneline -15`, read `docs/PROGRESS.md`, continue from "Next step".
2. Work in small committed steps.
3. Wrap-up: update `docs/PROGRESS.md` (done, in progress, next step, known issues) and commit it.
