# Codex prompt — Endpoint Manager UI (Mantine) Specs-only build

Copy everything below the line into Codex.

---

You are an autonomous Specs-driven UI agent. Build the **complete** Endpoint Manager (`/endpoint-mgt`) web application from the specifications and skills listed below. Treat **Specs as the product truth** and **screenshots under `images/` as the design reference**. Implement behaviour, layout regions, labels, and states from Specs + images only.

## Output location (mandatory)

Create and develop the entire application in:

`/home/nkavindya/GitRepositories/EntgraUEM/sdd-test-projects/endpoint-mgt-mantine`

Do not put application source under the Specs repositories. Keep Specs read-only unless a Spec defect blocks progress — then record the blocker in the app README under `GAP-<id>` / open issues and continue.

## Authority order (read and obey)

1. Endpoint Manager Specs (product truth):
   `/home/nkavindya/GitRepositories/EntgraUEM/IoTS-specifications/system/modules/emm-proprietary-plugins/endpoint-mgt-ui/`
2. Screenshots (design reference):
   `/home/nkavindya/GitRepositories/EntgraUEM/IoTS-specifications/system/modules/emm-proprietary-plugins/endpoint-mgt-ui/images/`
3. UI → API map:
   `/home/nkavindya/GitRepositories/EntgraUEM/IoTS-specifications/system/contracts/interface-contract.md` (Endpoint Management section)
4. Authoritative REST / handler contracts cited from that map under:
   `/home/nkavindya/GitRepositories/EntgraUEM/IoTS-specifications/system/modules/device-mgt-core/`
5. Selected UI library + pins + shared widget SPEC bindings:
   `.../endpoint-mgt-ui/foundation/ui-dependencies.md` (**Mantine 9.8.1**)
6. Shared widget behavioural SPECs (reuse existing clone):
   `/home/nkavindya/GitRepositories/EntgraLibraries/ui-components-specifications/`
7. UI application skills (how to build):
   `/home/nkavindya/GitRepositories/EntgraLibraries/ai-skills/ui-application-development/`
8. React constitutions (how Entgra builds React apps):
   `/home/nkavindya/GitRepositories/EntgraLibraries/engineering-constitutions/constitutions/frameworks/react/`

## Bootstrap reading (do this first, in order — then start coding)

1. `endpoint-mgt-ui/README.md`
2. `endpoint-mgt-ui/AGENTS.md`
3. `endpoint-mgt-ui/foundation/ui-dependencies.md` (Mantine only)
4. `endpoint-mgt-ui/integrations/external-integrations.md`
5. `endpoint-mgt-ui/foundation/route-inventory.md`
6. `endpoint-mgt-ui/foundation/application-structure.md`
7. `endpoint-mgt-ui/GAPS.md`
8. `endpoint-mgt-ui/development/build-readiness.md`
9. `endpoint-mgt-ui/development/development-plan.md`
10. `endpoint-mgt-ui/development/scene-spec-completeness.md`
11. React constitutions README + `react.md` + `application-structure.md` + `dependencies-and-ui-libraries.md`
12. Skills: `specification-driven-development`, `dependency-and-ui-library-management`, `ui-application-development-standards`, then the other `ui-application-development` skills as each phase needs them

## Execution rules (non-negotiable)

1. **Follow the development plan independently without stopping.** Execute `development/development-plan.md` phases **0 → 11** (and Phase 12 GAP leftovers as listed) sequentially. Do **not** pause for confirmation between phases. Do **not** ask clarifying questions when Specs + GAPS Impact already define behaviour. If blocked by a true Spec/contract gap, implement the documented Impact, list `GAP-<id>` in the app README, and **continue to the next phase**.
2. **Hard gates:** a phase’s Definition of Done must be 100% before starting the next phase. Approved GAP stubs count as DoD-complete when listed in the app README.
3. **Library:** Mantine only (`@mantine/core` / hooks / form / dates / notifications / dropzone **9.8.1**), `@tabler/icons-react`, Poppins, React 19, Vite, `react-router-dom` 7 — exactly as pinned in `ui-dependencies.md`. Do **not** add Ant Design, MUI, or a second UI framework.
4. **Structure:** follow `foundation/application-structure.md` (scenes, components, hooks, services, contexts, `public/conf`). TypeScript. No mega-scene files.
5. **Behaviour and design:** implement every control, default, disabled rule, validation, payload, English message, and state in the scene Specs. Match layout regions, labels, empty/error/permission states, and flows to Specs and linked images under `images/`. Mantine chrome may differ visually from the screenshots where the library requires it; feature behaviour must not.
6. **Shared widgets:** implement shell/table/filter/group/user/role/tag SPECs from `ui-components-specifications` using Mantine bindings from `ui-dependencies.md`. Prefer the existing workspace clone; do not vendor SPEC bodies into the app.
7. **HTTP:** managed APIs only through the UI request-handler invoker pattern in Specs. Map every call to interface-contract or an explicit `GAP-<id>`. 401 → login/SSO (no unauthorized toast). 403 → Spec Result / notification.
8. **Config:** ship `public/conf/config.json` per `environments/configuration.md` (placeholders only; no secrets).
9. **GAP surfaces:** Subtypes, Device Tracker, unmarked plugin OpenAPI, BIRT host, etc. — follow `GAPS.md` Impact (hide/disable/stub) and keep moving.
10. **Do not stop** after scaffolding, after Phase 0, or when a leaf is hard. Keep implementing until the plan’s phases and global DoD are complete or only documented GAP stubs remain.

## Definition of done for this assignment

- [ ] App lives under `sdd-test-projects/endpoint-mgt-mantine` with README documenting how to run, proxy/config, and residual `GAP-<id>` list
- [ ] All active routes from `route-inventory.md` implemented or GAP-stubbed
- [ ] Phases 0–11 executed per `development-plan.md` with hard gates respected
- [ ] Mantine pins match `ui-dependencies.md`; no second UI library
- [ ] Shared SPECs bound for shell and major tables/filters/groups
- [ ] `npm install` / typecheck / lint / build succeed
- [ ] Screenshots linked from Specs match functionally for implemented scenes

Start now: bootstrap reading → Phase 0 foundation → continue through the plan without waiting for human input.
