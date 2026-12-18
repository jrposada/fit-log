# Infrastructure

Reference and runbooks for the production server. To deploy a version, see [deploy.md](deploy.md); to set up a new server, see [server-setup.md](server-setup.md).

## What runs where

The production backend runs as a docker compose stack on a Hostinger VPS (KVM 1: 1 vCPU, 4 GB RAM, 50 GB disk, x86), behind Caddy for HTTPS. `<host>` below is `api.jrposada.dev` (domain registered at GoDaddy) and `<realm>` the Keycloak realm (`KEYCLOAK_REALM`, URL-encoded in URLs).

| Path                   | Served by                |
| ---------------------- | ------------------------ |
| `https://<host>/api`   | backend                  |
| `https://<host>/files` | backend (uploaded files) |
| `https://<host>/auth`  | Keycloak                 |

Only Caddy publishes ports (80, 443). Mongo, Redis, Postgres and Keycloak are reachable only over the compose network. Caddy obtains and renews the TLS certificate itself; there is nothing else to install.

Files: `apps/fit-log/backend/docker-compose.prod.yml`, `apps/fit-log/backend/deploy/Caddyfile`, `apps/fit-log/backend/keycloak/realm-export.prod.json`.

The backend image is `ghcr.io/jrposada/fit-log-backend`. The **Release** workflow (`.github/workflows/release.yml`) builds it; it is never built on the VPS. Every release is tagged `:X.Y.Z`; `:latest` is the last `main` release and `:beta` the last `beta` prerelease. The GHCR package is public, so the VPS pulls it without `docker login`.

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

The app reads its backend URLs at build time (`EXPO_PUBLIC_*`), so it must be rebuilt after the host changes. Use these values in `apps/fit-log/mobile/.env` for the production build:

```bash
EXPO_PUBLIC_API_BASE_URL=https://api.jrposada.dev/api
EXPO_PUBLIC_KEYCLOAK_URL=https://api.jrposada.dev/auth
EXPO_PUBLIC_KEYCLOAK_REALM="FIT Log"
EXPO_PUBLIC_KEYCLOAK_CLIENT_ID=fit-log-mobile
```

Then sign in on the device and upload an image to confirm the whole path.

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

### Change the realm

`--import-realm` skips a realm that already exists, so edits to `realm-export.prod.json` have no effect after the first boot. Either make the change in the admin console, or reset Keycloak's database. The reset imports the export file already on the server, so if a release changes that file, reset only after its deploy. **The reset deletes all Keycloak users**:

```bash
cd /opt/fit-log/backend
docker compose -f docker-compose.prod.yml --env-file .env.prod --env-file release.env down
docker volume rm backend_keycloak-db-data   # <compose project>_keycloak-db-data; see `docker volume ls`
docker compose -f docker-compose.prod.yml --env-file .env.prod --env-file release.env up -d
```
