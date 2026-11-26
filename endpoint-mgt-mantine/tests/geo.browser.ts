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
const page = await browser.newPage({ viewport: { width: 1854, height: 1050 } });
page.setDefaultTimeout(10000);
await page.addInitScript(() =>
  localStorage.setItem("endpoint-mgt-tour", "queued"),
);
const errors: string[] = [];
page.on("pageerror", (e) => {
  errors.push(e.message);
  console.error(e.stack);
});
let scopes =
  "dm:geo:geo-fence:manage dm:geo:an:view gm:groups:view dm:conf:view";
const requests: { path: string; method: string; body: unknown }[] = [];
await page.route("**/api/device-mgt-config/**", (r) =>
  r.fulfill({ json: { isSsoEnable: false } }),
);
await page.route("**/entgra-ui-request-handler/**", (r) => {
  const q = r.request();
  const u = new URL(q.url());
  let body;
  try {
    body = q.postDataJSON();
  } catch {
    body = q.postData();
  }
  requests.push({ path: u.pathname + u.search, method: q.method(), body });
  const ok = (data: unknown, status = 200) =>
    r.fulfill({ status, json: { data } });
  if (u.pathname.endsWith("/user")) return ok("admin");
  if (u.pathname.endsWith("/login-user/scopes"))
    return ok({ userScopes: scopes });
  if (u.pathname.endsWith("/whitelabel")) return ok({});
  if (u.pathname.endsWith("/features")) return ok([]);
  if (u.pathname.endsWith("/groups/hierarchy"))
    return ok({
      deviceGroups: [
        { id: 42, name: "HQ", children: [{ id: 43, name: "Floor 2" }] },
      ],
      count: 2,
    });
  if (u.pathname.endsWith("/configuration"))
    return ok({
      configuration: [
        {
          name: "GEO_FENCE_IN",
          value: JSON.stringify({
            actionTypes: [
              { actionType: "MAIL", recipients: ["ops@example.test"] },
            ],
          }),
        },
      ],
    });
  if (u.pathname.endsWith("/geo-fence") && q.method() === "POST")
    return ok("Geo Fence record created successfully", 201);
  if (u.pathname.endsWith("/geo-fence") && q.method() === "GET")
    return ok({
      data: [
        {
          id: 8,
          fenceName: "Office perimeter",
          description: "",
          fenceShape: "circle",
          latitude: 6.9,
          longitude: 79.8,
          radius: 200,
          eventConfig: [],
          groupIds: [],
        },
      ],
      totalDeviceCount: 1,
      recordsFiltered: 1,
    });
  return ok({ unmarkedResponse: true });
});
const base =
  process.env.ENDPOINT_MGT_TEST_URL ?? "http://127.0.0.1:5175/endpoint-mgt";
await page.goto(base + "/geo-fences?add-new-geo-fence=true");
const dialog = page.getByRole("dialog");
await expect(dialog).toBeVisible();
await expect(
  dialog.getByRole("button", { name: "Create", exact: true }),
).toBeEnabled();
await dialog.getByRole("button", { name: "Create", exact: true }).click();
await expect(
  page.getByText("Geo Fence name is a required field. It cannot be empty.", {
    exact: true,
  }),
).toBeVisible();
await expect(
  page.getByText("Device Groups is a required field. It cannot be empty.", {
    exact: true,
  }),
).toBeVisible();
await expect(
  page.getByText("Geo Fence is a required field. It cannot be empty.", {
    exact: true,
  }),
).toBeVisible();
await dialog.getByLabel("Geo Fence Name", { exact: false }).fill("HQ Zone");
await dialog.getByRole("checkbox", { name: "HQ", exact: true }).check();
await dialog.getByRole("combobox", { name: "In", exact: true }).click();
await page.getByRole("option", { name: "MAIL", exact: true }).click();
await dialog.locator("a.leaflet-draw-draw-circle").click();
const box = await dialog.locator(".leaflet-container").boundingBox();
if (!box) throw new Error("Missing drawing map");
await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
await page.mouse.down();
await page.mouse.move(box.x + box.width / 2 + 75, box.y + box.height / 2 + 35, {
  steps: 10,
});
await page.mouse.up();
await expect(dialog.locator("a.leaflet-draw-draw-circle")).toHaveCount(0);
await expect(dialog.locator("a.leaflet-draw-edit-edit")).toBeVisible();
await fs.mkdir("tests/evidence", { recursive: true });
await page.screenshot({
  path: "tests/evidence/phase-8-fence-create.png",
  fullPage: true,
});
await dialog.getByRole("button", { name: "Create", exact: true }).click();
await expect(dialog).toHaveCount(0);
await expect(
  page.getByText("Successfully created the geo fence.", { exact: true }),
).toBeVisible();
const posted = requests.find(
  (r) => r.method === "POST" && r.path.endsWith("/geo-fence"),
)!.body as {
  fenceShape: string;
  radius: number;
  groupIds: number[];
  eventConfig: unknown[];
};
expect(posted.fenceShape).toBe("circle");
expect(posted.radius).toBeGreaterThan(0);
expect(posted.groupIds).toEqual([42]);
expect(posted.eventConfig).toEqual([
  {
    eventLogic: "IN",
    actions: [{ actionType: "MAIL", recipients: ["ops@example.test"] }],
  },
]);
await page.getByText("Map View", { exact: true }).click();
await expect(page.getByLabel("Show All Names")).toBeVisible();
await page.getByLabel("Show All Names").check();
await expect(page.getByLabel("Hide All Names")).toBeChecked();
await page.goto(base + "/device-locations");
await expect(
  page.getByRole("heading", { name: "Device Locations", exact: true }),
).toBeVisible();
await expect
  .poll(() => requests.filter((r) => r.path.includes("/stats/geo-view")).length)
  .toBeGreaterThan(0);
