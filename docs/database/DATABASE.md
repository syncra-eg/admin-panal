# Syncra Admin: database design (for the backend developer)

Files in this folder:

- `schema.sql`: 26 tables + 3 views, MySQL 8 (tested on MariaDB 10.11: loads clean).
- `seed.sql`: the same demo records the front end shows (62 leads, 4 clients, 5 projects, 7 invoices...). Every demo user's password is `admin` (bcrypt). Replace before production.

```bash
mysql -u root -e "CREATE DATABASE syncra CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"
mysql -u root syncra < schema.sql
mysql -u root syncra < seed.sql
```

## Rules

1. **Unit isolation.** Every business table has `unit_id`. MySQL has no row-level security, so the data layer adds `WHERE unit_id = ?` to every query, from the session's unit. One place only: the current front end already does this in `scope()` in `src/lib/db/derive.ts`, `load()` in `src/lib/db/repo.ts`, `guard()` in `src/lib/actions/guard.ts`.
2. **IDs** are strings made by the app (`lead_k3j9x2ab`), `VARCHAR(40)`. Keep them; the front end uses them in URLs.
3. **Money** `DECIMAL(12,2)`, EGP. **Times** UTC `DATETIME`; the UI shows Africa/Cairo.
4. **Derived values are not stored**: invoice total / paid / status, quote total, project progress. Use the views `v_invoice_totals`, `v_quote_totals`, `v_project_progress` (same rules as `src/lib/db/derive.ts`).
5. **Numbers** `Q-2026-031`, `INV-2026-014`: take the next value from `number_sequences` inside the same transaction that inserts the quote/invoice.
6. **Deletes**: an invoice with payments can't be deleted (FK, no cascade). Clients with projects/invoices are archived (`archived_at`), not deleted.

## Tables

| Group | Table | Replaces (front end) | Notes |
|---|---|---|---|
| Access | `business_units` | `units` | solutions / academy / training |
| | `users` | `users` | `password_hash`, `google_sub` for later Google login. `initials` dropped (computed from name) |
| | `memberships` | `User.role`, `User.unitIds` | role is per unit |
| | `sessions` | HMAC cookie | store sha256 of the token |
| Settings | `unit_settings` | `settings.company*`, `invoiceNotes` | one row per unit |
| | `tags`, `lead_tags` | `settings.tags`, `Lead.tags[]` | |
| | `lost_reasons` | `settings.lostReasons` | `leads.lost_reason` keeps the text at the time |
| | `doc_templates` | `settings.templates` | Google Docs links |
| | `number_sequences` | `nextNumber()` | |
| Catalog | `services`, `service_phases` | `services`, `Service.phases[]` | phases become tasks for a new project |
| CRM | `leads` | `leads` | `phone_digits` for search and dedupe on import |
| | `lead_imports` | `imports` | `ImportBatch.leadIds` dropped: use `leads.import_id` |
| | `clients` | `clients` | `Client.leadId` dropped: use `leads.client_id` |
| | `activities` | `activities` | `meta` JSON (`{"event":"stage","stage":"audit"}`) |
| Delivery | `projects` | `projects` | `progress` dropped (view); `lead_id` added |
| | `automations` | `Project.automations[]` | `n8n_workflow_id`, `last_run_at`, `last_error` for the real n8n sync |
| | `tasks` | `tasks` | `completed_at`, `created_by` added |
| Finance | `quotes`, `quote_items` | `quotes`, `items[]` | `sent_at`, `decided_at`; app must require lead_id or client_id |
| | `invoices`, `invoice_items` | `invoices`, `items[]` | `quote_id` added (today the link is only text in notes); `sent` → `sent_at` |
| | `payments` | `payments` | `receipt_url`, `created_by` added |
| Other | `notifications` | `notifications` | `user_id` (NULL = all), `read` → `read_at` |
| | `audit_log` | (new) | who changed what |

Not stored any more: `Settings.currency` (in `unit_settings`), `Settings.industries` / `cities` (the UI builds these lists from the data), `Project.progress`, `User.initials`.

## Where the swap happens in the code

- `src/lib/db/store.ts`: `readDb()` / `mutate()` read and write `.data/db.json`. Replace with queries (Drizzle or Prisma).
- `src/lib/actions/*.ts`: server actions. Keep the return shape `{ ok: true, data }` / `{ ok: false, error }`; the UI depends on it.
- `src/lib/auth/` (credentials.ts, session.ts): replace the env admin/admin check with `users` + `sessions`.
- Do the money writes (quote → invoice, payment) in transactions.

## Later (not in the schema yet)

`expenses` (net profit), `recurring_invoices` for monthly care plans, `contracts`, and a client portal login. Each one is a new table with `unit_id`; nothing above has to change.
