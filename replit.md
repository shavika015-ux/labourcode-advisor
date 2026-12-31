# Labour Code Advisor

The app helps Indian employers understand labour-law services and gives approved clients and staff secure workspaces.

## Run & Operate

- `npm run dev` — API and website together (outside Replit; on Replit use the workflows)
- `npm run typecheck` — full typecheck across all packages
- `npm run build` — typecheck + build all packages
- `npm run codegen -w @workspace/api-spec` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `npm run push -w @workspace/db` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- npm workspaces (no pnpm; must also run on Windows, see `WINDOWS-SETUP.md`), Node.js 24, TypeScript 5.9
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `artifacts/labour-code-advisor` — public website, role sign-in pages, invitation acceptance, and the Admin/CMS workspace.
- `artifacts/api-server` — authenticated API routes for enquiries, operations, users, CMS publishing, and audit history.
- `lib/db/src/schema` — PostgreSQL/Drizzle schema source of truth.
- `lib/api-spec/openapi.yaml` — API contract source of truth; generated React Query hooks and Zod schemas come from this file.
- `artifacts/labour-code-advisor/src/index.css` — website theme, typography, animations, and workspace styles.

## Architecture decisions

- Store app-owned accounts, password hashes, role assignments, invitations and revocable sessions in PostgreSQL. Enforce roles on the server; UI checks are not authorization.
- Keep CMS draft content separate from published page and menu snapshots so a saved draft never replaces live content.
- Use the existing website pages as fallback until an editor publishes a CMS snapshot for that route.
- Store operational records in PostgreSQL; payment and email statuses remain tracking only until a real provider is integrated.

## Product

- Public pages describe Labour Code Advisor services and capture employer enquiries.
- The app uses first-party sign-in (`routes/sign-in.ts`) with PostgreSQL-backed accounts: client password or emailed code, staff password plus emailed code, owner password plus authenticator. Accounts are invitation-only; the first owner is bootstrapped locally.
- Team sessions are created only after the required second step. No third-party identity provider handles login.
- Email goes through SMTP (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM`; optional `APP_URL` for reset links). Without it, codes show on screen in development only and email sign-in is refused when published.
- The Admin workspace manages leads, client records, agreements, tickets, tasks, attendance/time entries, users, and audit history.
- The CMS manages page blocks, SEO metadata, revision history, scheduled publishing, and nested header/footer/mobile menus.
- Owner screens live in `pages/admin/`. Hand-designed public pages are not editable field by field: publishing CMS sections replaces their design.
- The owner edits palette, font, width, light/dark, logo and phone/WhatsApp under Appearance (`routes/site.ts`, `lib/site-settings.ts`). Read contacts and brand colours from there; do not hard-code them. Width and dark mode apply to public pages only.
- Website orders (`/buy` → `/agreement/:token` → set password) are stored as `agreement` records. The chosen gateway is Razorpay, mocked until API keys exist: online payment is Preview-only, and a Super Admin confirms bank transfers. Agreement clauses in brackets await real wording.

## User preferences

- Use npm only, never pnpm. Keep commands and scripts working on Windows.
- Preserve the existing website font family, animation style, colors, and overall design when adding screens.

## Gotchas

- Push schema changes to the development database only with `npm run push -w @workspace/db`; never use this command against production.
- The public CMS API returns published snapshots only. Draft edits should not change public pages or menus until publishing.
- Invitation acceptance lives at `/sign-up/*?` and must require a valid, expiring one-time local invitation token.
- Do not mark agreements or payments as completed through a payment provider, and do not claim ticket replies or templates sent email.

## Pointers

- The `pnpm-workspace` skill still describes the structure and TypeScript setup, but use npm commands, not pnpm.
