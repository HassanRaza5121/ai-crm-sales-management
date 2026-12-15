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
