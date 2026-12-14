# Deploying the backend

See also [server setup](server-setup.md) and [infrastructure](infrastructure.md).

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
