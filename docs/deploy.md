# Deploying the backend

The production backend runs as a docker compose stack on a Hostinger VPS (KVM 1: 1 vCPU, 4 GB RAM, 50 GB disk, x86), behind Caddy for HTTPS. `<host>` below is `api.jrposada.dev` (domain registered at GoDaddy) and `<realm>` the Keycloak realm (`KEYCLOAK_REALM`, URL-encoded in URLs).

| Path                   | Served by                |
| ---------------------- | ------------------------ |
| `https://<host>/api`   | backend                  |
| `https://<host>/files` | backend (uploaded files) |
| `https://<host>/auth`  | Keycloak                 |

Only Caddy publishes ports (80, 443). Mongo, Redis, Postgres and Keycloak are reachable only over the compose network. Caddy obtains and renews the TLS certificate itself; there is nothing else to install.

Files: `packages/backend/docker-compose.prod.yml`, `packages/backend/deploy/Caddyfile`, `packages/backend/keycloak/realm-export.prod.json`.

The backend image (`ghcr.io/jrposada/fit-log-backend`) is built by the **Release** workflow (`.github/workflows/release.yml`) on each release, tagged `:X.Y.Z` plus `:latest` for a `main` release or `:beta` for a `beta` prerelease. The same workflow deploys `main` releases to the VPS; see [Updating](#updating). The image is never built on the VPS. Make the GHCR package public, or run `docker login ghcr.io` on the VPS.

## Status and next steps

Done:

- [x] Hostinger account created.
- [x] **Image published** for `linux/amd64` by the manual image workflow that **Release** replaced. An older arm64-only `:latest` would make `compose pull` fail with `no matching manifest for linux/amd64`.
- [x] **GHCR package public**: the VPS pulls without `docker login`.
- [x] **VPS created** — [step 1](#1-hostinger-vps). The Docker template installed Ubuntu 26.04 LTS; the CPU is x86_64 (AMD EPYC).
- [x] **Firewall** — [step 2](#2-firewall).
- [x] **`api.jrposada.dev` points at the VPS** — [step 3](#3-dns-at-godaddy). The old `@`, `www` and `palworld-wiki` records were removed.
- [x] **One-time VPS prep** — [step 4](#4-vps-prep-and-env-file): `deploy` user, `/opt/fit-log/backend`, `.env.prod`, and the GitHub environment `production` with `VPS_HOST`, `VPS_USER`, `VPS_SSH_KEY`, `VPS_KNOWN_HOSTS`.
- [x] **"Allow merge commits"** enabled in repo settings (for `beta` → `main` only).
- [x] **First deploy: `v0.1.0`** by the **Release** workflow — [step 5](#5-start-the-stack). Verified: `https://api.jrposada.dev/health` returns `{"status":"ok"}`; `/api/me` returns 401 without a token; the Keycloak discovery issuer is `https://api.jrposada.dev/auth/realms/FIT%20Log`. From now on, **Release** copies the deploy files and restarts the stack on each release.

  On a first start Keycloak answers `/auth` with 502 for about 1–2 minutes while it starts and imports the realm.

To do, in order:

1. [ ] **Create your Keycloak user** — [step 6](#6-create-your-account).
2. [ ] **Turn on backups** in hPanel (VPS → Backups; weekly backups should be included in the plan — confirm). Nothing else backs up Mongo, Keycloak users or uploads.
3. [ ] **Rebuild the mobile app** against production — [Mobile app](#mobile-app).
4. [ ] **Before the plan renews:** the intro price is tied to the prepaid term; renewal is about $11.99/month. Decide then whether to renew, change plan or move.

## One-time setup

### 1. Hostinger VPS

1. In hPanel, set up the **KVM 1** VPS: an EU datacenter, OS template **Administrador de Docker** (Docker Manager: Ubuntu with Docker and the compose plugin preinstalled; the manager is just a page in hPanel). Don't pick a template with a control panel (Coolify, CyberPanel…): it would take ports 80/443.
2. Add your SSH public key, and set a root password as a fallback for hPanel's browser terminal.
3. Note the VPS's public IPv4 (and IPv6, if shown).
4. Check it:

   ```bash
   ssh root@<vps-ip>
   docker compose version
   ss -tlnp | grep -E ':(80|443)\b'   # must print nothing: Caddy needs both ports
   ```

   If the template ships without Docker, install it: `curl -fsSL https://get.docker.com | sh`.

### 2. Firewall

The VPS accepts all ports unless you add firewall rules. To restrict it, in hPanel → VPS → **Security → Firewall**, create a ruleset that accepts TCP 22, 80 and 443 (and UDP 443 for HTTP/3), and activate it. Port 80 must stay open: Let's Encrypt validates over it, and Caddy redirects it to HTTPS.

### 3. DNS at GoDaddy

In GoDaddy → My Products → `jrposada.dev` → **DNS**, add:

| Type   | Name  | Value           | TTL    |
| ------ | ----- | --------------- | ------ |
| `A`    | `api` | `<vps-ipv4>`    | 1 hour |
| `AAAA` | `api` | `<vps-ipv6>`    | 1 hour |

The `AAAA` record is optional, but if you add one it must be the VPS's IPv6, or certificate validation can fail. Check, from your machine:

```bash
dig +short api.jrposada.dev      # must print <vps-ipv4>
```

`.dev` is HSTS-preloaded: browsers only ever use HTTPS for it, so the site works only once Caddy has its certificate.

### 4. VPS prep and env file

The **Release** workflow deploys over SSH as a dedicated `deploy` user into `/opt/fit-log/backend`. Nothing is cloned on the VPS. Do this once.

1. On your machine, create a key pair used only by CI:

   ```bash
   ssh-keygen -t ed25519 -N '' -C fit-log-ci -f fit-log-deploy
   ```

2. On the VPS, as root, create the `deploy` user (key-only, in the `docker` group, which is root-equivalent) and the deploy directory:

   ```bash
   adduser --disabled-password --gecos '' deploy
   usermod -aG docker deploy
   install -d -m 700 -o deploy -g deploy /home/deploy/.ssh
   echo '<contents of fit-log-deploy.pub>' > /home/deploy/.ssh/authorized_keys
   chown deploy:deploy /home/deploy/.ssh/authorized_keys && chmod 600 /home/deploy/.ssh/authorized_keys
   mkdir -p /opt/fit-log/backend && chown deploy:deploy /opt/fit-log/backend
   ```

   The last path segment must stay `backend`: it is the compose project name, which names the volumes (`backend_keycloak-db-data`).

3. Create `/opt/fit-log/backend/.env.prod` (owned by `deploy`, `chmod 600`) with the variables below. The deploy stops with an error if it is missing.

4. Create the GitHub environment `production` (repo → Settings → Environments) and its secrets. Check the scanned host key against the VPS's own fingerprint (`ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub` on the VPS vs `ssh-keygen -lf known_hosts` locally):

   ```bash
   ssh-keyscan -t ed25519 <vps-ip> > known_hosts
   gh secret set VPS_HOST --env production --body '<vps-ip>'
   gh secret set VPS_USER --env production --body deploy
   gh secret set VPS_SSH_KEY --env production < fit-log-deploy
   gh secret set VPS_KNOWN_HOSTS --env production < known_hosts
   ```

   Then delete the local `fit-log-deploy` private key.

`docker-compose.prod.yml` reads `.env.prod`, both for compose interpolation (`--env-file`) and as the backend's `env_file`. It also reads `release.env` (`BACKEND_TAG=<version>`), which the deploy writes, so the stack always runs the deployed version. Variables for `.env.prod`:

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

### 5. Start the stack

Run **Release** by hand (Actions → Release → Run workflow on `main`) with `version` set to the latest release (e.g. `0.1.0`), or merge a `feat`/`fix` PR. The deploy copies the deploy files, writes `release.env`, starts the stack and waits for `https://<host>/health` to answer `{"status":"ok"}`. To follow Caddy on the VPS:

```bash
cd /opt/fit-log/backend
docker compose -f docker-compose.prod.yml --env-file .env.prod --env-file release.env logs -f caddy
```

Wait until Caddy logs that it obtained the certificate for `<host>`.

### 6. Create your account

Registration is off and the realm has no users. Open `https://<host>/auth/admin`, sign in with `KEYCLOAK_ADMIN` / `KEYCLOAK_ADMIN_PASSWORD`, switch to `<realm>`, and create your user under **Users**. Set a non-temporary password under **Credentials**, and fill in email, first name and last name (the backend requires `email` and `name` claims).

## Updating

Releases come from commit messages (Conventional Commits; PR titles, since PRs are squash-merged):

- Merging a `feat` or `fix` PR to `main` publishes GitHub Release `vX.Y.Z`, pushes image `:X.Y.Z` and `:latest`, and deploys it. `docs`, `chore` and `ci` merges release nothing.
- Pushing to `beta` publishes prerelease `vX.Y.Z-beta.N` and image `:X.Y.Z-beta.N` and `:beta`, without deploying. To put one on the VPS, run **Release** by hand with that `version`.
- To redeploy or roll back, run **Release** by hand with `version` set to an existing release (e.g. `1.2.0`). It deploys with that release's own compose file, Caddyfile and deploy script, so `0.1.0` has none of the steps below.

On the VPS, each deploy:

- Recreates Caddy if its container doesn't see the new Caddyfile. The file is bind-mounted on its own, so replacing it on disk isn't enough. HTTPS drops for a few seconds.
- Keeps the deployed backend image and the 2 most recently built others, and removes the rest. Rolling back further still works: the image is pulled again from GHCR.

**Release** runs go one at a time, and waiting ones queue (up to 100) instead of replacing each other. A release queued after a rollback therefore deploys over it.

Feature PRs are squash-merged. A `beta` → `main` PR is merged with a **merge commit** (needs "Allow merge commits" in the repo settings): squashing it would rewrite beta's commits, so semantic-release would lose the beta release history and only the squash title would decide the version.

If a deploy fails after the image was pushed, the release still exists: fix forward, or roll back by running **Release** with the previous version.

### Database versions

`docker-compose.prod.yml` pins Mongo and Redis to a major version (`mongo:9`, `redis:8`). Each deploy pulls their minor and patch updates; a new major only arrives by changing the tag. To move to one:

1. Read its upgrade notes, and take a snapshot in hPanel: older versions may not open the data afterwards, so rolling back the release isn't enough.
2. Mongo only: go one major at a time, and check that the feature compatibility version matches the running major:

   ```bash
   cd /opt/fit-log/backend
   docker compose -f docker-compose.prod.yml --env-file .env.prod --env-file release.env exec database \
     mongosh --quiet --eval 'db.adminCommand({ getParameter: 1, featureCompatibilityVersion: 1 })'
   ```

3. Change the tag in a `fix` PR, so that it is released and deployed.
4. Mongo only: once the new version runs well, raise it the same way with `db.adminCommand({ setFeatureCompatibilityVersion: "<major>.0", confirm: true })`.

## Changing the realm

`--import-realm` skips a realm that already exists, so edits to `realm-export.prod.json` have no effect after the first boot. Either make the change in the admin console, or reset Keycloak's database. **That deletes all Keycloak users**:

```bash
cd /opt/fit-log/backend
docker compose -f docker-compose.prod.yml --env-file .env.prod --env-file release.env down
docker volume rm backend_keycloak-db-data   # <compose project>_keycloak-db-data; see `docker volume ls`
docker compose -f docker-compose.prod.yml --env-file .env.prod --env-file release.env up -d
```

## Verifying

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

## Mobile app

The app reads its backend URLs at build time (`EXPO_PUBLIC_*`), so it must be rebuilt after the host changes. Use these values in `packages/app-mobile/.env` for the production build:

```bash
EXPO_PUBLIC_API_BASE_URL=https://api.jrposada.dev/api
EXPO_PUBLIC_KEYCLOAK_URL=https://api.jrposada.dev/auth
EXPO_PUBLIC_KEYCLOAK_REALM="FIT Log"
EXPO_PUBLIC_KEYCLOAK_CLIENT_ID=fit-log-mobile
```

Then sign in on the device and upload an image to confirm the whole path.
