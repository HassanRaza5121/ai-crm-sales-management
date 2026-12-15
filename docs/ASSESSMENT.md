# Assessment Summary: AI-Powered CRM and Sales Management App

Individual project, junior-to-mid level. Full-stack web app for ONE small sales team.
Priorities: correctness, secure access, clean data relationships, complete flows.
Docker, Redis, queues, CI/CD, hosting and microservices are NOT required. Must run locally from the README.

## Roles
- Admin: manages users and all CRM records, assigns leads, sees the overall dashboard.
- Sales Representative: manages assigned leads and related contacts/deals, own tasks, personal dashboard.
- Seeded admin account required. Admin can create/activate/deactivate sales users.
- Roles and record ownership must be enforced on the backend.

## Core features
A. Leads: create, view, update, archive. Fields: name, email, phone, company, source, status, priority, assigned rep, notes.
   Search by name/email, filters for status/source/owner, server-side pagination. Detail shows activities and deals.
   Status: New, Contacted, Qualified, Converted, Lost. Priority: Low, Medium, High. Source: Website, Referral, Social Media, Other.
B. Companies (name, website, industry) and contacts (name, email, phone, linked to a company). Detail pages show related records.
C. Deals: create, view, update, archive. Linked to lead and company/contact. Fields: title, estimated value, expected close date, stage, assigned rep.
   Stage history kept. Stages: New Opportunity -> In Discussion -> Proposal -> Negotiation -> Won / Lost.
D. Tasks (linked to lead, contact or deal): title, description, due date, assignee, status (Pending, Completed, Cancelled).
   Show upcoming and overdue. Activity notes on leads and deals.
E. Dashboard: total leads by status, open deal count and pipeline value, won value for a date range,
   pending/overdue tasks, per-rep summary, at least one date filter. All from the database.

## AI assistant (real LLM API, backend only, key in env)
1. Lead summary: Generate and regenerate, concise, follow-up considerations, do not invent facts.
2. Email draft: subject + body, personalized, editable, never sent automatically.
- Handle timeouts, provider errors, empty/invalid responses. Do not send unnecessary personal data.
- AI output must not change CRM records without user confirmation.

## Automation (chosen)
When a lead becomes Qualified, create a follow-up task. Must not create duplicates if the event is processed twice.

## Technical expectations
REST API with controller/service/data-access separation, server-side validation, consistent errors,
server-side filtering/sorting/pagination, transactions where needed, env secrets + .env.example,
migrations + seed data, ERD, indexes on searched fields, Swagger docs.

## Testing
Unit tests (business logic), API integration tests (auth, leads, deals), role/ownership tests,
validation and error tests, automation idempotency test, AI provider mocked + failure test.

## Submission
GitHub repo with meaningful commits, README, .env.example, migrations + seed + ERD, Swagger, tests, demo
(login, leads/contacts, deal progression, follow-up, dashboard, AI output, automation).
Never commit keys, passwords or real customer data. AI assistants allowed, but the author must explain the code.

## Optional (only after core works)
CSV import/export, Kanban board, notifications, lead scoring, charts, more automations.
