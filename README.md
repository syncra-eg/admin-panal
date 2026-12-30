# Syncra Admin (Next.js)

Internal admin panel for Syncra: CRM, clients, projects, quotes, invoices and reports.
One system with separate business units (Tech Solutions now; Academy and Training later).

The data lives in the Laravel backend (`syncra-backend`, MySQL). This app only talks to its API, and only from
the server: the browser never sees the API token.

## Run it

Start the backend first (`php artisan serve` in `syncra-backend`), then:

```bash
npm install
cp .env.example .env.local   # SYNCRA_API_URL: where the backend runs
npm run dev
```

Sign in with the email and password of a member. The first admin comes from `ADMIN_EMAIL` and `ADMIN_PASSWORD` in
the backend's `.env`; add the others in Settings > Team.

Then open:

- http://localhost:3000/en/admin (English, default)
- http://localhost:3000/ar/admin (Arabic, RTL)
- http://localhost:3000/en/admin/login

Production check: `npm run build && npm start`. Lint: `npm run lint`.

## What works

| Area | What you can do |
| --- | --- |
| Login | email and password, remember me, wrong-password error, every page redirects to login when signed out |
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
| Settings | company info (printed on documents), team and roles, tags and lost reasons, business units, integrations |
| Website: consultations | requests from the website's contact form. They are leads with the source "Website" |
| Website: projects | the projects on the website's Work page in English and Arabic: add, edit, publish/hide, reorder, delete (admins only) |

## How data flows

- `src/lib/api.ts` the only place that calls the backend. `api()` adds the session token and sends people to the login
  page when it has ended; `attempt()` turns a refused form into `{ ok: false, error }`.
- `src/lib/db/repo.ts` `load()` fetches the signed-in user and everything they may see (`GET /api/v1/workspace`).
- `src/lib/db/types.ts` the shape of that data. `derive.ts` calculates numbers from it.
- `src/lib/actions/` server actions, one file per area. Each one calls its API endpoint, then refreshes the page.
- `src/lib/auth/` sign in and out. The access token is kept in an httpOnly cookie.

The backend checks permissions and keeps business units apart. Hiding a menu item here is only for convenience.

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
    [lang]/admin/login/         login (server action signIn)
    [lang]/admin/(panel)/       everything behind login, shares sidebar + header
      page.tsx                  dashboard
      leads/  leads/import/  leads/[leadId]/
      pipeline/  clients/[clientId]/  projects/[projectId]/  tasks/
      quotes/[quoteId]/  invoices/[invoiceId]/  payments/
      automations/  services/  reports/  settings/
      website/consultations/  website/projects/
  components/
    shell/                      sidebar, header, nav items, language switch
    motion/count-up.tsx         animated KPI numbers
    ui/                         buttons, inputs, dialogs and drawers, popovers, toasts, filters
    forms/                      client, project and task forms
    finance/                    quote/invoice builders, payment dialog, printable document
    leads/                      lead form
  lib/
    db/                         data types, load() and calculated numbers
    api.ts                      calls to the backend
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

## Next steps

1. Live data from n8n (flow runs and errors) and WhatsApp for the daily report.
2. Google sign-in.
3. Files stay on Google Drive (stored as links); quote/contract templates in Google Docs.
