# EPCI Workspace

Desktop workspace for EPCI work: a thread list, a chat, and document editors. Sign-in goes through Keska auth before the shell is shown. Workspace data comes from a Connect API. The process that serves it today is an in-memory mock, so a real backend can replace the upstream without changing the renderer.

## Layout

| Path | Role |
|------|------|
| `apps/desktop` | Electron shell, React renderer, Vite/electron-vite config |
| `apps/desktop/build/vite` | Shared renderer dev plugins and server options |
| `apps/desktop/scripts/ensure-electron.mjs` | Verifies the Electron binary after `bun install` |
| `dev/nginx/` | Vhost snippet installed into platform nginx via `task nginx:sync` |
| `packages/proto` | Buf module and generated TypeScript |
| `packages/mock` | Connect server with seeded threads, messages, and documents |
| `packages/client` | Typed Connect-Web client (renderer imports this, not the mock) |

## Setup

`@keska/ui` and `@keska/auth-core` install from the Keska Artifact Registry.

```bash
gcloud auth login
bun run registry-login
task setup
```

`task setup` runs `bun install`, which triggers `ensure-electron` for the desktop app.

### Local HTTPS (platform nginx)

Same model as platform: keska-auth at `https://auth2.keska.dev`, SPA on a `*.keska.dev` origin for same-site OAuth.

1. Platform nginx on 80/443: `docker compose up -d nginx` in the platform repo.
2. `task nginx:sync` — copies `dev/nginx/*.conf` into `platform/assets/nginx/conf` and `nginx -s reload` (no container restart).
3. `/etc/hosts`: `127.0.0.1 epci.app.keska.dev`
4. Trust `platform/assets/nginx/ssl/ca.crt` if needed (see platform `CONTRIBUTING.md`).
5. `task dev` (Electron) or `task dev:web` (browser). Both serve Vite on `:8790` behind nginx.

## Day to day

One Vite server, port **8790**, bound on all interfaces so platform nginx can reach it.

```bash
task dev       # Electron at https://epci.app.keska.dev
task dev:web   # same Vite, no Electron window
```

Do not run both at once; they share port 8790. Nginx must already be up (`task nginx:sync` once). Sign-in is `https://epci.app.keska.dev/login`.

```bash
task check
task dist
```

Tag `v*` on `main` builds Linux (AppImage, deb) and Windows (zip) on the `keska` runner. macOS: `task dist` locally. Builds are unsigned.

## Auth (renderer)

- **API origin:** `VITE_KESKA_AUTH_URL=https://auth2.keska.dev` with the SPA on `https://epci.app.keska.dev` (platform dev pattern). The session cookie is set on auth2 / `.keska.dev`; auth RPCs must target auth2, not a same-origin proxy. Packaged loopback uses `/api/v1/auth` on `127.0.0.1` only when OAuth is not used.
- **Routes:** `/login` (`BrowserAuthGate`) → `/app` (`syncAccessToken`, `TenantProjectSetupGate`). OAuth `?auth=` recovery follows platform (`oauthRecovery.ts`, `landingRoute.ts`).
- **Workspace RPCs:** `window.location.origin` + `/api/v1/workspace` with bearer from `createPortalAuth`.
- **Pinned SDK/UI gap:** `build/vite/keska-auth-core-compat.ts` (Vite dev transform only) until `@keska/auth-core` and `@keska/ui` versions align. See file header.