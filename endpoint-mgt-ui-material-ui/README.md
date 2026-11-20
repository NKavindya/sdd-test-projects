# Endpoint Manager — Material UI

A new Vite / React / TypeScript application mounted at `/endpoint-mgt`. Product code is confined to this directory. Material UI is the only component framework; shell, tables, filters and dialogs are implemented locally from the bound shared SPECs.

**Status: runnable implementation increment, not the complete product acceptance milestone.** Live UEM bootstrap, session/scopes, shell, devices, name search, role listing and permission-tree loading have been exercised. Several scene families remain partial. See [review and implementation boundaries](docs/review.md) before enabling incomplete actions.

## Run locally

```sh
npm ci
cp .env.example .env.local
# Set UEM_ORIGIN and, for a privately signed backend, NODE_EXTRA_CA_CERTS in .env.local.
npm run dev
```

Open **`http://127.0.0.1:<port>/endpoint-mgt/`**, using the exact port Vite prints. The current verified URL is **`http://127.0.0.1:5173/endpoint-mgt/`**. If that port is occupied Vite selects another one; use its printed **127.0.0.1** URL. Do not substitute `localhost` or port 9443 when showing this application.

**Origin warning: `https://localhost:9443/endpoint-mgt/*` is the existing packaged Ant Design UI. `http://127.0.0.1:<vite-port>/endpoint-mgt/*` is this Material UI rebuild.** The backend HTTPS origin is only a proxy target. `http://localhost:9443` sends plaintext HTTP to Tomcat's TLS connector and produces HTTP 400, “This combination of host and port requires TLS.” It is not a Vite document error.

The launcher binds to `127.0.0.1` and loads `.env.local` before starting the Vite Node process, so `NODE_EXTRA_CA_CERTS` is available at TLS initialization. Certificate verification remains enabled (`secure: true`). `.env.local` is ignored. Set the trusted PEM path there or in the launching process environment; never commit credentials, tokens or private keys.

### Sign in on the Vite origin

1. Keep `UEM_ORIGIN=https://localhost:9443` and the trusted `NODE_EXTRA_CA_CERTS` in the environment. Keep `VITE_DEV_FORM_LOGIN=true` for the local HTTP demo (the development default).
2. Open **`http://127.0.0.1:<vite-port>/endpoint-mgt/login`**. Enter your existing UEM credentials directly in this MUI form, not in chat or a repository file. A session in the legacy `https://localhost:9443` UI is independent; its cookies do **not** authenticate the `127.0.0.1` app.
3. The form POSTs username/password to **the same Vite origin**, `/entgra-ui-request-handler/login`. Vite forwards that request over verified HTTPS to UEM. The handler establishes the server session; the dev proxy makes its response cookies host-only for `127.0.0.1`, preserves their values, paths and HttpOnly attributes, and uses SameSite=Lax. For the HTTP loopback demo only, ordinary cookies' Secure attribute is removed; HTTPS-only `__Host-` / `__Secure-` cookies are left intact. This adapter lives in the Vite configuration, not in the production SPA.
4. On success the MUI app navigates to a safe `/endpoint-mgt/` route **on the same Vite origin**. Its `/user`, scopes, invoker and SSE requests carry that origin's handler cookie through the proxy. No token or cookie is copied into app configuration or browser storage. A 401 returns to the local MUI login form.

Local form mode prevents the backend's `isSsoEnable` flag from automatically launching the pack's SSO callback during this demo; it does not bypass authentication or backend authorization. Production builds ignore this development override and retain tenant SSO behavior. Only disable local form mode after a separate SSO client/callback has been configured for the Vite origin; the pack's callback is not the MUI SPA.

Only `/entgra-ui-request-handler` and `/api` (with path boundaries) proxy to UEM. `/endpoint-mgt`, its login route, configuration asset and Vite modules are served by Vite; the SPA shell is never proxied to the pack.

The host's Node 20 is too old for the specified Vite toolchain. A local Node 24 development dependency is pinned in the lockfile; npm scripts resolve it from `node_modules/.bin`. For installation, use a current npm and Node supported by Vite if the host cannot bootstrap this local runtime.

