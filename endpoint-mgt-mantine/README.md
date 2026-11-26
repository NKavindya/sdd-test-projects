# Endpoint Manager

Specs-driven React 19 / Mantine 9.8.1 / TypeScript application mounted at `/endpoint-mgt`.

## Run and verify

Use **Node 22.13+** and npm. The host's Node 20.11 is too old for the pinned Mantine dropzone and current Vite 7. For this session an isolated Node 22 runtime is available under `/tmp/endpoint-mgt-stable-node/node_modules/node/bin`.

```sh
nvm use
npm install
# Create .env.local with the backend settings shown below.
npm run dev
npm run typecheck
npm run lint
npm test
npm run test:browser
npm run build
npm run preview
```

The browser suite uses Playwright Chromium (`npx playwright install chromium`). To reuse an existing compatible browser, set `PLAYWRIGHT_CHROMIUM_EXECUTABLE`. Set `ENDPOINT_MGT_TEST_URL` to the running console URL (this session: `http://localhost:5180/endpoint-mgt`). `npm run test:browser:all` runs all 23 network-boundary browser suites. No sample credentials or fake session bypass are shipped with the application.

## Runtime configuration and proxy

Edit `public/conf/config.json` for deployment. All values are public; hosts are placeholders and documents/analytics lists are empty by default. The exact bootstrap URL `/endpoint-mgt/public/conf/config.json` is served as JSON by the Vite development middleware and emitted into the production bundle alongside Vite's standard public assets. Serve SPA fallback to `index.html` for console routes while serving configuration/assets directly.

A real backend is required for development. The ignored `.env.local` for this session contains:

```dotenv
UEM_PROXY_TARGET=https://localhost:9443
UEM_PROXY_INSECURE=true
```

Vite refuses to start without `UEM_PROXY_TARGET`. It forwards `/entgra-ui-request-handler/*` (including SSE and WebSocket upgrades), `/api/*`, and the external `/store` and `/publisher` applications to that origin. Browser sessions belong to this proxied origin. Use HTTPS with a trusted organisation CA for production and SSO; configure `NODE_EXTRA_CA_CERTS` for private CA trust in Node tooling. `UEM_PROXY_INSECURE=true` is an explicit local-only self-signed option. Preserve handler cookie paths and configure SSO callbacks on the handler host.

All managed requests use the handler invoker with cookies. Tokens stay on the server. HTTP 401 returns to login/SSO without scene error notifications; 403 remains an in-page permission failure. Login redirects are restricted to the same console. There is no local login mock or API fallback. The live backend currently enables SSO; its sign-in and callback return to the Vite console.

## Authority and shared SPEC source

Product authority: `IoTS-specifications/system/modules/emm-proprietary-plugins/endpoint-mgt-ui/`, with its images and `system/contracts/interface-contract.md`. The Specs repositories are read-only for this implementation. Source follows the required `src/scenes`, `components`, `hooks`, `contexts`, `services`, and `public/conf` layout.

Shared SPECs are reused from the existing `ui-components-specifications` workspace clone. Its origin is `git@github.com:NKavindya/ui-components-specifications.git` and upstream is `git@github.com:entgra-ai/ui-components-specifications.git`. SPEC bodies are not vendored. Entgra React constitutions and the requested UI development skills guide implementation.

## Phase work log

A phase is complete only after its global and extra Definition of Done checks pass. All phases are recorded below; GAP boundaries are explicit and do not imply successful live integration.

