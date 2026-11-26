/*
 * Copyright (C) 2026 - 2026 Entgra (Pvt) Ltd, Inc - All Rights Reserved.
 *
 * Unauthorised copying/redistribution of this file, via any medium is strictly prohibited.
 *
 * Licensed under the Entgra Commercial License, Version 1.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *       https://entgra.io/licenses/entgra-commercial/1.0
 *
 * Unless required by applicable law or agreed to in writing,
 * software distributed under the License is distributed on an
 * "AS IS" BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY
 * KIND, either express or implied.  See the License for the
 * specific language governing permissions and limitations
 * under the License.
 */
import { chromium, expect } from "@playwright/test";
import fs from "node:fs/promises";
const browser = await chromium.launch({
  headless: true,
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,
  args: ["--no-sandbox"],
});
const page = await browser.newPage({ viewport: { width: 1854, height: 1000 } });
page.setDefaultTimeout(10000);
await page.addInitScript(() =>
  localStorage.setItem("endpoint-mgt-tour", "queued"),
);
const errors: string[] = [];
page.on("pageerror", (e) => errors.push(e.message));
const fullScopes =
  "gm:devices-types:view gm:groups:view gm:admin:groups:view gm:groups:add gm:groups:update gm:groups:remove gm:roles:view gm:roles:share gm:devices:view gm:devices:add gm:devices:remove gm:devices:count rm:roles:view dm:policies:view dm:devices:view and:ops:ring";
let scopes = fullScopes;
let duplicate = false;
let failLoad = false;
const groups = [
  {
    id: 1,
    name: "Office",
    description: "Office devices",
    owner: "admin",
    children: [
      {
        id: 2,
        name: "Engineering",
        description: "Engineering phones",
        owner: "operator",
      },
    ],
  },
  {
    id: 3,
    name: "Windows Fleet",
    description: "Windows fleet devices",
    owner: "admin",
  },
  { id: 10, name: "BYOD", owner: "admin" },
  { id: 11, name: "COPE", owner: "admin" },
];
const requests: { path: string; method: string; body: unknown }[] = [];
await page.route("**/api/device-mgt-config/**", (r) =>
  r.fulfill({ json: { isSsoEnable: false } }),
);
await page.route("**/entgra-ui-request-handler/**", async (route) => {
  const req = route.request();
  const url = new URL(req.url());
  const path = url.pathname;
  const method = req.method();
  let body: unknown;
  try {
    body = req.postDataJSON();
  } catch {
    body = req.postData();
  }
  requests.push({ path: path + url.search, method, body });
  const ok = (data: unknown, status = 200) =>
    route.fulfill({ status, json: { data } });
  if (path.endsWith("/groups/device-types"))
    return ok({ hasAndroid: true, hasIos: false, hasWindows: false });
  if (path.endsWith("/user")) return ok("admin");
  if (path.endsWith("/login-user/scopes")) return ok({ userScopes: scopes });
  if (path.endsWith("/whitelabel")) return ok({});
  if (path.endsWith("/features"))
    return ok([
      {
        code: "RING",
        name: "Ring",
        metadataEntries: [
          {
            name: "operationMeta",
            value: {
              scope: "and:ops:ring",
              uri: "/api/device-mgt/android/v1.0/admin/devices/ring",
              method: "POST",
              uiParams: [],
            },
          },
        ],
      },
      {
        code: "SECRET",
        name: "Hidden command",
        metadata: { scope: "not:allowed" },
      },
    ]);
  if (path.endsWith("/groups/hierarchy"))
    return failLoad
      ? route.fulfill({ status: 403, json: { message: "Forbidden" } })
      : ok({ deviceGroups: groups, count: 4 });
  if (path.endsWith("/roles") && !path.includes("/groups/id/"))
    return ok({ roles: ["IT", "Operators"] });
  if (path.endsWith("/groups/roles/share"))
    return duplicate
      ? route.fulfill({
          status: 409,
          json: { data: "Already exists in parent" },
        })
      : ok(20, 201);
  if (/\/groups\/id\/\d+\/devices\/count$/.test(path)) return ok(2);
  if (/\/groups\/id\/\d+\/roles$/.test(path)) return ok(["IT"]);
  if (/\/groups\/id\/\d+\/share$/.test(path)) return ok({});
  if (/\/groups\/id\/\d+\/devices\/(add|remove)$/.test(path)) return ok({});
  if (/\/groups\/id\/\d+$/.test(path)) {
    const id = Number(path.split("/").at(-1));
    const group = [...groups, ...groups[0].children!].find((g) => g.id === id);
    return ok(group ?? { id: 20, name: "New Group", owner: "admin" });
  }
  if (path.endsWith("/policies/list")) return ok({ policies: [], count: 0 });
  if (path.endsWith("/devices/filters"))
    return ok({
      statuses: ["ACTIVE"],
      deviceTypes: ["android"],
      ownerships: ["COPE"],
    });
  if (path.endsWith("/devices"))
    return ok({
      devices: [
        {
          name: "Group phone",
          type: "android",
          deviceIdentifier: "phone-1",
          enrolmentInfo: {
            owner: "admin",
            ownership: "COPE",
            status: "ACTIVE",
            dateOfLastUpdate: Date.now(),
          },
        },
      ],
      count: 1,
    });
  return ok([]);
});
const base =
  process.env.ENDPOINT_MGT_TEST_URL ?? "http://127.0.0.1:5175/endpoint-mgt";
