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
    web/            @jrposada/fit-log-app-web
    mobile/         @jrposada/fit-log-app-mobile
    cli/            @jrposada/fit-log-cli
    shared/         @jrposada/fit-log-shared
    shared-react/   @jrposada/fit-log-shared-react
infra/             production stack: Caddy, Mongo, Redis, Keycloak, one backend per product
packages/
  api/             @jrposada/api
  auth/            @jrposada/auth
  database/        @jrposada/database
  jobs/            @jrposada/jobs
  logger/          @jrposada/logger
  moonboard-sdk/   @jrposada/moonboard-sdk
```

- `apps/<product>/<part>` holds one product's packages, including libraries only that product uses.
- `infra/` holds the platform's production stack, shared by every product (see [Infrastructure](docs/infrastructure.md)).
- `packages/<name>` holds code shared across products, one job per package:

  | Package         | What it does                                                                                                                                       |
  | --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
  | `api`           | Server: Express server, `/health`, `HttpError`, handler wrapper, middlewares. Client (`client/`): query and mutation wrappers. Both: `ApiResponse` |
  | `auth`          | Server: verifies Keycloak access tokens. Client (`client/`): React auth context and `useAuth`                                                      |
  | `database`      | Database connection and document helpers (upsert, refs)                                                                                            |
  | `jobs`          | Redis connection and the background jobs manager                                                                                                   |
  | `logger`        | Logger and request context (trace ids)                                                                                                             |
  | `moonboard-sdk` | Moonboard API client                                                                                                                               |

### Rules for `packages/`

1. A package is named for the job it does, not the library behind it (`database`, not `mongo`), so the library can change without renaming its users. If the only honest name is core, common, utils, shared or misc, it doesn't become a package.
2. Only product-agnostic code moves here. Packages never import from `apps/`.
3. Small helpers stay with the code that uses them instead of getting a package of their own.
4. A package that has both sides keeps its client code (browser and React Native) under `src/client/`, which never imports server code, so apps bundle only what they use.

## Adding a product

1. Create its packages under `apps/<product>/<part>`, named `@jrposada/<product>-<part>`.
2. Build its backend on the packages above (see `apps/fit-log/backend/src/index.ts` and `src/api/server.ts`). Keep code only that product uses inside `apps/<product>/`. Move code to `packages/<name>` once a second product needs it.
3. Run `pnpm install`. The workspace globs (`apps/*/*`, `packages/*`) already pick up the new packages.
4. New packages are never released by default: `ignorePackages` in `.multi-releaserc.json` ignores everything but `apps/fit-log/backend`. To release a deployable (for example `apps/dow4/backend`), change the globs so they skip it (e.g. replace `apps/!(fit-log)/**` with `apps/!(fit-log|dow4)/**` and add `apps/dow4/!(backend)`). Then add a `rootFiles` entry for its shared code, and give it its own image and deploy jobs in `.github/workflows/release.yml`.
5. Add its backend to the shared stack: a `<product>-backend` service in `infra/docker-compose.prod.yml` with its own `DATABASE_ENDPOINT` database, its routes in `infra/caddy/Caddyfile`, and a client for it in the Keycloak realm.

## Contributing

Branch from `beta` and open pull requests against `beta`, not `main`. Merging `beta` into `main` releases to production. See the [developer guide](CONTRIBUTING.md).

## Docs

- [Developer guide](CONTRIBUTING.md)
- [Deploying a new version](docs/deploy.md)
- [Infrastructure](docs/infrastructure.md)
- [Server setup](docs/server-setup.md)
