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
  backend-core/     @jrposada/backend-core
  common/           @jrposada/common
  moonboard-sdk/    @jrposada/moonboard-sdk
```

- `apps/<product>/<part>` holds one product's packages, including libraries only that product uses.
- `packages/<name>` holds code shared across products.
  - `backend-core`: what every backend runs on: the Express server and `/health`, logger and trace ids, HTTP errors, request validation, Keycloak token checks, the Mongo connection and helpers, Redis and the jobs manager.
  - `common`: code for backends and frontends alike, such as `assert`, `batch` and the API response type.

## Adding a product

1. Create its packages under `apps/<product>/<part>`, named `@jrposada/<product>-<part>`.
2. Build its backend on `@jrposada/backend-core` (see `apps/fit-log/backend/src/index.ts` and `src/api/server.ts`). Keep code only that product uses inside `apps/<product>/`. Move code to `packages/<name>` once a second product needs it.
3. Run `pnpm install`. The workspace globs (`apps/*/*`, `packages/*`) already pick up the new packages.
4. New packages are never released by default: `ignorePackages` in `.multi-releaserc.json` ignores everything but `apps/fit-log/backend`. To release a deployable (for example `apps/dow4/backend`), change the globs so they skip it (e.g. replace `apps/!(fit-log)/**` with `apps/!(fit-log|dow4)/**` and add `apps/dow4/!(backend)`). Then add a `rootFiles` entry for its shared code, and give it its own image and deploy jobs in `.github/workflows/release.yml`.

## Contributing

Branch from `beta` and open pull requests against `beta`, not `main`. Merging `beta` into `main` releases to production. See the [developer guide](CONTRIBUTING.md).

## Docs

- [Developer guide](CONTRIBUTING.md)
- [Deploying a new version](docs/deploy.md)
- [Infrastructure](docs/infrastructure.md)
- [Server setup](docs/server-setup.md)
