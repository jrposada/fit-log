# Deploying a new version

Feature PRs are squash-merged into `beta`, which publishes prereleases without deploying. Merging `beta` into `main` releases and deploys to production.

Only the backend is released, as GitHub Release and git tag `fit-log-backend@X.Y.Z` (`fit-log-backend@X.Y.Z-beta.N` on `beta`). multi-semantic-release decides by commit type and path:

- Commits under `apps/fit-log/backend` release by type: `feat` → minor, `fix` → patch, a breaking change → major. `docs`, `chore`, `ci` and the like release nothing.
- Any commit that touches `apps/fit-log/shared`, `infra`, the backend's packages under `packages/` (listed in `.multi-releaserc.json`), `.github/scripts/deploy-backend.sh` or `pnpm-workspace.yaml`, **whatever its type** (`chore` and `docs` included), releases a backend **patch**. A `feat` touching only shared is a patch too. A `pnpm-lock.yaml` change does the same, but only when it changes the backend's production dependencies.
- Commits that touch only other paths release nothing.

## 1. Before you start

Merging to `main` deploys immediately; there is no approval step. If the release needs any of these, do them first:

- New or changed variables: edit `/opt/fit-log/backend/.env.prod` on the server ([variables](infrastructure.md#environment-variables)).
- Realm changes: make them in the admin console. Don't reset Keycloak's database yet: until the deploy, the server still has the old export file ([change the realm](infrastructure.md#change-the-realm)).
- A new Mongo or Redis major: take a snapshot ([runbook](infrastructure.md#upgrade-mongo-or-redis)).

## 2. Deploy

1. Check that `beta` has a change that releases the backend, by the rules above.

   ```bash
   git fetch origin
   git log --oneline origin/main..origin/beta
   ```

2. Open the release PR. Keep this title: multi-semantic-release reads it too, so a `feat` or `fix` title would count towards the version.

   ```bash
   gh pr create --base main --head beta --title 'chore: release' --body ''
   ```

3. Merge it with a merge commit. Never squash: the title alone would then decide the version.

   ```bash
   gh pr merge <number> --merge
   ```

## 3. Check it worked

```bash
gh run list --workflow release.yml --branch main --limit 1   # completed, success
gh release view                                              # the new fit-log-backend@X.Y.Z
curl https://api.jrposada.dev/health                         # {"status":"ok"}
```

`/health` does not report the version. If the run is green but skipped its `image` and `deploy` jobs, nothing was released and the old version is still running.

To check login and the API too, see [detailed checks](infrastructure.md#detailed-checks).

## 4. If it fails, roll back or redeploy

- **The `deploy` job failed:** the release and its image exist. Fix forward with a new `fix`, or roll back.
- **The `image` job failed:** there is no image to deploy yet. Use **Re-run failed jobs** on that run.
- **Roll back, redeploy, or deploy a prerelease:** run **Release** by hand with an existing version, without the `fit-log-backend@` prefix (e.g. `1.2.0` or `1.3.0-beta.1`). It checks out tag `fit-log-backend@<version>`, so only those tags can be deployed: the two continuity tags from the [switch to per-app tags](infrastructure.md#switch-to-per-app-release-tags-one-time) (`0.1.0`, `0.1.1-beta.1`) and every later release. Older `vX.Y.Z` releases can't.

  ```bash
  gh release list
  gh run list --workflow release.yml   # a release still queued would deploy over a rollback
  gh workflow run release.yml --ref main -f version=<version>
  ```

  A rollback does not restore data or `.env.prod`. Prerelease numbers can lag behind: `0.1.1-beta.2` may be newer than `0.1.1`.

## 5. Hotfix

For a fix that can't wait for what is on `beta`. This is the only time anything goes from `main` to `beta`.

1. Branch from `main` and commit the fix.

   ```bash
   git fetch origin
   git switch --no-track -c fix/<name> origin/main
   ```

2. Open a `fix` PR into `main` and squash-merge it. This deploys immediately.

   ```bash
   git push -u origin fix/<name>
   gh pr create --base main --title 'fix: <description>' --body ''
   gh pr merge <number> --squash
   ```

3. [Check it worked](#3-check-it-worked).
4. Merge `main` into `beta`, which otherwise lacks the fix. Use a `chore/` branch: the commit hook rejects commits on `beta` if you have conflicts to resolve.

   ```bash
   git fetch origin
   git switch --no-track -c chore/merge-<name> origin/beta
   git merge origin/main
   git push origin HEAD:beta
   ```

## Not covered by a deploy

The mobile and web apps. For mobile, see [mobile app build](infrastructure.md#mobile-app-build).

## See also

- [Server setup](server-setup.md): one-time setup of a new server.
- [Infrastructure](infrastructure.md): what runs where, variables, backups and runbooks.
