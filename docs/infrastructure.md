# Infrastructure

Reference and runbooks for the production server. To deploy a version, see [deploy.md](deploy.md); to set up a new server, see [server-setup.md](server-setup.md).

## What runs where

The production backend runs as a docker compose stack on a Hostinger VPS (KVM 1: 1 vCPU, 4 GB RAM, 50 GB disk, x86), behind Caddy for HTTPS. `<host>` below is `api.jrposada.dev` (domain registered at GoDaddy) and `<realm>` the Keycloak realm (`KEYCLOAK_REALM`, URL-encoded in URLs).

| Path                   | Served by                |
| ---------------------- | ------------------------ |
| `https://<host>/api`   | fit-log backend          |
| `https://<host>/files` | fit-log backend (files)  |
| `https://<host>/auth`  | Keycloak                 |

Only Caddy publishes ports (80, 443). Mongo, Redis, Postgres and Keycloak are reachable only over the compose network. Caddy obtains and renews the TLS certificate itself; there is nothing else to install.

The stack is the platform's, not one product's, and lives in `infra/`: `infra/docker-compose.prod.yml`, `infra/caddy/Caddyfile` and `infra/keycloak/realm-export.prod.json`. Caddy, Mongo, Redis and Keycloak run once and are shared. Each product adds its own backend service (`fit-log-backend` today), its routes in the Caddyfile, and its own Mongo database. The local dev stack sits beside it in `infra/docker-compose.dev.yml` and `infra/keycloak/realm-export.dev.json` and is never deployed.

On the VPS the stack still runs from `/opt/fit-log/backend`. The compose file pins the project name to `backend` (`name: backend`), so its volumes stay `backend_<volume>` wherever the folder is. Moving the folder later (for example to `/opt/platform`) only needs the files and `.env.prod` moved, plus the path updated in `release.yml` and `deploy-backend.sh`.

The backend image is `ghcr.io/jrposada/fit-log-backend`. The **Release** workflow (`.github/workflows/release.yml`) builds it; it is never built on the VPS. Every release is tagged `:X.Y.Z`; `:latest` is the last `main` release and `:beta` the last `beta` prerelease. The GHCR package is public, so the VPS pulls it without `docker login`.

Releases are tagged `fit-log-backend@X.Y.Z` (prereleases `fit-log-backend@X.Y.Z-beta.N`); which commits release is in [deploy.md](deploy.md). The release config is `.multi-releaserc.json` (which packages, tag format, `rootFiles`) plus `.releaserc` (branches and plugins, shared by every released package). Releases are opt-in: `ignorePackages` ignores every package except `apps/fit-log/backend` by glob, so a new package never releases on its own. To release another deployable, narrow the globs so they no longer match its directory (see the root README, "Adding a product").

The deploy job reads the four VPS secrets (`VPS_HOST`, `VPS_USER`, `VPS_SSH_KEY`, `VPS_KNOWN_HOSTS`) as repository secrets; it uses no GitHub environment.

## Environment variables

`docker-compose.prod.yml` reads `.env.prod`, both for compose interpolation (`--env-file`) and as the backend's `env_file`. `release.env` holds the deployed version (`BACKEND_TAG=<version>`), so manual compose commands need both `--env-file` flags. Variables for `.env.prod`:

| Variable                     | Description                                                                                                  |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `FITLOG_HOST`                | Public hostname, without scheme. Caddy requests the certificate for it.                                      |
| `KEYCLOAK_ENDPOINT`          | Public Keycloak URL: `https://<host>/auth`. Also Keycloak's `KC_HOSTNAME_URL`, so it becomes the JWT issuer. |
| `KEYCLOAK_INTERNAL_ENDPOINT` | Keycloak URL on the compose network, including `/auth`. The backend fetches signing keys from it.            |
| `KEYCLOAK_REALM`             | Realm name, as in `realm-export.prod.json`.                                                                  |
| `KEYCLOAK_ADMIN`             | Bootstrap admin username for `https://<host>/auth/admin`.                                                    |
| `KEYCLOAK_ADMIN_PASSWORD`    | Secret. Bootstrap admin password.                                                                            |
| `KEYCLOAK_DB_PASSWORD`       | Secret. Password for Keycloak's Postgres database.                                                           |
| `PUBLIC_FILES_BASE_URL`      | Public base URL for uploaded files: `https://<host>/files`.                                                  |
| `DATABASE_ENDPOINT`          | Mongo connection string, using the `database` service.                                                       |
| `REDIS_ENDPOINT`             | Redis connection string, using the `redis` service.                                                          |
| `DATA_DIR`                   | Container path for uploaded files; mount point of the `backend-data` volume.                                 |

`KEYCLOAK_ENDPOINT` must be exactly `https://<host>/auth`. Keycloak puts it in every token's `iss` claim, and the backend rejects any token whose issuer differs.

`.env.prod` exists only on the VPS. It is gitignored; never commit it.

## Backups

Weekly Hostinger backups are on. Nothing else backs up Mongo, Keycloak users or uploads.

## Detailed checks

