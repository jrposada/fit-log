# Project Architecture Guide

## Repository Layout
This is a multi-product monorepo (pnpm workspaces):

```
apps/<product>/<part>   one product's packages, e.g. apps/fit-log/backend
packages/server/<name>  backend-only shared code, e.g. packages/server/api (@jrposada/server-api)
packages/client/<name>  frontend-only shared code, e.g. packages/client/auth (@jrposada/client-auth)
packages/contract       types backends and apps share, e.g. ApiResponse
infra/                  the stacks every product shares: production (compose, Caddy, Keycloak realm) and local dev
```

Packages are named for one job each, not for the library behind it; never add a core, common, utils or shared package. Backend and frontend code never share a package or import each other; ESLint enforces it (see the README). Code only one product uses lives in `apps/<product>/`; move it to `packages/` once a second product needs it. The sections below describe fit-log (`apps/fit-log/`).

## Tech Stack
- **Backend**: Node.js with TypeScript
- **Frontend**: React with TypeScript
- **Database**: MongoDB
- **Shared Code**: `apps/fit-log/shared/` and `apps/fit-log/shared-react/` directories

## Code Organization

### API Endpoints
- **Location**: `apps/fit-log/backend/src/api/<model-name>/*.ts`
- **Convention**: RESTful API design
- **Pattern**: Each model has its own directory with route handlers

### Database Models
- **Location**: `apps/fit-log/backend/src/data/models/<model-name>.ts`
- **Pattern**: Mongoose schemas and models
- **Naming**: PascalCase for model names

### API Public Types
- **Location**: `apps/fit-log/shared/models/<model-name>.ts`
- **Tests**: Type validations in `apps/fit-log/shared/models/<model-name>.test.ts`
- **Purpose**: Shared TypeScript interfaces/types between frontend and backend

### React API Hooks
- **Location**: `apps/fit-log/shared-react/api/<model-name>/*.ts`
- **Pattern**: Custom React hooks for API interactions
- **Naming**: Use hooks prefix (e.g., `useGetClimbs`, `useCreateLocation`)

## Development Workflow

### Adding a New Feature
1. Define types in `apps/fit-log/shared/models/<model-name>.ts`
2. Create DB model in `apps/fit-log/backend/src/data/models/<model-name>.ts`
3. Implement API routes in `apps/fit-log/backend/src/api/<model-name>/*.ts`
4. Create React hooks in `apps/fit-log/shared-react/api/<model-name>/*.ts`
5. Add tests as needed

### Branches and Pull Requests
- Branch from `origin/beta` and open PRs against `beta` (`gh pr create --base beta`), even though the GitHub default branch is `main`
- Squash-merge feature PRs into `beta`: `feat` and `fix` publish a prerelease without deploying
- Only `beta` → `main` PRs and hotfixes (`docs/deploy.md`, Hotfix) target `main`. Release PRs are merged with a merge commit, hotfixes squash-merged; both release and deploy to production. Open one only when asked
- See `docs/deploy.md` for the release flow

### Key Conventions
- Follow RESTful conventions for API endpoints
- Maintain type safety across frontend/backend boundary
- Keep shared types in `apps/fit-log/shared/` directory
- Validate types with tests in `*.test.ts` files