| Phase                            | Status                                          | Evidence                                                                                                |
| -------------------------------- | ----------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| 0 Foundation                     | Complete with listed GAP omissions              | Unit, browser and visual checks in tests/evidence/phase-0-*                                             |
| 1 All Devices                    | Complete with listed GAP stubs                  | Unit, browser and visual checks in tests/evidence/phase-1-*                                             |
| 2 Single device and history      | Complete with listed GAP stubs                  | Unit, browser and visual checks in tests/evidence/phase-2-*                                             |
| 3 Enroll and ABM                 | Complete with listed GAP stubs                  | Enrollment guide, token metadata, static guides and mapped ABM flows; tests/evidence/phase-3-*          |
| 4 Policies                       | Complete with listed GAP stubs                  | Shared runtime schema engine, wizards, detail, list and priorities.                                     |
| 5 Users, Roles and Tags          | Complete with GAP-19 VPP stub                   | Directory forms, permission tree, scoped devices, invitations and tag mapping; tests/evidence/phase-5-* |
| 6 Groups                         | Complete with listed GAP stubs                  | Grid, hierarchy, wizard, detail and device membership; tests/evidence/phase-6-*                         |
| 7 Certificates and Notifications | Complete with GAP-3 scope binding               | Certificate CRUD, inbox actions and native SSE; tests/evidence/phase-7-*                                |
| 8 Geo-fences and Locations       | Geo fence list/map wired; locations DTO pending | Fence drawing/create, permissions, viewport queries and navigation; tests/evidence/phase-8-*            |
| 9 Platform configuration         | Complete with listed GAP surfaces               | All 39 leaves; 12 platform browser suites, build/lint/typecheck and 83 unit tests pass.                 |
| 10 Reports and Usage             | Reports bounded; Usage contract blocked         | Metadata navigation, error/empty/gates, polling transport and Usage controls; phase-10 evidence.        |
| 11 Dashboard and Analytics       | Complete with GAP-2/5/35 boundaries             | All hub/panel routes; exact panel catalogues, dates, filters and deep links; phase-11 evidence.         |
| 12 GAP leftovers                 | Complete documented omissions                   | See residual gaps below.                                                                                |

## Residual GAPs / open issues

- **GAP-1**: Subtypes route remains disabled; scoped sider entry is disabled and Create omits it. No invented CRUD API.
- **GAP-6**: Device Tracker remains visible when its hide scope is absent and attempts the documented token request. Failure shows a notification and opens no window; successful launch URL/response remain unspecified. No Tracker SPA route is registered.
- **GAP-4**: Observed Create Group AND scope rule is preserved; navigation search uses OR. Later page gates follow the scene Specs.
- **GAP-14**: Missing documentation targets are hidden. Absolute links, whitelabel `docUrl`, then deployment `documents` map determine resolution.

Backend integration and acceptance against an actual tenant remain deployment verification; network-boundary mocks do not establish live server compatibility.

- **GAP-2 (Phase 1)**: Platform operation submission and untyped `uiParams` metadata remain plugin-bound. Catalogue tiles and parameter previews render; no guessed plugin operation is sent.
- **GAP-20 (new Spec defect)**: `device-mgt/contracts/admin.md` names owner update and permanent-delete paths but omits both request-body shapes. Repository-wide search found no other body definitions. Buttons and confirmation flows retain their specified enablement. Final submissions show unavailable and send no guessed payload. Closing requires the request DTOs in the authoritative admin contract and matching interface/scene references.
- **GAP-21 (new Spec defect)**: Devices advanced search names 17 shared attributes but enumerates only `DEVICE_MODEL`. Location serialization is shown in the shared behavior as a `location` property per condition, absent from core `SearchContext`. Runtime custom device-info keys are supported, but the remaining fixed key catalogue and canonical location-only condition shape need a contract definition. Location-only search currently requires a complete parameter row. The `customProperty` GET parameter has no documented key/value encoding, so custom basic-filter submission also reports unavailable rather than inventing an encoding.

- **GAP-2 (Phase 2)**: Android apps/account operations, Defender operations, Windows update lists/install and virus history have their documented UI with no unmarked plugin HTTP. Android infinite paging and installation status rows await a contracted data source.
- **GAP-17**: Remote session supports documented credentials, outbound message codes, binary screen frames and the listed inbound examples. Uncatalogued server-file response frames and other inbound message shapes remain deferred.
- **GAP-22 (new Spec defect)**: The raw-details screenshot supplies `deviceModel`, `internalTotalMemory`, `internalAvailableMemory`, `externalTotalMemory`, `externalAvailableMemory`, `totalRAMMemory`, and `availableRAMMemory`. Storage/RAM cards bind these and display the evidenced zero-GB case. Nonzero memory/data-usage units, encryption/root/phone/operator bindings, and groups-for-device query parameter names remain absent from the cited contracts. Positive storage/RAM values show unknown until units are authoritative; remaining resource and operator mappings remain deferred. Related-groups dialog remains a visible stub. `/device-operations` has no documented selection query parameters; it is called without guessed parameters, and the runtime catalogue must supply a usable list. Windows desktop-agent package identity is unspecified; its precondition uses the reported installed flag and an Entgra desktop-app name match pending a canonical identifier.
- **GAP-23 (dependency pin)**: npm audit reports a moderate i18next advisory (GHSA-6jcc-5g8w-32mx) for the required 25.x range. The fix requires a major upgrade outside the mandated pin. Locale resources are bundled static JSON; no user-supplied resource merging is implemented. The unpinned test runner was updated to remove its critical findings.