const dialog = () => page.getByRole("dialog");
const close = () =>
  dialog().getByRole("button", { name: "Close", exact: true }).first().click();
const last = (path: string, method: string) =>
  requests.filter((r) => r.path.includes(path) && r.method === method).at(-1)!;
const confirm = () =>
  page
    .getByText("Are you sure?", { exact: true })
    .locator("..")
    .getByRole("button", { name: "OK", exact: true })
    .click();
await fs.mkdir("tests/evidence", { recursive: true });
await page.goto(base + "/groups");
await expect(
  page.getByRole("heading", { name: "Device Groups", exact: true }),
).toBeVisible();
await expect(
  page.getByRole("article", { name: "BYOD", exact: true }),
).toHaveCount(0);
await expect(
  page.getByRole("article", { name: "Engineering", exact: true }),
).toHaveCount(0);
await expect(
  page
    .getByRole("article", { name: "Windows Fleet", exact: true })
    .getByRole("button", { name: "Devices (2)", exact: true }),
).toBeVisible();
expect(last("/groups/hierarchy", "GET").path).toContain("limit=100");
expect(last("/groups/hierarchy", "GET").path).toContain(
  "includeDeviceCount=true",
);
await page.getByRole("tab", { name: "Hierarchical View", exact: true }).click();
await expect(
  page.getByRole("button", { name: "Go to the group", exact: true }),
).toBeDisabled();
await expect(
  page.getByRole("button", { name: "Engineering", exact: true }),
).toHaveCount(0);
await page.getByRole("button", { name: "Expand Office", exact: true }).click();
await page.getByRole("button", { name: "Engineering", exact: true }).click();
await expect(
  page.getByRole("button", { name: "Go to the group", exact: true }),
).toBeEnabled();
expect(last("/groups/hierarchy", "GET").path).toContain("depth=99");
expect(last("/groups/hierarchy", "GET").path).toContain("limit=99");
await page
  .getByRole("button", { name: "Go to the group", exact: true })
  .click();
await expect(page).toHaveURL(base + "/groups/2");
await expect(
  page.getByText("Engineering phones", { exact: true }),
).toBeVisible();
await page.goto(base + "/groups");
await page.getByRole("button", { name: "Search Groups", exact: true }).click();
await page.getByRole("button", { name: "Add a tag", exact: true }).click();
await page.getByRole("option", { name: "Group Name", exact: true }).click();
await page.getByPlaceholder("Enter group name here").fill("engineer");
await page.getByRole("button", { name: "Search", exact: true }).click();
await expect(
  page.getByRole("article", { name: "Engineering", exact: true }),
).toBeVisible();
await expect(
  page.getByRole("article", { name: "Office", exact: true }),
).toHaveCount(0);
await page.getByRole("button", { name: "Remove filter", exact: true }).click();
await expect(
  page.getByRole("article", { name: "Office", exact: true }),
).toBeVisible();
const card = page.getByRole("article", { name: "Windows Fleet", exact: true });
await card.getByRole("button", { name: "Update Group", exact: true }).click();
await dialog()
  .getByRole("textbox", { name: "Name", exact: false })
  .fill(" Renamed Fleet ");
await dialog().getByRole("button", { name: "Update", exact: true }).click();
await expect(dialog()).toHaveCount(0);
expect(last("/groups/id/3", "PUT").body).toEqual({
  name: "Renamed Fleet",
  description: "Windows fleet devices",
});
await card.getByRole("button", { name: "Share Group", exact: true }).click();
await expect(dialog().getByText("IT", { exact: true })).toBeVisible();
await dialog().getByRole("button", { name: "Share", exact: true }).click();
await expect(dialog()).toHaveCount(0);
expect(last("/groups/id/3/share", "POST").body).toEqual({
  group: groups[1],
  roles: ["IT"],
});
await card
  .getByRole("button", { name: "View Assigned Policies", exact: true })
  .click();
