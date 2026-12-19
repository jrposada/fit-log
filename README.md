# platform

Private monorepo for jrposada's apps and their backends. The products share the VPS databases, the deploy pipeline and common code such as UI and API infrastructure.

## Products

| Product                 | Path           | What it is                                  |
| ----------------------- | -------------- | ------------------------------------------- |
| [fit-log](apps/fit-log) | `apps/fit-log` | App to track workouts and climbing sessions |
| dow4-toolkit (coming)   | —              | Toolkit and wiki                            |

## Layout

```
apps/
  fit-log/
    backend/        @jrposada/fit-log-backend
    mobile/         @jrposada/fit-log-app-mobile
    cli/            @jrposada/fit-log-cli
    shared/         @jrposada/fit-log-shared
    shared-react/   @jrposada/fit-log-shared-react
infra/             shared stacks: production (Caddy, Mongo, Redis, Keycloak, one backend per product) and local dev
packages/
  server/              backend only (Node)
    api/               @jrposada/server-api
    auth/              @jrposada/server-auth
    database/          @jrposada/server-database
    jobs/              @jrposada/server-jobs
    logger/            @jrposada/server-logger
    moonboard-sdk/     @jrposada/server-moonboard-sdk
  client/              frontend only (React, React Native)
    api/               @jrposada/client-api
    auth/              @jrposada/client-auth
  contract/            @jrposada/contract: types both sides share
```

- `apps/<product>/<part>` holds one product's packages, including libraries only that product uses.
- `infra/` holds the platform's stacks, shared by every product: production (see [Infrastructure](docs/infrastructure.md)) and local dev (`infra/docker-compose.dev.yml`, see the [developer guide](CONTRIBUTING.md#getting-started)).
- `packages/` holds code shared across products, split by side: `server/` for backends, `client/` for apps, and `contract` for types both use.

  | Package                | What it does                                                                                                        |
  | ---------------------- | ------------------------------------------------------------------------------------------------------------------- |
  | `server-api`           | Express server with `/health`, `HttpError` and error responses, handler wrapper, validation and logging middlewares |
  | `server-auth`          | Verifies Keycloak access tokens                                                                                     |
  | `server-database`      | Database connection and document helpers (upsert, refs)                                                             |
  | `server-jobs`          | Redis connection and the background jobs manager                                                                    |
  | `server-logger`        | Logger and request context (trace ids)                                                                              |
  | `client-api`           | Query and mutation wrappers that refresh the token on 401/403                                                       |
  | `client-auth`          | React auth context and `useAuth`                                                                                    |
  | `contract`             | Types the API and its clients share, such as `ApiResponse`                                                          |
  | `server-moonboard-sdk` | Moonboard API client                                                                                                |

### Rules for `packages/`

1. A package is named for the job it does, not the library behind it (`server-database`, not `mongo`), so the library can change without renaming its users. If the only honest name is core, common, utils, shared or misc, it doesn't become a package.
2. Backend and frontend code never share a package. `server/*` and backends never import `client/*` or React; `client/*` and apps never import `server/*`; `contract` imports neither. ESLint (`no-restricted-imports`) enforces this in every package and app.
3. Only product-agnostic code moves here. Packages never import from `apps/`.
4. Small helpers stay with the code that uses them instead of getting a package of their own.

## Adding a product

1. Create its packages under `apps/<product>/<part>`, named `@jrposada/<product>-<part>`.
2. Build its backend on the packages above (see `apps/fit-log/backend/src/index.ts` and `src/api/server.ts`). Keep code only that product uses inside `apps/<product>/`. Move code to `packages/<name>` once a second product needs it.
3. Run `pnpm install`. The workspace globs (`apps/*/*`, `packages/*`, `packages/*/*`) already pick up the new packages.
4. New packages are never released by default: `ignorePackages` in `.multi-releaserc.json` ignores everything but `apps/fit-log/backend`. To release a deployable (for example `apps/dow4/backend`), change the globs so they skip it (e.g. replace `apps/!(fit-log)/**` with `apps/!(fit-log|dow4)/**` and add `apps/dow4/!(backend)`). Then add a `rootFiles` entry for its shared code, and give it its own image and deploy jobs in `.github/workflows/release.yml`.
5. Add its backend to the shared stack: a `<product>-backend` service in `infra/docker-compose.prod.yml` with its own `DATABASE_ENDPOINT` database, its routes in `infra/caddy/Caddyfile`, and a client for it in the Keycloak realm (`infra/keycloak/realm-export.prod.json`, and `realm-export.dev.json` for local dev).

## Contributing

Branch from `beta` and open pull requests against `beta`, not `main`. Merging `beta` into `main` releases to production. See the [developer guide](CONTRIBUTING.md).

## Docs

- [Developer guide](CONTRIBUTING.md)
- [Deploying a new version](docs/deploy.md)
- [Infrastructure](docs/infrastructure.md)
- [Server setup](docs/server-setup.md)