Detailed gate checklists: [phase work log](docs/phase-work-log.md).

- **GAP-2 (Phase 3)**: Enrollment QR payload DTOs and the agent artifact URL remain unavailable. QR generation retains the specified form enablement and failure state; no QR payload is fabricated. ABM list/profile/assign requests use only paths and field names named by the scene/map; exact plugin response and setup-item catalogues remain subject to GAP-2. Zero Touch reads the listed Android configuration and checks the nine documented mandatory entries; sync and clean have no enumerated HTTP path and remain visible actions without an invented request.
- **GAP-24 (new enrollment Spec defects)**: The JIT invitation endpoint has no request wrapper or field names in the authoritative users contract. Invitation submission and Wi-Fi metadata persistence stop at the documented forms. Closing requires these DTOs/parameters and the Wi-Fi metadata value schema; the token value key and seconds conversion are specified and implemented. Windows guide video IDs/URLs are absent, so no media URL or diagnostic banner is invented; written instructions remain usable. The guide body is a raw string per the scene, sent with the core contract's declared multipart media type; actual-tenant compatibility needs confirmation because the contract does not explain the raw-string/multipart discrepancy.

The Windows settings illustration is cropped from the linked Windows enrollment reference screenshot; no screenshot of the full application is embedded in the UI.

Enrollment username search uses `filter` and `domain=all`, as specified by the shared policy assignee flow; the searchable select has an 800 ms debounce and a 403 permission state.

- **GAP-2 (Phase 4)**: Policy field catalogues and opaque ADMX definitions remain runtime-owned. Add/Edit/Duplicate/View share the schema engine. Runtime widget URLs are restricted to mapped core resources and the Store/Publisher application-list routes verified through the map’s application-mgt contract links. Unlisted plugin data sources display unavailable and preserve stored values. Their paths must be added to the interface map before they can run.
- **GAP-25 (new policy Spec conflicts/omissions)**: The list/priority scene explicitly applies all pending changes with a null body, while the core REST contract requires an ID set and documents null as 400. The app follows the scene’s null-body behavior; this requires reconciliation against the deployed API. The legacy corrective-action wrapper and canonical payload-version tokens are not specified. Existing legacy actions/version values are preserved; changing legacy corrective links is unavailable, while all other edits remain functional. The FRP email/account pair and duplicate-identity validation rules are specified but their verbatim dedicated English messages are missing; semantic validation messages remain until canonical wording is supplied.

Browser fixtures are transpiled with the pinned TypeScript compiler, avoiding experimental native type stripping. Run `npm run test:browser:devices`, `npm run test:browser:single-device`, `npm run test:browser:enrollment`, `npm run test:browser:policies`, `npm run test:browser:directory`, `npm run test:browser:groups`, `npm run test:browser:certificates-notifications`, and `npm run test:browser:geo` for the corresponding phase suites.

- **GAP-19 (Phase 5)**: User Attributes renders VPP credential fields and the Apple Business Manager warning. Submit is disabled and no VPP Store request is invented until its contract is supplied. External-device MAC claims use the documented managed GET/PUT APIs and remain fully functional.

- **GAP-26 resolved by updated Specs**: Group eligibility now POSTs an array of decimal group ID strings and binds `hasAndroid`, `hasIos`, `hasWindows`. Tiles follow platform eligibility and feature scopes. No eligibility GAP banner is rendered.
- **GAP-18 (Phase 6)**: The single-group inline editor provides the specified formatting toolbar with native editing controls bound to Mantine. Group saves strip markup. Server-provided names and descriptions display as plain text until the global HTML allow-list is supplied; no untrusted HTML is injected.