await expect(
  dialog().getByText("There are no assigned policies for this group yet."),
).toBeVisible();
expect(last("/policies/list", "GET").path).toContain("groupId=3");
await close();
await card.getByRole("button", { name: "Devices (2)", exact: true }).click();
await expect(dialog().getByText("Group phone", { exact: true })).toBeVisible();
await expect(
  dialog().getByRole("button", { name: "Search Devices", exact: true }),
).toHaveCSS("background-color", "rgb(250, 250, 250)");
await expect(
  dialog().getByRole("button", { name: "Remove from group", exact: true }),
).toHaveCSS("width", "40px");
await expect(
  dialog().getByRole("button", { name: "Remove from group", exact: true }),
).toHaveCSS("height", "40px");
expect(last("/groups/id/3/devices", "GET").path).toContain("limit=10");
await dialog()
  .getByRole("checkbox", { name: "Select Group phone", exact: true })
  .check();
await dialog()
  .getByRole("button", { name: "Remove from group", exact: true })
  .click();
await confirm();
await expect
  .poll(
    () =>
      requests.filter((r) => r.path.endsWith("/groups/id/3/devices/remove"))
        .length,
  )
  .toBe(1);
expect(last("/devices/remove", "POST").body).toEqual([
  { type: "android", id: "phone-1" },
]);
await dialog()
  .getByRole("tab", { name: "Assign New Devices", exact: true })
  .click();
await expect(dialog().getByText("Group phone", { exact: true })).toBeVisible();
expect(last("/devices?", "GET").path).toContain("excludeGroupId=3");
await dialog()
  .getByRole("checkbox", { name: "Select Group phone", exact: true })
  .check();
await dialog()
  .getByRole("button", { name: "Assign Devices", exact: true })
  .click();
await confirm();
await expect(dialog()).toHaveCount(0);
expect(last("/devices/add", "POST").body).toEqual([
  { type: "android", id: "phone-1" },
]);
await card.getByRole("button", { name: "Operations", exact: true }).click();
await expect(
  dialog().getByRole("button", { name: "Ring", exact: true }),
).toBeEnabled();
await dialog().getByRole("button", { name: "Ring", exact: true }).click();
await expect
  .poll(
    () =>
      requests.filter((request) =>
        request.path.includes("/admin/devices/ring?type=group"),
      ).length,
  )
  .toBe(1);
expect(last("/admin/devices/ring", "POST").body).toEqual({
  identifiers: ["3"],
});
await expect(
  page.getByText("Operation triggered", { exact: true }),
).toBeVisible();
await page
  .getByRole("alert")
  .filter({ hasText: "Operation triggered" })
  .getByRole("button")
  .click();
await expect(
  dialog().getByRole("button", { name: "Hidden command", exact: true }),
).toHaveCount(0);
await dialog().getByRole("tab", { name: "iOS", exact: true }).click();
await expect(
  dialog().getByText("Please add iOS devices to be able to do operations."),
).toBeVisible();
expect(
  requests.filter((r) => r.path.endsWith("/groups/device-types")),
).toHaveLength(1);
expect(last("/groups/device-types", "POST").body).toEqual(["3"]);
await close();
await page.screenshot({
  path: "tests/evidence/phase-6-groups.png",
  fullPage: true,
});
await page
  .getByRole("link", { name: "More groups Add more groups here", exact: false })
  .click();
await expect(
  page.getByRole("heading", { name: "Add Group", exact: true }),
).toBeVisible();
await page
  .getByRole("radio", { name: "Hierarchical group", exact: true })
  .check();
await expect(
  page.getByRole("button", { name: "Continue", exact: true }),
).toBeDisabled();
await expect(
  page.getByRole("button", { name: "BYOD", exact: true }),
).toHaveCount(0);
await page.getByRole("button", { name: "Office", exact: true }).click();
await page.getByRole("button", { name: "Continue", exact: true }).click();
await expect(
  page.getByRole("textbox", { name: "Group Owner", exact: true }),
).toHaveValue("admin");
await expect(
  page.getByRole("button", { name: "Continue", exact: true }),
).toBeDisabled();
await page
  .getByRole("textbox", { name: "Group Name", exact: false })
  .fill(" New Subgroup ");
await page
  .getByRole("textbox", { name: "Group Description", exact: false })
  .fill("Description");
await page.getByRole("button", { name: "Continue", exact: true }).click();
await page
  .getByRole("combobox", { name: "Search User Roles", exact: true })
  .fill("IT");
