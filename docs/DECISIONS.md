# Design Decisions

| # | Decision | Reason |
|---|----------|--------|
| 1 | Monorepo (backend/, frontend/, docs/) | One individual repo is required; simpler to review |
| 2 | NestJS + TypeScript (strict) | Matches the backend training; modular structure |
| 3 | PostgreSQL + Prisma only | One ORM, as the training recommends; type-safe migrations |
| 4 | JWT auth with bcrypt hashing | Standard stateless auth; logout is client-side token removal |
| 5 | Google Gemini free tier behind an AiProvider interface | Free to use; interface allows swapping and mocking in tests |
| 6 | Automation: lead becomes Qualified -> create follow-up task | Simple to prove; a unique key prevents duplicates |
| 7 | No Docker, Redis or queues | Not required by the assessment; keeps scope small |
| 8 | One git branch per phase, merged to main with --no-ff and tagged | Readable, professional history |
| 9 | Timeline compressed to 7 phases because of the deadline | Fewer, larger phases; optional features skipped |

Further decisions (ownership error codes, stage rules, AI privacy fields) are added here as they are made.

## Phase 1 decisions
| # | Decision | Reason |
|---|----------|--------|
| 10 | Prisma pinned to v6 | Stable, widely documented version |
| 11 | bcryptjs instead of bcrypt | Pure JavaScript, no native build problems on Windows |
| 12 | All routes protected by default, `@Public()` opens a route | Safer than locking each route by hand |
| 13 | JWT guard reloads the user from the database | A deactivated user is blocked immediately |
| 14 | Logout is client-side (the client discards the token) | JWTs are stateless; the endpoint only confirms logout |
| 15 | Integration tests run against the local dev database using seeded users | Faster to set up under the deadline; a separate test database is a future improvement |
| 16 | `wonAt` field on deals | Dashboard won-value date filter uses the date a deal moved to Won |
| 17 | Notification table skipped | The chosen automation creates tasks, and notifications are optional |

## Phase 2 decisions
| # | Decision | Reason |
|---|----------|--------|
| 18 | A rep opening another rep's lead gets 404, not 403 | Does not reveal that the lead exists |
| 19 | Only admins can set or change a lead's owner; a rep trying gets 403 | Assignment is an admin task per the brief |
| 20 | Rep sees companies and contacts linked to their own leads or deals | Related-records rule; reps can create companies and contacts, which become visible once linked to their lead |
| 21 | Only admins can archive companies and contacts | Avoids a rep hiding records shared with others |
| 22 | Archive is a soft delete (`archivedAt`), archived records are hidden everywhere | Keeps history; brief allows archive or delete |
| 23 | Access rules live in `common/access/access-rules.ts` as pure functions | Easy to unit test and reuse for deals and tasks |
| 24 | Unknown or protected fields in request bodies are rejected with 400 | Blocks mass assignment (global whitelist + forbidNonWhitelisted) |
