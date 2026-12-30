# Syncra Admin (Next.js)

Internal admin panel for Syncra: CRM, clients, projects, quotes, invoices and reports.
One system with separate business units (Tech Solutions now; Academy and Training later).

**Front-end phase:** every page and action works, with no real backend. Data lives in a temporary JSON
file so you can click through the whole system; a backend developer swaps that layer for MySQL later.

- Sign in with **admin / admin** (change it in `.env.local`, see below).
- Data is saved in `.data/db.json`. It is created from sample data on first run. Delete the folder
  (or use Settings > Demo data > Reset) to start over.

## Run it

```bash
npm install
npm run dev
```

Then open:

- http://localhost:3000/en/admin (English, default)
- http://localhost:3000/ar/admin (Arabic, RTL)
- http://localhost:3000/en/admin/login

Production check: `npm run build && npm start`. Lint: `npm run lint`.

### Sign-in settings (optional)

Copy `.env.example` to `.env.local` and change the values:

```
ADMIN_USERNAME=admin
ADMIN_PASSWORD=admin
AUTH_SECRET=any-long-random-text
```

## What works (front-end phase)

| Area | What you can do |
| --- | --- |
| Login | admin/admin, remember me, wrong-password error, every page redirects to login when signed out |
| Dashboard | KPIs vs previous period (period picker), funnel, lead sources, follow-ups, active projects, collections, my tasks |
| Leads | search, filters, tabs, sort, bulk stage/owner/tag/delete with undo, CSV export, add/edit drawer, duplicate phone check |
| Lead profile | call/WhatsApp/email, stage stepper, mark lost with reason, timeline notes and calls, follow-up, tasks, convert to client + project |
| Pipeline | drag and drop between stages, won opens convert, lost asks for a reason |
| Excel import | .xlsx/.csv upload, auto column matching (EN/AR), cleaning (+20 phones, cities), duplicates skip/merge/new, undo the whole batch |
| Clients | list, tabs, add/edit, archive, profile with projects, invoices, Drive folder and activity |
| Projects | board (drag between stages) and list, detail with task board, notes, n8n flows (pause/resume/link), finance, Drive |
| Tasks | board with drag and drop, mine/everyone, filters, add/edit/delete with undo |
| Quotes | builder with line items and discount, send, accept/reject, print/PDF, WhatsApp, copy link, turn into invoice |
| Invoices | KPIs, tabs, builder, send, record payment (partial/full), print/PDF, WhatsApp, CSV export |
| Payments | totals by method, filter, delete with undo, CSV export |
| Automations | every n8n flow across projects, pause/resume, mark error fixed |
| Services | catalog cards, add/edit with phases, hide/delete, Google Docs templates |
| Reports | KPIs vs previous period, sources, stage conversion, invoiced vs collected, lost reasons, team, services, CSV |
| Settings | company info (printed on documents), team and roles, tags and lost reasons, business units, integrations, reset demo data |

## For the backend developer

Everything the UI needs goes through two folders, so the backend can replace them without touching pages:

- `src/lib/db/` data model and storage
  - `types.ts` every table and field (use it as the MySQL schema guide)
  - `store.ts` the temporary JSON file. **Replace this with MySQL.**
  - `repo.ts` `load()` returns the signed-in user, their unit and that unit's data
  - `derive.ts` `scope()` keeps only one unit's rows. The MySQL layer must enforce the same rule.
  - `seed.ts` sample data
- `src/lib/actions/` server actions, one file per area (leads, tasks, imports, clients, finance, settings,
  notifications). Each one calls `guard()` (signed in + unit) and then changes data. Keep the same function
  names and return shapes (`{ ok: true, data }` or `{ ok: false, error }`) and the UI keeps working.
- `src/lib/auth/` signed cookie session. Swap `credentials.ts` for real users and password hashes.

## Stack

- Next.js 16 (App Router, Turbopack, `cacheComponents`), React 19, TypeScript
- Tailwind CSS v4 (tokens in `src/app/globals.css` under `@theme`), `@tailwindcss/forms`
- lucide-react icons
- Fonts via `next/font/google`: Space Grotesk + Inter (English), Alexandria + IBM Plex Sans Arabic (Arabic)

Next.js 16 differs from older versions (for example `middleware.ts` is now `src/proxy.ts`).
Read `node_modules/next/dist/docs/` before changing framework-level code.

## Structure

```
src/
  proxy.ts                      adds /en or /ar to URLs (cookie "syncra-lang", default en)
  i18n/
    config.ts                   locales, default locale, dir (ltr/rtl)
    dictionaries.ts             getDictionary() for the current [lang]
    dictionaries/en.json        all UI text, English
    dictionaries/ar.json        same keys, formal Arabic
  app/
    globals.css                 brand tokens, fonts per language, motion
    [lang]/layout.tsx           <html lang dir>, fonts
    [lang]/page.tsx             redirects to /[lang]/admin
    [lang]/admin/login/         login (server action signIn, to be wired to real auth)
    [lang]/admin/(panel)/       everything behind login, shares sidebar + header
      page.tsx                  dashboard
      leads/  leads/import/  leads/[leadId]/
      pipeline/  clients/[clientId]/  projects/[projectId]/  tasks/
      quotes/[quoteId]/  invoices/[invoiceId]/  payments/
      automations/  services/  reports/  settings/
  components/
    shell/                      sidebar, header, nav items, language switch
    motion/count-up.tsx         animated KPI numbers
    ui/                         buttons, inputs, dialogs and drawers, popovers, toasts, filters
    forms/                      client, project and task forms
    finance/                    quote/invoice builders, payment dialog, printable document
    leads/                      lead form
  lib/
    db/                         data model + temporary JSON storage (see "For the backend developer")
    actions/                    server actions
    auth/                       session cookie, sign in / out
    format.ts  period.ts  labels.ts  tones.ts  import-clean.ts
public/brand/                   official logo and icon files (never retype the logo)
```

## Bilingual rules

- Never write UI text in a component. Add a key to both `en.json` and `ar.json` and use `t.<page>.<key>`.
- Use logical Tailwind classes so one markup works in both directions:
  `ps-/pe-`, `ms-/me-`, `start-/end-`, `text-start/text-end`, `border-s/border-e`, `rounded-s/e`.
  Avoid `pl-/pr-/ml-/mr-/left-/right-/text-left/text-right`.
- Phone numbers, emails, codes and amounts that must stay left-to-right get `dir="ltr"`.
- The brand name and logo stay "Syncra" in English in both languages.

## Brand

Midnight Navy `#101A43`, Electric Blue `#087BFF`, Sky Cyan `#13B8F6`,
Royal Violet `#6938E8` (AI features only), Slate Gray `#64708E`, White.
All available as Tailwind colors (for example `bg-midnight-navy`, `text-electric-blue`).

## Next steps (backend)

1. MySQL schema: `business_units`, `users`, `memberships(user_id, unit_id, role)`, and `unit_id` on every business table
   (leads, clients, deals, projects, tasks, quotes, invoices, payments, services).
2. ORM: Prisma or Drizzle (to decide).
3. Auth: real users + password hashes (and Google sign-in later); `src/lib/auth/` is the hook.
4. One data-access layer that always filters by the signed-in user's unit (MySQL has no row-level security, so
   pages must never query the database directly).
5. Live data from n8n (flow runs and errors) and WhatsApp for the daily report.
6. Files stay on Google Drive (stored as links); quote/contract templates in Google Docs.
