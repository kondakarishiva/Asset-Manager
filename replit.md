# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.

## ReNew Electronics (artifacts/marketplace)

Second-hand electronics marketplace. React + Vite frontend (`artifacts/marketplace`) and Express API (`artifacts/api-server`) sharing a PostgreSQL database via Drizzle. OpenAPI-first contract in `lib/api-spec/openapi.yaml`; generated React Query hooks live in `lib/api-client-react/src/generated/api.ts`.

**Auth**: Replit Auth via cookie sessions. Templates copied to `lib/auth.ts`, `lib/authMiddleware.ts`, `routes/auth.ts`, and the web hook lives in `lib/replit-auth-web/`. The user table includes an `isAdmin` boolean. `POST /me/promote-admin` lets the first user promote themselves when no admin exists yet.

**Schemas**: `lib/db/src/schema/auth.ts` (users, sessions) and `lib/db/src/schema/marketplace.ts` (categories, products, productImages, cartItems, orders, orderItems, reviews).

**Seed**: `pnpm --filter @workspace/scripts run seed-marketplace` resets and re-seeds 5 categories and 14 products with images stored in `artifacts/marketplace/public/products/`.

**Routes** (server, all under `/api`): auth, me, categories, products list/detail, reviews, home-summary, featured-deals, trending, cart, orders, admin (stats / products / orders / reviews).
