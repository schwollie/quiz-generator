# Architecture

## Layers

| Layer | Path | Role |
|-------|------|------|
| Routes & UI | `src/app/`, `src/components/` | Next.js App Router pages and React components |
| Domain logic | `src/lib/{domain}/` | Pure helpers, types, and co-located `"use server"` actions |
| Data | `prisma/` | Schema and migrations |
| Tests | `tests/lib/` | Vitest unit tests (mirror `src/lib` domains) |

## Domain modules (`src/lib/`)

Planned domains (implementation phase):

- **`quiz/`** — Quiz types, creation wizard, play flow, scoring, result wheel
- **`gemini/`** — Single-call quiz generation client, prompt builder, JSON schema, parser
- **`db/`** — Prisma client singleton

## Import rules

1. **Components** import from `@/lib/{domain}` (public `index.ts` barrels) or thin `src/app/.../actions.ts` wrappers.
2. **`lib/` must not** import from `app/` or `components/`.
3. **Cross-domain** imports use the target domain's public barrel.
4. **Inside a domain**, use relative imports to avoid circular dependencies through barrels.
5. **Tests** live under `tests/` and import via the `@/` alias.

## Server actions

- **Quiz CRUD & play** — `lib/quiz/actions.ts` with thin wrappers in `src/app/.../actions.ts` as needed.
- **Gemini generation** — `lib/gemini/` called only from quiz creation action.

## Auth

No Clerk. Anonymous play with nickname. Creation guarded by `CREATE_SECRET` query param on `/create`.

## Root layout

Keep the repo root to tool entrypoints only (`package.json`, `tsconfig.json`, `next.config.ts`, eslint/postcss, `.nvmrc`).

```
config/     Vitest config
docker/     Dockerfile and compose files
docs/       AGENTS.md, ARCHITECTURE.md
deploy/     restart.sh, wait-for-db.sh
scripts/    check.sh, docker-npm.sh
tests/      Vitest tests
src/        Application source
prisma/     Database schema
```

## Deployment

TLS via `~/reverse-proxy` Caddy on Docker network `proxy`. App container `quiz-app` exposes port 3000 internally. URL: `https://quiz.{PUBLIC_DOMAIN}`.

## Checks without host Node

```bash
./scripts/docker-npm.sh ci
CHECK=1 ./deploy/restart.sh
```
