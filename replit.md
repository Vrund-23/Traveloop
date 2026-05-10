# Traveloop

AI-powered multi-city travel planning SaaS — plan, track, and share beautiful itineraries.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080, proxied at `/api`)
- `pnpm --filter @workspace/traveloop run dev` — run the React frontend (proxied at `/`)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/scripts run seed` — seed the database with sample destinations and activities
- Required env: `DATABASE_URL` — Postgres connection string, `SESSION_SECRET` — JWT signing secret

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React 19 + Vite 7, Wouter, TanStack Query, shadcn/ui, Recharts, Framer Motion
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Auth: JWT (access 15m / refresh 7d), tokens stored in localStorage
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec → React Query hooks + Zod schemas)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/api-spec/openapi.yaml` — OpenAPI source of truth (50+ endpoints)
- `lib/db/src/schema/` — Drizzle ORM schema (users, destinations, trips, expenses, etc.)
- `lib/api-client-react/src/generated/` — Auto-generated React Query hooks (do not edit)
- `lib/api-zod/src/generated/` — Auto-generated Zod schemas (do not edit)
- `artifacts/api-server/src/routes/` — All Express route handlers
- `artifacts/api-server/src/middlewares/auth.ts` — requireAuth / requireAdmin
- `artifacts/api-server/src/lib/auth.ts` — JWT sign/verify utilities
- `artifacts/traveloop/src/pages/` — All React pages
- `artifacts/traveloop/src/context/AuthContext.tsx` — Global auth state
- `artifacts/traveloop/src/components/layout/AppLayout.tsx` — Sidebar + mobile nav
- `lib/api-client-react/src/custom-fetch.ts` — Fetch wrapper with JWT injection

## Architecture decisions

- Contract-first: OpenAPI spec defines the API, codegen produces hooks and Zod schemas — server and client both use the same schemas
- JWT stateless auth: access token (15min) + refresh token (7 days, stored in DB for revocation); tokens in localStorage, Bearer header injected by custom-fetch
- Single-page app with path-based routing: Wouter handles client-side routing, base path from `import.meta.env.BASE_URL`
- All numeric DB columns (amounts, scores) stored as `numeric`/`text` in Postgres but parsed to `number` in API responses for frontend convenience
- Shared proxy routes all traffic through port 80: `/api` → api-server:8080, `/` → traveloop:22872

## Product

Traveloop lets users plan multi-city trips with a structured itinerary builder:
- **Trips**: Create and manage trips with title, dates, budget, travel type, and cover image
- **Itinerary**: Add destination stops, plan each day with activities, set themes and notes
- **Budget**: Log expenses by category, visualize spending with pie/bar charts
- **Checklist**: Packing list grouped by category with progress tracking
- **Notes**: Trip journal with per-stop or per-day context
- **Explore**: Search 15+ seeded destinations and 20+ activities; save favorites
- **Sharing**: Generate public share link with optional copy permission
- **Dashboard**: Upcoming trips, stats, trending destinations, quick actions
- **Admin**: Analytics dashboard (total users/trips, top destinations, activity charts)

## Gotchas

- After editing the OpenAPI spec, run codegen (`pnpm --filter @workspace/api-spec run codegen`) before typechecking
- After adding new DB schema files, run `pnpm run typecheck:libs` to rebuild lib declarations so the API server can see the new exports
- The `@workspace/db` package exports all tables from `lib/db/src/schema/index.ts` — add new table exports there
- JWT ACCESS_SECRET = SESSION_SECRET env var; REFRESH_SECRET = SESSION_SECRET + "-refresh"
- Do NOT run `pnpm dev` at workspace root — use `restart_workflow` instead

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