await page.getByRole("option", { name: "IT", exact: true }).click();
await page.keyboard.press("Escape");
await page.getByRole("button", { name: "Continue", exact: true }).click();
await expect(
  page.getByRole("heading", {
    name: "Successfully added the group.",
    exact: true,
  }),
).toBeVisible();
expect(last("/groups/roles/share", "POST").body).toEqual({
  name: "New Subgroup",
  description: "Description",
  owner: "admin",
  parentGroupId: 1,
  roles: ["IT"],
});
await page.screenshot({
  path: "tests/evidence/phase-6-add-group-finish.png",
  fullPage: true,
});
await page.getByRole("button", { name: "Done", exact: true }).click();
await expect(page).toHaveURL(base + "/groups/");
duplicate = true;
await page.goto(base + "/groups/add-group");
await page.getByRole("button", { name: "Continue", exact: true }).click();
await page
  .getByRole("textbox", { name: "Group Name", exact: false })
  .fill("Office");
await page
  .getByRole("textbox", { name: "Group Description", exact: false })
  .fill("Description");
await page.getByRole("button", { name: "Continue", exact: true }).click();
await page.getByRole("button", { name: "Continue", exact: true }).click();
await expect(
  page.getByRole("heading", {
    name: "Group already exists with name : Office Try with another group name",
    exact: true,
  }),
).toBeVisible();
await page.getByRole("button", { name: "Back", exact: true }).click();
await expect(
  page.getByRole("combobox", { name: "Search User Roles", exact: true }),
).toBeVisible();
duplicate = false;
await page.goto(base + "/groups/1");
await page
  .getByRole("button", { name: "Edit group description", exact: true })
  .click();
await page
  .getByRole("textbox", { name: "Group Description", exact: true })
  .fill("Updated description");
await page.getByRole("button", { name: "Save", exact: true }).click();
await expect
  .poll(
    () =>
      requests.filter(
        (r) => r.path.includes("/groups/id/1") && r.method === "PUT",
      ).length,
  )
  .toBe(1);
expect(last("/groups/id/1", "PUT").body).toEqual({
  ...groups[0],
  description: "Updated description",
});
await expect(
  page.getByText("Change Group Level", { exact: true }),
).toBeVisible();
await expect(
  page.getByRole("button", { name: "Change Group Level", exact: true }),
).toHaveCount(0);
await page.screenshot({
  path: "tests/evidence/phase-6-single-group.png",
  fullPage: true,
});
await page.goto(base + "/groups/3");
await page.getByRole("button", { name: "Delete Group", exact: true }).click();
await confirm();
await expect(page).toHaveURL(base + "/groups");
expect(last("/groups/id/3", "DELETE").method).toBe("DELETE");
await page.goto(base + "/groups/10");
await expect(page.getByText("BYOD", { exact: true }).first()).toBeVisible();
await expect(
  page.getByRole("button", { name: "Edit group name", exact: true }),
).toHaveCount(0);
await expect(
  page.getByRole("button", { name: "Share Group", exact: true }),
).toHaveCount(0);
await page.getByRole("button", { name: "Devices", exact: true }).click();
await expect(
  dialog().getByRole("tab", { name: "Assign New Devices", exact: true }),
).toHaveCount(0);
await expect(
  dialog().getByRole("button", { name: "Remove from group", exact: true }),
).toHaveCount(0);
await close();
scopes = "";
await page.goto(base + "/groups");
await expect(
  page.getByText(
    "We are sorry, You do not have access to this page or resources for some reason.",
    { exact: true },
  ),
).toBeVisible();
await page.goto(base + "/groups/add-group");
await expect(
  page.getByText(
    "We are sorry, You do not have access to this page or resources for some reason.",
    { exact: true },
  ),
).toBeVisible();
await page.goto(base + "/groups/1");
await expect(
  page.getByText("Group Information", { exact: true }),
).toBeVisible();
scopes = fullScopes;
failLoad = true;
await page.goto(base + "/groups");
await expect(
  page.getByText(
    "We are sorry, You do not have access to this page or resources for some reason.",
    { exact: true },
  ),
).toBeVisible();
expect(errors).toEqual([]);
await fs.writeFile(
  "tests/evidence/phase-6-browser.json",
  JSON.stringify(
    {
      status: "passed",
      requests: requests.length,
      errors,
      flows: [
        "grid and hierarchy caps, hidden reserved groups and child filtering",
        "hierarchy navigation",
        "group update trim and sharing wrapper",
        "direct assigned policies empty state",
        "scoped group devices add/remove identifier arrays",
        "API-backed group platform eligibility with feature scopes",
        "four-step nested creation and duplicate recovery",
        "single-group rich editor save and label-only level control",
        "default-group restrictions",
        "OR page gates and ungated single-group route",
      ],
    },
    null,
    2,
  ),
);
await browser.close();
console.log("Phase 6 browser checks passed.");
