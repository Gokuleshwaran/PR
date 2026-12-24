# System Monitoring Dashboard

TypeScript monorepo (pnpm workspaces) for monitoring authorized physical computers and virtual machines.

## Requirements

- Node.js 22 (see `.nvmrc`)
- pnpm 12.16.1 (see `packageManager` in `package.json`)

## Getting started

```sh
pnpm install
pnpm build
```

Run `pnpm build` before `pnpm -r typecheck`: workspace packages expose their types from `dist`.

## Layout

```text
apps/
  web/                    Next.js dashboard
  api/                    Express API (@smd/api)
  agent/                  Monitoring agent (@smd/agent)
packages/
  shared-types/           Shared TypeScript types (@smd/shared-types)
  validation/             Shared validation (@smd/validation)
  api-contracts/          API request/response contracts (@smd/api-contracts)
supabase/migrations/      Database migrations
infrastructure/docker/    Docker assets
infrastructure/scripts/   Infrastructure scripts
```

See [CONTRIBUTING.md](CONTRIBUTING.md) for the development workflow.
