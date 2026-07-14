# Branching strategy: GitHub Flow

`develop` is this repo's trunk branch (there is no separate `main`) — it is
always deployable. Nobody commits to `develop` directly; every change lands
via pull request.

## Workflow

1. Branch off `develop`:
   - `feature/<short-description>` — new functionality
   - `fix/<short-description>` — bug fixes
   - `chore/<short-description>` — tooling, dependencies, CI, docs
2. Open a PR early and push commits as you go.
3. CI must pass before merge. Currently that's
   [`backend-ci`](.github/workflows/backend-ci.yml) (fmt, clippy, test,
   build) for changes under `backend/`.
4. Squash-merge into `develop` once approved, then delete the branch.
5. Tag releases from `develop` (e.g. `v0.1.0`) when cutting a deployable
   version.

## Branch protection

Not yet configured on GitHub — set this up in the repo's branch protection
rules for `develop`:
- Require a pull request before merging
- Require `backend-ci`'s jobs to pass
- Require branches to be up to date before merging