- **GAP-3 (Phase 7)**: Inbox legacy mutation permission keys remain explicitly unresolved in the scene/access Specs. Actions use the documented API scopes (`dm:notif:mark-checked`, `dm:notif:archive`, `dm:notif:delete`) as the conservative visibility gate until the legacy UI keys are supplied. No scope names are invented. Archive-all retains the scene’s `{username}` body, which the owning contract does not consume; authorization remains session-based.

- **GAP-27 partially resolved by mirrored Product Specs**: Geo fence rows bind the `data` array; unfiltered paging uses `totalDeviceCount`, name-search paging uses `recordsFiltered`. List/map, row geometry, detail load, edit and delete are implemented. Live GET returned 200. Location cluster/device DTO and group-name-to-ID detail bindings still need authoritative expansion; live fence mutations were not performed. No unavailable-data banner is rendered on Geo Fences.

- **GAP-28 (device-status reset method conflict)**: The Device Statuses scene specifies `PUT /device-status-filters/default`, while the owning `other-resources.md` inventory lists POST. The implementation follows the higher-priority scene PUT and records the mismatch for deployed-API reconciliation. The other status-filter GET/PUT routes agree across both sources.

- **GAP-29 (task search map omission)**: The Device Tasks scene explicitly supplies the metadata search path and `jsonKey=name&value=` query, while its API table flags the missing UI map row. The app uses that exact scene path through the invoker; the owning metadata contract includes `/metadata/search/{filter}`. Task script illustrative sample is not treated as a schema; any valid JSON is accepted.

- **GAP-6 (Location Update)**: The locationPublishing form hydrates/saves the scene-defined tenant configuration JSON. Resync devices/users remain visible and disabled because interface-contract marks both operations unenumerated and the owning Traccar contract is absent. The tooltip states synchronization is unavailable; no unmarked Traccar request is issued.

- **GAP-30 (Task Manager map verification)**: The UI map flags the dynamic-task invoker prefix/call site as unverified. The scene and owning dynamic-task contract both explicitly name `/dynamic-task-mgt/v1.0/admin/dynamic-task-configurations/tenants/{tenantDomain}`; the app uses that path through the invoker and converts scene frequency milliseconds/minutes with 60000. Its successful contract response drives reset/update hydration. This map flag still needs reconciliation in deployed integration. The scene omits a verbatim load-failure message; the app uses “Error occurred while trying to load task configurations.” pending canonical copy.

- **GAP-2 (Android configuration)**: Scene-defined configuration entry keys and the mapped Android configuration GET/PUT are implemented despite the missing plugin OpenAPI pack. Runtime plugin-only leaf actions remain bounded where their contracts are absent.

- **GAP-31 (Firmware Model response/copy)**: The model scene and owning other-resources/admin contracts name list/create paths and create fields but omit the list response envelope and create status/response behavior. The scene references an absent “quoted” 409 message. Model creation sends the defined payload and refreshes the mapped list. Live evidence confirms an array containing the scene-defined firmwareModelName/description fields; a runtime-guarded reader now renders those rows. Unknown envelopes remain guarded without a diagnostic banner. Create success/409/error copy reuses the English firmware-model strings explicitly recorded in the Subtypes scene, pending confirmation for this surface. No rows or envelope fields are fabricated.

- **GAP-2 (Reporting definition bindings)**: The Reporting/Advanced and Dynamic Report scenes explicitly leave the report-definition schema beyond described fields unspecified. Neither the UI map nor owning contract defines `/report/params` and `/report/preview` response DTOs, parameter type/options wire property names, or the action-map id property. Template upload/URL creation, catalogue CRUD, description/design-file save, move, delete and discard use their defined contracts. Configuration preserves existing `parameters`/`actions` unchanged, displays the unresolved bindings, and disables action-label editing; runtime filters and preview headers await that contract. No parameter or action wire fields are guessed. Missing English copy remains governed by the scene's documented placeholder behavior.

