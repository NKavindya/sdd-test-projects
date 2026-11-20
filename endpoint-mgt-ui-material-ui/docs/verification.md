# Verification record

Date: 2026-11-20. Backend: the user-specified local UEM HTTPS origin. TLS verification stayed enabled with the user-provided public server certificate in the Vite process environment. No account credentials, session cookies or tokens were extracted or persisted.

## Live browser checks

The browser loaded the **new local app** at `http://localhost:5174/endpoint-mgt/`; the existing UEM application was used only to establish that a browser session existed, never as behavioural or code authority.

| Check                                 | Observed result                                                                                                |
| ------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| Bootstrap and authorization hydration | Authenticated local shell loaded; configuration-driven, scope-filtered menus rendered                          |
| Invoker devices list                  | Seven backend devices displayed with server names, ownership, enrollment status and last-update values         |
| Basic name search                     | Entering `Pixel` returned one matching device, with `1–1 of 1` paging                                          |
| Device row selection                  | Selection enabled the appropriate local bulk controls; opening/closing the operation drawer retained selection |
| Operation catalogue GET               | Server catalogue displayed; plugin send controls remain disabled pending GAP-2 schemas                         |
| Role list                             | Backend role names rendered; built-in `admin` exposed only its Users action                                    |
| Permission tree GET                   | Tree loaded for an existing role; no permission write was performed                                            |
| French locale                         | Shell, device screen, controls and relative dates switched in place                                            |
| Japanese locale                       | Shell, device copy, status/ownership and Material UI pagination switched in place                              |
| Header notifications                  | SSE connect message appeared and unread badge reflected the live stream                                        |

Screenshot: `artifacts/devices-live.png` (ignored local verification artifact). It contains the local fixture device list and no credentials or tokens.

## Automated checks

Run `npm run typecheck`, `npm run lint`, `npm run test`, `npm run build`. The test command disables Node test isolation so the TypeScript loader runs the individual test cases in this environment rather than reporting only the file wrapper.

The tests cover domain parsing, AND/OR scope logic, unsafe login return URLs, All/Custom target serialization without enumerating devices, enrollment-file mappings and wrapped string lists. They do not substitute for backend end-to-end tests.

## Still required for final acceptance

- Low-privilege personas and hide-scope/menu-versus-page matrix; actual expired-session/SSO navigation.
- Mutation verification against explicitly designated disposable test data.
- Screenshot-by-screenshot comparison across all specified scenes and target breakpoints.
- Complete localization of long enrollment instructions and all remaining dynamic product labels.
- Android Enterprise callback and external Google integration, remote-device WebSocket sessions, history playback, complete Geo workflows, complete configurations and reports.
- Grafana dashboards and embedding host configuration; report generation/download host validation.
- Remaining scene implementation work listed in review.md.

The Definition of Done is **not yet fully satisfied**.

## Subsequent session check

After the successful live checks above, a fresh navigation reached the backend SSO callback with HTTP 500. Final re-verification is pending the user signing in again. No callback URL, authorization code or session state was saved in this record. The earlier successful checks remain historical evidence, not a claim that the current session is valid.

## Correct-origin verification and local auth correction — 2026-11-20

This check opened only `http://127.0.0.1:5173/endpoint-mgt/`. The existing packaged UI at port 9443 was not opened, inspected or captured. The document returned HTTP 200 with `Content-Type: text/html`. Browser DOM evidence:

- `meta[name="eem-application"]` = `material-ui-rebuild`.
- Module scripts: `/endpoint-mgt/@vite/client`, `/endpoint-mgt/src/index.tsx`.
- Rendered Material UI class elements: 21; `ant-` class elements: 0.
- With no Vite-origin session, the browser remained at `http://127.0.0.1:5173/endpoint-mgt/login?...` and displayed the MUI username/password form, rather than navigating to backend SSO.

Screenshot: `artifacts/mui-loopback-login.png`. Credentials were not entered; successful form authentication still requires the user to sign in directly at this Vite origin. Previous authenticated checks under the `localhost` development hostname are not evidence of a `127.0.0.1` session.

The earlier recommendation to sign in to the packaged UI to authenticate this loopback rebuild was incorrect and is superseded by the README's Vite-origin form-login steps. Upstream TLS validation remains enabled; the dev-only proxy cookie adaptation supports the required HTTP loopback demo.
