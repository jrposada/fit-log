# Deploying a new version

Feature PRs are squash-merged into `beta`, which publishes prereleases without deploying. Merging `beta` into `main` releases and deploys to production.

## 1. Before you start

Merging to `main` deploys immediately; there is no approval step. If the release needs any of these, do them first:

- New or changed variables: edit `/opt/fit-log/backend/.env.prod` on the server ([variables](infrastructure.md#environment-variables)).
- Realm changes: [change the realm](infrastructure.md#change-the-realm). Editing the export file alone does nothing.
- A new Mongo or Redis major: take a snapshot ([runbook](infrastructure.md#upgrade-mongo-or-redis)).

## 2. Deploy

1. Check that `beta` has a `feat`, a `fix` or a breaking change. `docs`, `chore` and `ci` release nothing.

   ```bash
   git fetch origin
   git log --oneline origin/main..origin/beta
   ```

2. Open the release PR. Keep this title: semantic-release reads it too, so a `feat` or `fix` title would count towards the version.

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
gh release view                                              # the new vX.Y.Z
curl https://api.jrposada.dev/health                         # {"status":"ok"}
```

`/health` does not report the version. If the run is green but skipped its `image` and `deploy` jobs, nothing was released and the old version is still running.

To check login and the API too, see [detailed checks](infrastructure.md#detailed-checks).

## 4. Sync beta with main

Do this right after the merge: `beta` needs the new stable tag, or prereleases would probably keep numbering from the old version.

1. Update `beta`. GitHub deletes it when the release PR merges; this also recreates it.

   ```bash
   git fetch origin
   git push origin origin/main:refs/heads/beta
   ```

   If the push is rejected, `beta` has commits that `main` lacks. Don't force it; merge instead:

   ```bash
   git switch beta && git pull --ff-only origin beta
   git merge origin/main
   git push origin beta
   ```

2. Move open feature PRs back to `beta`. Deleting `beta` points them at `main`, where merging one would deploy it.

   ```bash
   gh pr list --base main
   gh pr edit <number> --base beta
   ```

## 5. If it fails, roll back or redeploy

- **The `deploy` job failed:** the release and its image exist. Fix forward with a new `fix`, or roll back.
- **The `image` job failed:** there is no image to deploy yet. Use **Re-run failed jobs** on that run.
- **Roll back, redeploy, or deploy a prerelease:** run **Release** by hand with an existing version, without the `v` (e.g. `1.2.0` or `1.3.0-beta.1`).

  ```bash
  gh release list
  gh run list --workflow release.yml   # a release still queued would deploy over a rollback
  gh workflow run release.yml --ref main -f version=<version>
  ```

  A rollback does not restore data or `.env.prod`.

## Not covered by a deploy

The mobile and web apps. For mobile, see [mobile app build](infrastructure.md#mobile-app-build).

## See also

- [Server setup](server-setup.md): one-time setup of a new server.
- [Infrastructure](infrastructure.md): what runs where, variables, backups and runbooks.