- **GAP-32 (report category icon transfer / missing copy)**: The scene names a relative upload link, five-MB chunks and a sanitized download filename, but the owning contract only inventories endpoints: extension encoding, chunk ordering/finalization metadata and filename sanitation are undefined. URL icons and authenticated icon reads are implemented; upload selection is explicitly disabled until that transfer contract is supplied. Reserved/duplicate category errors and blocked-delete copy use bracketed placeholders as the scene expressly allows; canonical English text is absent. Existing icons remain when editing without a replacement.

- **GAP-33 (group create contract conflict)**: The higher-priority add-wizard scene describes name, description, owner, optional parentGroupId and roles in the create body. The lower-priority core contract describes a nested group wrapper. The live backend rejects that wrapper with “Error occurred while adding null group”. Creation follows the scene flat body at the same mapped `/groups/roles/share` endpoint; existing-group sharing retains its separately documented wrapper.

- **GAP-34 (Usage contract)**: Usage scene and UI map only name `GET /admin/devices/billing?...`; the owning admin contract explicitly says billing/usage DTOs are not expanded and supplies no query parameter names. Date range controls, persistence, scope/exclusion gates, tenant/cost reads, documents modal and direct-detail empty state are implemented. The old GAP placeholder has been removed. Usage requests, populated cards/detail mapping and CSV export remain unimplemented until exact query names, period/device DTO fields and UI-config hide-flag names are supplied. No guessed billing parameters or cost formulas are sent.
- **GAP-2 (Dynamic report execution)**: Hub/category metadata, navigation state and permission/missing-configuration results are implemented. Parameter type/control/lookup/action-label wire properties and BIRT generation request/response field names are unspecified. A configured report explicitly reports that boundary; query transport uses the contracted designFile/parameters and data/totalCount envelope, and Flow A polling is implemented independently, but no guessed definition binding or generation DTO is sent.

- **GAP-35 (Grafana/filter bindings)**: Scene catalogues give panel IDs, filter variables and human-readable label meanings, but omit most exact `var-label_*` suffixes. Security supplies six exact suffixes and these are sent with the captured UI language. Other unknown label suffixes are omitted rather than invented; Grafana retains its deployment defaults. The Reports filter endpoint is called, but its operator/agent-version response DTO is absent from the owning inventory, so those dropdowns retain All or an explicit deep-link value. Documented status/type and device-name lookup bindings work. Panel windows/variants, IDs and known filter variables are implemented.
- **GAP-2 / GAP-5 (Applications export)**: Application design names and conceptual group/date parameters are defined, but the BIRT generation request/response wire fields, existing/new-file discriminator, UI-config gateway property and gateway file path are not. CSV/PDF entries remain visible and disabled with an explicit gap notice. No guessed generation body or gateway URL is issued.

- **GAP-36 (live role rename compatibility)**: The documented edit payload `{roleName: "PRIMARY/<newName>", users: []}` sent to `PUT /roles/<originalName>?user-store=PRIMARY` returns HTTP 500 from this backend (“Error occurred while updating role 'PRIMARY/<originalName>'”). The failure repeats after completing the documented create/empty-permissions wizard. Create, permission assignment and reads succeed; the update form remains open with its specified error notification. The app preserves the authoritative scene payload rather than silently substituting an uncontracted variant. `tests/evidence/live-role-crud.json` records the failed live check; the uniquely named test roles are cleaned up. Backend reconciliation or an approved Spec update is required before rename can be claimed working.

## Live backend verification

Runtime config and proxied UI config returned JSON 200; tenant SSO sign-in returned to `http://localhost:5180/endpoint-mgt/devices`. Session/scopes, branding, feature catalogues and SSE used the real handler. `tests/evidence/live-bootstrap.json` records only response shapes/statuses; no passwords, tokens or cookies are persisted. The live Create menu contains User, Role, Tag, Group, Policy, Geo Fence, Certificate and ABM Profile. Subtype remains hidden per GAP-1; Group retains the documented AND gate. The live route audit covers 35 major route/Create checks, including a real device’s info/log/compliance/apps/accounts tabs: no runtime errors or failed managed responses beyond the expected anonymous session probes. The platform audit covers all 39 leaves with expected permission states for protected super-tenant pages and an absent CEA policy. Temporary tag and group create/read/update/delete checks passed and their identifiable test records were removed. Other mutation flows are covered by boundary fixtures; live verification of every backend mutation is not claimed. Grafana remains deployment-configured and BIRT/billing execution retains the explicit contract boundaries above.

