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
packages/
  api-contract/     @jrposada/api-contract
  http-server/      @jrposada/http-server
  jobs/             @jrposada/jobs
  keycloak-auth/    @jrposada/keycloak-auth
  logger/           @jrposada/logger
  mongo/            @jrposada/mongo
  moonboard-sdk/    @jrposada/moonboard-sdk
```

- `apps/<product>/<part>` holds one product's packages, including libraries only that product uses.
- `packages/<name>` holds code shared across products, one job per package:

  | Package         | What it does                                                            |
  | --------------- | ----------------------------------------------------------------------- |
  | `logger`        | Logger and request context (trace ids)                                  |
  | `http-server`   | Express server, `/health`, `HttpError`, request handler and middlewares |
  | `keycloak-auth` | Keycloak JWT verification                                               |
  | `mongo`         | Mongo connection, upsert and refs helpers                               |
  | `jobs`          | Redis connection and BullMQ jobs manager                                |
  | `api-contract`  | Types the API and its clients share, such as the response envelope      |

### Rules for `packages/`

1. A package is named for what it does. If the only honest name is core, common, utils, shared or misc, it doesn't become a package.
2. Only product-agnostic code moves here. Packages never import from `apps/`.
3. Small helpers stay with the code that uses them instead of getting a package of their own.

## Adding a product

1. Create its packages under `apps/<product>/<part>`, named `@jrposada/<product>-<part>`.
2. Build its backend on the packages above (see `apps/fit-log/backend/src/index.ts` and `src/api/server.ts`). Keep code only that product uses inside `apps/<product>/`. Move code to `packages/<name>` once a second product needs it.
3. Run `pnpm install`. The workspace globs (`apps/*/*`, `packages/*`) already pick up the new packages.
4. New packages are never released by default: `ignorePackages` in `.multi-releaserc.json` ignores everything but `apps/fit-log/backend`. To release a deployable (for example `apps/dow4/backend`), change the globs so they skip it (e.g. replace `apps/!(fit-log)/**` with `apps/!(fit-log|dow4)/**` and add `apps/dow4/!(backend)`). Then add a `rootFiles` entry for its shared code, and give it its own image and deploy jobs in `.github/workflows/release.yml`.

## Contributing

Branch from `beta` and open pull requests against `beta`, not `main`. Merging `beta` into `main` releases to production. See the [developer guide](CONTRIBUTING.md).

## Docs

- [Developer guide](CONTRIBUTING.md)
- [Deploying a new version](docs/deploy.md)
- [Infrastructure](docs/infrastructure.md)
- [Server setup](docs/server-setup.md)