const geo = new URL(
  "http://local" +
    requests.find((r) => r.path.includes("/stats/geo-view"))!.path,
);
for (const key of ["minLat", "maxLat", "minLong", "maxLong", "zoom"])
  expect(geo.searchParams.has(key)).toBe(true);
const prior = requests.filter((r) => r.path.endsWith("/geo-fence")).length;
await page
  .getByRole("button", { name: "View Geo-fences", exact: true })
  .click();
await expect(
  page.getByRole("button", { name: "Remove Geo-fences", exact: true }),
).toBeVisible();
await expect
  .poll(() => requests.filter((r) => r.path.endsWith("/geo-fence")).length)
  .toBe(prior + 1);
await expect(
  page.locator(".leaflet-overlay-pane path.leaflet-interactive"),
).toHaveCount(1);
await page
  .getByRole("button", { name: "Remove Geo-fences", exact: true })
  .click();
await expect(
  page.locator(".leaflet-overlay-pane path.leaflet-interactive"),
).toHaveCount(0);
await page.getByRole("button", { name: "Connectivity", exact: true }).click();
await page
  .getByRole("menuitem", { name: "WiFi Connectivity Map", exact: true })
  .click();
await expect(
  page.getByText(
    "Analytics are disabled, please contact the admin to view WiFi Connectivity Map.",
    { exact: true },
  ),
).toBeVisible();
await dialog.getByRole("button", { name: "Close", exact: true }).click();
await expect(dialog).toHaveCount(0);
await page.screenshot({
  path: "tests/evidence/phase-8-locations.png",
  fullPage: true,
});
scopes = "dm:geo:geo-fence:manage";
await page.goto(base + "/geo-fences?add-new-geo-fence=true");
await expect(
  dialog.getByText("Doesn't have permission to view device groups", {
    exact: true,
  }),
).toBeVisible();
await expect(
  dialog.getByRole("button", { name: "Create", exact: true }),
).toBeDisabled();
await expect(
  dialog.getByLabel("Geo Fence Name", { exact: false }),
).toBeDisabled();
scopes = "dm:geo:an:view";
await page.goto(base + "/device-locations");
await expect(
  page.getByText("Permission is not given to manage Geo Fences", {
    exact: true,
  }),
).toBeVisible();
const count = requests.filter((r) => r.path.includes("/geo-fence")).length;
await page
  .getByRole("button", { name: "View Geo-fences", exact: true })
  .click();
await expect(
  page.getByRole("button", { name: "Remove Geo-fences", exact: true }),
).toBeVisible();
expect(requests.filter((r) => r.path.includes("/geo-fence"))).toHaveLength(
  count,
);
scopes = "";
await page.goto(base + "/geo-fences");
await expect(
  page.getByText(
    "We are sorry, You do not have access to this page or resources for some reason.",
    { exact: true },
  ),
).toBeVisible();
expect(errors).toEqual([]);
await fs.writeFile(
  "tests/evidence/phase-8-browser.json",
  JSON.stringify(
    {
      status: "passed",
      requests: requests.length,
      errors,
      gaps: ["GAP-16", "GAP-27"],
    },
    null,
    2,
  ),
);
await browser.close();
console.log("Phase 8 browser checks passed.");