To repeat live checks, set `UEM_TEST_USERNAME` and `UEM_TEST_PASSWORD` in the test process environment, plus the console/browser variables above, then run `npm run test:live:bootstrap`, `test:live:routes` or `test:live:platform`. The `test:live:user-crud`, `test:live:tag-crud`, `test:live:group-crud` and `test:live:role-crud` suites create uniquely named temporary records and delete only their own records. Credentials are never written to source or evidence.

Current checks: offline npm install, formatting, typecheck, lint, 91 unit tests, production build and all 23 boundary browser suites pass. The live role rename suite intentionally remains a failing compatibility check under GAP-36. A separate live cleanup check confirms zero remaining temporary roles.

## Continuation verification — 2026-11-26

The local console is running at `http://localhost:5180/endpoint-mgt/` using the ignored `.env.local` backend target `https://localhost:9443`. Fresh live checks confirm the canonical configuration URL returns JSON, UI configuration and scopes come from UEM, SSO returns to the console, branding loads successfully (this backend returns HTTP 201), and all three platform feature catalogues load. Create is checked against the live scope set, including the Group AND rule; Subtype remains hidden under GAP-1.

The App Store and Publisher sider links now proxy to their real UEM documents rather than returning Vite 404s. `npm run test:live:external-links` verifies their new-tab attributes and live HTML responses; it does not claim to test the other applications’ internal workflows.

Fresh user, tag and group create/read/update/delete checks pass. The new `npm run test:live:user-crud` test creates only a uniquely named user and a temporary role without permissions, filters the user list, updates the profile, deletes the user and cleans up the role. Evidence stores statuses and response shapes, never credentials or session cookies. Role rename was rechecked and still returns HTTP 500 with the prescribed payload; GAP-36 remains unresolved. No backend or Spec changes were made to bypass that failure.

This verification does not claim that every mutation or deployment-dependent integration works live. Report/BIRT, Billing, Grafana and other contract-bound limitations remain listed above. The dev path contains no fake login or API fallback.

## Updated Spec parity verification (2026-11-26)

Policy schemas normalize arrays recursively, including missing feature content. Android/iOS panels without a key use their supplied name as the internal tab key. Configure-profile failures remain within the step (including a local render boundary). Live Android policy-ui returned 200 and General Policies rendered.

Notification Operation Code uses server search on every keystroke, `operationCode` values, array-only parsing, and disabled client filtering. Live searches returned 200; the create/update boundary browser suite passed. Group eligibility returned 200 with the three documented flags. Geo fence list returned 200 with the mirrored Product Spec envelope. These live checks perform no tenant mutations. Evidence: `tests/evidence/spec-parity-live.json` and `spec-parity-*-live.png`.

Policies, Devices and directory filters now share the collapsed grey/magnifier presentation. Policy badges retain title case. Tracker is visible when its hide scope is absent; its documented token request uses the invoker, and failure opens no window. The launch response/URL remains unspecified, so no successful external launch URL is invented. Dashboard/Analytics retain their tenant allow-list gates. The existing Devices page-header Advanced shortcuts and platform parent redirects are preserved.

Visible GAP banners have been removed; residual contract limitations belong in this README. Usage is **not complete**: neither the supplied Usage Spec nor its owning admin contract defines billing query names, period/device wire fields or configuration hide flags. The contract explicitly leaves billing DTOs unexpanded. No alternate endpoint, payload or fabricated period data was introduced.

Final checks for this continuation: 93 unit tests, all 23 existing browser suites, the new schema/catalogue/filtered-paging resilience suite, real login/bootstrap and the 35-route/Create live audit passed. The final locations overlay change was checked against the real backend and rechecked by the Geo browser suite. Typecheck, lint, formatting and production build passed. No real tenant records were created, changed or deleted by this continuation’s live checks.
