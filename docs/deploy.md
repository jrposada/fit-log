# Deploying the backend

The production backend runs as a docker compose stack on a Hostinger VPS (KVM 1: 1 vCPU, 4 GB RAM, 50 GB disk, x86), behind Caddy for HTTPS. `<host>` below is `api.jrposada.dev` (domain registered at GoDaddy) and `<realm>` the Keycloak realm (`KEYCLOAK_REALM`, URL-encoded in URLs).

| Path                   | Served by                |
| ---------------------- | ------------------------ |
| `https://<host>/api`   | backend                  |
| `https://<host>/files` | backend (uploaded files) |
| `https://<host>/auth`  | Keycloak                 |

Only Caddy publishes ports (80, 443). Mongo, Redis, Postgres and Keycloak are reachable only over the compose network. Caddy obtains and renews the TLS certificate itself; there is nothing else to install.

Files: `packages/backend/docker-compose.prod.yml`, `packages/backend/deploy/Caddyfile`, `packages/backend/keycloak/realm-export.prod.json`.

The backend image (`ghcr.io/jrposada/fit-log-backend:latest`) is built by the manual **Backend image** workflow (`.github/workflows/backend-image.yml`). It is never built on the VPS. Make the GHCR package public, or run `docker login ghcr.io` on the VPS.

## Status and next steps

Done:

- [x] Hostinger account created.

To do, in order:

1. [ ] **Build the image for x86.** The workflow still builds `linux/arm64` on `ubuntu-24.04-arm` (for the old Oracle VM). Hostinger is x86: change `runs-on` to `ubuntu-24.04` and `platforms` to `linux/amd64`, then run the workflow. Without this, `compose pull` fails with `no matching manifest for linux/amd64`.
2. [ ] **Make the GHCR package public** (GitHub → Packages → `fit-log-backend` → Package settings), or plan to `docker login ghcr.io` on the VPS.
3. [ ] **Create the VPS** — [step 1](#1-hostinger-vps).
4. [ ] **Open the firewall** — [step 2](#2-firewall).
5. [ ] **Point `api.jrposada.dev` at it** — [step 3](#3-dns-at-godaddy).
6. [ ] **Clone, env file, start, create your user** — steps 4–6, then [Verifying](#verifying).
7. [ ] **Turn on backups** in hPanel (VPS → Backups; weekly backups should be included in the plan — confirm). Nothing else backs up Mongo, Keycloak users or uploads.
8. [ ] **Rebuild the mobile app** against production — [Mobile app](#mobile-app).
9. [ ] **Before the plan renews:** the intro price is tied to the prepaid term; renewal is about $11.99/month. Decide then whether to renew, change plan or move.

Later, optional: pin `mongo:latest` / `redis:latest` in `docker-compose.prod.yml` to the running major versions, so a `pull` can't silently upgrade Mongo; a deploy workflow that runs the [Updating](#updating) commands over SSH.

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

### 4. Repo and env file

```bash
git clone https://github.com/jrposada/fit-log.git
cd fit-log/packages/backend
```

`docker-compose.prod.yml` reads `packages/backend/.env.prod`, both for compose interpolation (`--env-file`) and as the backend's `env_file`. A deploy workflow will generate it from GitHub secrets; until that exists, create it by hand with these variables:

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

```bash
docker compose -f docker-compose.prod.yml --env-file .env.prod up -d
docker compose -f docker-compose.prod.yml --env-file .env.prod logs -f caddy
```

Wait until Caddy logs that it obtained the certificate for `<host>`.

### 6. Create your account

Registration is off and the realm has no users. Open `https://<host>/auth/admin`, sign in with `KEYCLOAK_ADMIN` / `KEYCLOAK_ADMIN_PASSWORD`, switch to `<realm>`, and create your user under **Users**. Set a non-temporary password under **Credentials**, and fill in email, first name and last name (the backend requires `email` and `name` claims).

## Updating

After publishing a new image with the **Backend image** workflow:

```bash
cd fit-log
git pull
cd packages/backend
docker compose -f docker-compose.prod.yml --env-file .env.prod pull
docker compose -f docker-compose.prod.yml --env-file .env.prod up -d
```

## Changing the realm

`--import-realm` skips a realm that already exists, so edits to `realm-export.prod.json` have no effect after the first boot. Either make the change in the admin console, or reset Keycloak's database. **That deletes all Keycloak users**:

```bash
docker compose -f docker-compose.prod.yml --env-file .env.prod down
docker volume rm backend_keycloak-db-data   # <compose project>_keycloak-db-data; see `docker volume ls`
docker compose -f docker-compose.prod.yml --env-file .env.prod up -d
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
