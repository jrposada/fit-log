# Server setup

Done once per server; not needed to [deploy a version](deploy.md). `<host>` below is `api.jrposada.dev` (domain registered at GoDaddy) and `<realm>` the Keycloak realm (`KEYCLOAK_REALM`).

## 1. Hostinger VPS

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

## 2. Firewall

The VPS accepts all ports unless you add firewall rules. To restrict it, in hPanel → VPS → **Security → Firewall**, create a ruleset that accepts TCP 22, 80 and 443 (and UDP 443 for HTTP/3), and activate it. Port 80 must stay open: Let's Encrypt validates over it, and Caddy redirects it to HTTPS.

## 3. DNS at GoDaddy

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

## 4. VPS prep and env file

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

3. Create `/opt/fit-log/backend/.env.prod` (owned by `deploy`, `chmod 600`) with the [environment variables](infrastructure.md#environment-variables). The deploy stops with an error if it is missing.

4. Create the GitHub environment `production` (repo → Settings → Environments) and its secrets. Check the scanned host key against the VPS's own fingerprint (`ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub` on the VPS vs `ssh-keygen -lf known_hosts` locally):

   ```bash
   ssh-keyscan -t ed25519 <vps-ip> > known_hosts
   gh secret set VPS_HOST --env production --body '<vps-ip>'
   gh secret set VPS_USER --env production --body deploy
   gh secret set VPS_SSH_KEY --env production < fit-log-deploy
   gh secret set VPS_KNOWN_HOSTS --env production < known_hosts
   ```

   Then delete the local `fit-log-deploy` private key.

## 5. Start the stack

Run **Release** by hand: Actions → Release → Run workflow on `main`, with `version` set to the latest release, without the `v` (e.g. `0.1.0`). To follow Caddy on the VPS:

```bash
cd /opt/fit-log/backend
docker compose -f docker-compose.prod.yml --env-file .env.prod --env-file release.env logs -f caddy
```

Wait until Caddy logs that it obtained the certificate for `<host>`.

On a first start Keycloak answers `/auth` with 502 for about 1–2 minutes while it starts and imports the realm. Once the stack is up, `https://<host>/health` returns `{"status":"ok"}`.

## 6. Create your account

Registration is off and the realm has no users. Open `https://<host>/auth/admin`, sign in with `KEYCLOAK_ADMIN` / `KEYCLOAK_ADMIN_PASSWORD`, switch to `<realm>`, and create your user under **Users**. Set a non-temporary password under **Credentials**, and fill in email, first name and last name (the backend requires `email` and `name` claims).

Then run the [detailed checks](infrastructure.md#detailed-checks).
