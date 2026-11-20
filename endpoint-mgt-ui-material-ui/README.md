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

Open the printed localhost URL with `/endpoint-mgt/`. The development launcher starts Vite in a child Node process so `NODE_EXTRA_CA_CERTS` is available when Node initializes TLS trust. Certificate verification remains enabled. `.env.local` is ignored. Use an already authenticated browser session on the backend's localhost hostname; do not copy session cookies or tokens into configuration. If necessary, sign in through the browser.

The selected backend is `https://localhost:9443`. The running review server uses port **5174** because another service occupies 5173. Start it explicitly with `npm run dev -- --port 5174` to use that port again.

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