```bash
# OIDC discovery: issuer must be https://<host>/auth/realms/<realm>
curl -s "https://<host>/auth/realms/<realm>/.well-known/openid-configuration" | jq -r .issuer

# Protected endpoint: 401 without a token
curl -s -o /dev/null -w '%{http_code}\n' https://<host>/api/me

# ...and 200 with one
TOKEN=$(curl -s -X POST "https://<host>/auth/realms/<realm>/protocol/openid-connect/token" \
  -d grant_type=password -d client_id=fit-log-mobile \
  -d username=<email> -d password=<password> | jq -r .access_token)
curl -s -o /dev/null -w '%{http_code}\n' -H "Authorization: Bearer $TOKEN" https://<host>/api/me
```

Uploaded files are served from `https://<host>/files/...` (the `imageUrl` returned by `POST /api/images`). 3D reconstruction isn't available in this image: a submitted job ends `failed` and the backend keeps running.

## Mobile app build

The app reads its backend URLs at build time (`EXPO_PUBLIC_*`), so it must be rebuilt after the host changes. Use these values in `apps/fit-log/mobile/.env.production` (copy `.example.env.production`) for the production build:

```bash
EXPO_PUBLIC_API_BASE_URL=https://api.jrposada.dev/api
EXPO_PUBLIC_KEYCLOAK_URL=https://api.jrposada.dev/auth
EXPO_PUBLIC_KEYCLOAK_REALM="FIT Log"
EXPO_PUBLIC_KEYCLOAK_CLIENT_ID=fit-log-mobile
```

Then sign in on the device and upload an image to confirm the whole path. [mobile-release.md](mobile-release.md) has the steps to install it on an iPhone.

## Runbooks

### Upgrade Mongo or Redis

`docker-compose.prod.yml` pins Mongo and Redis to a major version (`mongo:9`, `redis:8`). Each deploy pulls their minor and patch updates; a new major only arrives by changing the tag. To move to one:

1. Read its upgrade notes, and take a snapshot in hPanel: older versions may not open the data afterwards, so rolling back the release isn't enough.
2. Mongo only: go one major at a time, and check that the feature compatibility version matches the running major:

   ```bash
   cd /opt/fit-log/backend
   docker compose -f docker-compose.prod.yml --env-file .env.prod --env-file release.env exec database \
     mongosh --quiet --eval 'db.adminCommand({ getParameter: 1, featureCompatibilityVersion: 1 })'
   ```

3. Change the tag in a `fix` PR and release it as in [deploy.md](deploy.md). Merging to `beta` deploys nothing; merging `beta` into `main` does, so take the snapshot before that merge.
4. Mongo only: once the new version runs well, raise it the same way with `db.adminCommand({ setFeatureCompatibilityVersion: "<major>.0", confirm: true })`.

### Switch to per-app release tags (one time)

Releases used to be tagged `vX.Y.Z`. To switch to `fit-log-backend@X.Y.Z`, in this order:

1. Copy the four `production` environment secrets (`VPS_HOST`, `VPS_USER`, `VPS_SSH_KEY`, `VPS_KNOWN_HOSTS`) into repository secrets: the deploy job no longer uses the environment.
2. Before merging the per-app release change, push the continuity tags and their notes, so releases continue from 0.1.x on `main` and `beta` instead of starting at 1.0.0:

   ```bash
   git tag fit-log-backend@0.1.0 4b65bc1 && git tag fit-log-backend@0.1.1-beta.1 40b6b78 \
     && git notes --ref 'semantic-release-fit-log-backend@0.1.0' add -m '{"channels":[null]}' 4b65bc1 \
     && git notes --ref 'semantic-release-fit-log-backend@0.1.1-beta.1' add -m '{"channels":["beta"]}' 40b6b78 \
     && git push origin fit-log-backend@0.1.0 fit-log-backend@0.1.1-beta.1 \
          'refs/notes/semantic-release-fit-log-backend@0.1.0' 'refs/notes/semantic-release-fit-log-backend@0.1.1-beta.1'
   ```

   semantic-release reads each tag's channel from its git note (`refs/notes/semantic-release-<tag>`): without the beta note, the first `beta` release ignores `fit-log-backend@0.1.1-beta.1`, aims for `0.1.1-beta.1` again and fails creating that tag.

3. Merge the per-app release change into `beta`. It releases prerelease `fit-log-backend@0.1.1-beta.2` and its image, without deploying: the monorepo move changed every file in `apps/fit-log/shared` since `0.1.0`.
4. The next `beta` → `main` release PR ([deploy.md](deploy.md)) releases and deploys `0.1.1`. It is the first production run of the new paths, image build and deploy: watch the Release run's **Health check** step and `https://api.jrposada.dev/health`.
5. Once a deploy is green, delete the empty `production` environment.

### Change the realm

`--import-realm` skips a realm that already exists, so edits to `realm-export.prod.json` have no effect after the first boot. Either make the change in the admin console, or reset Keycloak's database. The reset imports the export file already on the server, so if a release changes that file, reset only after its deploy. **The reset deletes all Keycloak users**:

```bash
cd /opt/fit-log/backend
docker compose -f docker-compose.prod.yml --env-file .env.prod --env-file release.env down
docker volume rm backend_keycloak-db-data   # <compose project>_keycloak-db-data; see `docker volume ls`
docker compose -f docker-compose.prod.yml --env-file .env.prod --env-file release.env up -d
```