```sh
npm run typecheck
npm run lint
npm run test
npm run build
```

`npm run preview` serves the production bundle for asset review; backend reverse proxying is a development-server or deployment-gateway responsibility.

## Runtime configuration and deployment

Edit `public/conf/config.json` for deployment-owned values. It is requested at `/endpoint-mgt/public/conf/config.json`, before the session probe. Vite emits that exact asset path in the production build. Do not place credentials, access tokens, Grafana credentials or private keys in this public file.

Startup is static config → handler `POST /user` → domain derivation → handler scopes → non-secured UI config → shell. Managed APIs use the configured invoker prefix. Axios sends session cookies, with no SPA token store. Every managed/handler 401 invokes reauthentication; 403 renders permission feedback. Only documented validation/conflict response messages are displayed; other failures stay generic.

A deployment must serve the SPA with a `/endpoint-mgt` history fallback and route `/entgra-ui-request-handler` and direct `/api` exceptions to UEM. SSE must remain unbuffered. Grafana embeds use `grafanaUri` and deployment-supplied `grafanaConfig`; do not manufacture dashboard UIDs or metrics. The sample intentionally has no analytics-enabled domains or Grafana dashboard mappings. Configure matching dashboards, frame policy, Referer forwarding and gateway routes before verifying charts.

Poppins is loaded by the HTML font stylesheet. Map tiles use the configured OpenStreetMap URL and attribution. Those hosts need to be reachable, or replaced by deployment-provided assets/services.

## Sources used

Only specifications and contracts were used; no product `react-app` or Ant Design implementation was read or copied.

| Authority                                                             | Workspace root                                                                                                                 |
| --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| EEM scenes, access, architecture, configuration, visuals and GAP 1–13 | `/home/nkavindya/GitRepositories/EntgraUEM/IoTS-specifications/system/modules/emm-proprietary-plugins/endpoint-mgt-ui/`        |
| Central Endpoint Management interface map                             | `/home/nkavindya/GitRepositories/EntgraUEM/IoTS-specifications/system/contracts/interface-contract.md`                         |
| Device Management Core and cited sibling contracts                    | `/home/nkavindya/GitRepositories/EntgraUEM/IoTS-specifications/system/modules/device-mgt-core/` and map-linked sibling modules |
| Bound shared widget SPECs                                             | `/home/nkavindya/GitRepositories/EntgraLibraries/ui-components-specifications/`                                                |
| UI development skills                                                 | `/home/nkavindya/GitRepositories/EntgraLibraries/ai-skills/ui-application-development/`                                        |
| React constitutions                                                   | `/home/nkavindya/GitRepositories/EntgraLibraries/engineering-constitutions/constitutions/frameworks/react/`                    |

The existing shared-SPEC clone is reused, not vendored. Its remote is **`git@github.com:NKavindya/ui-components-specifications.git`**. EEM scenes and screenshot content labels take precedence over shared legacy observations, including page-local device selection and discarding advanced-search edits on Cancel.

Applied skills include specification-driven development, UI application standards, dependency management, routing, authentication and authorization, API/data management, forms, state management, internationalization, security, performance, accessibility/responsiveness, testing, component development, UI design, build/release and personas. The React constitution's commercial header is included in application TypeScript files.

No hosting site was registered or published. This application remains a local repository project.

## Code structure

- `src/services`: configuration, session transport, response helpers, enrollment-file grammar and application-owned locale packs.
- `src/contexts`, `src/hooks`: session and abort-safe resource loading.
- `src/components`: Material UI shell-support widgets, tables, filters, feedback, forms, role dialogs and tour.
- `src/scenes`: lazy-loaded scene families.
- `tests/contracts.test.ts`: identity, authorization, safe redirect, bulk targeting, enrollment file and wrapped string-list checks.

## Verification

See [verification evidence and limits](docs/verification.md). Build success is not evidence that every scene or mutation is accepted by UEM. No destructive device actions, permission writes, password changes, invitations or enrollment emails were exercised during browser verification.
