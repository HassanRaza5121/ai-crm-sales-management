# Entity Relationship Diagram

```mermaid
erDiagram
    users ||--o{ leads : owns
    users ||--o{ deals : owns
    users ||--o{ tasks : "assigned to"
    users ||--o{ activities : writes
    users ||--o{ deal_stage_history : changes
    companies ||--o{ contacts : has
    companies ||--o{ leads : "linked to"
    companies ||--o{ deals : "linked to"
    contacts ||--o{ leads : "linked to"
    contacts ||--o{ deals : "linked to"
    contacts ||--o{ tasks : "linked to"
    leads ||--o{ deals : has
    leads ||--o{ tasks : has
    leads ||--o{ activities : has
    deals ||--o{ deal_stage_history : tracks
    deals ||--o{ tasks : has
    deals ||--o{ activities : has
```

## Notes
- Leads, deals, companies and contacts use `archivedAt` for soft archive.
- `tasks.automationKey` is unique and prevents duplicate automated tasks.
- Deleting a user is restricted. Users are deactivated instead.
- Indexes exist on frequently filtered fields: lead status, source, owner, email, name; deal stage, owner; task due date, status, assignee.
