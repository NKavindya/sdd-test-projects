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
const browser = await chromium.launch({
  headless: true,
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,
  args: ["--no-sandbox"],
});
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
page.setDefaultTimeout(15000);
await page.addInitScript(() =>
  localStorage.setItem("endpoint-mgt-tour", "queued"),
);
let schemaError = false;
const calls: string[] = [];
const errors: string[] = [];
page.on("pageerror", (error) => errors.push(error.message));
await page.route("**/api/device-mgt-config/**", (route) =>
  route.fulfill({ json: { isSsoEnable: false } }),
);
await page.route("**/entgra-ui-request-handler/**", (route) => {
  const request = route.request();
  const url = new URL(request.url());
  const path = url.pathname;
  calls.push(path + url.search);
  const ok = (data: unknown, status = 200) =>
    route.fulfill({ status, json: { data } });
  if (path.endsWith("/user")) return ok("admin");
  if (path.endsWith("/login-user/scopes"))
    return ok({
      userScopes:
        "pm:policies:add and:conf:view dm:conf:view dm:notificationConfig:view dm:notificationConfig:create dm:geo:geo-fence:manage gm:groups:view",
    });
  if (path.endsWith("/policy-ui"))
    return schemaError
      ? route.fulfill({ status: 503 })
      : ok({
          policies: [
            {
              name: "Sparse policy",
              features: [
                {
                  featureCode: "SPARSE",
                  content: { items: null, subContents: null },
                },
              ],
            },
            { name: "No features", features: null },
          ],
        });
  if (path.endsWith("/features")) return ok([]);
  if (path.endsWith("/whitelabel")) return ok({});
  if (path.endsWith("/users/list")) return ok({ users: [] });
  if (path.endsWith("/roles")) return ok({ roles: [] });
  if (path.endsWith("/device-operations"))
    return ok({ unexpected: "non-array" });
  if (path.endsWith("/notification-configuration"))
    return ok({
      notificationConfigurations: [],
      defaultArchiveType: "DB",
      defaultArchiveAfter: { value: 12, unit: "months" },
    });
  if (path.endsWith("/configuration")) return ok({ configuration: [] });
  if (path.endsWith("/groups/hierarchy"))
    return ok({ deviceGroups: [], count: 0 });
  if (path.endsWith("/geo-fence")) {
    const offset = Number(url.searchParams.get("offset") ?? 0);
    const filtered = !!url.searchParams.get("name");
    const total = filtered ? 15 : 53;
    return ok({
      recordsFiltered: total,
      totalDeviceCount: 53,
      recordsTotal: Math.min(10, total - offset),
      data: Array.from(
        { length: Math.min(10, total - offset) },
        (_, index) => ({
          id: offset + index + 1,
          fenceName: "Fence " + (offset + index + 1),
          description: "Boundary",
          fenceShape: "circle",
          latitude: 6.9,
          longitude: 79.8,
          radius: 100,
          eventConfig: [],
        }),
      ),
    });
  }
  return ok({});
});
const base =
  process.env.ENDPOINT_MGT_TEST_URL ?? "http://localhost:5180/endpoint-mgt";
try {
  await page.goto(base + "/policy/add");
  await page.getByText("Android", { exact: true }).first().click();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await expect(
    page.getByRole("tab", { name: "General Policies", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("tab", { name: "Sparse policy", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Back", exact: true }).click();
  schemaError = true;
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await expect(
    page.getByText(
      "Error occurred while trying to load policy configurations.",
      { exact: true },
    ),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Create", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", {
      name: "Error occurred while loading the configuration",
      exact: true,
    }),
  ).toHaveCount(0);
  await page.goto(
    base +
      "/configurations/platform-configuration/general-config/notifications-config",
  );
  await page
    .getByRole("button", {
      name: "add a new Notification Config +",
      exact: true,
    })
    .click();
  await page
    .getByRole("dialog")
    .getByRole("combobox", { name: "Operation Code", exact: true })
    .pressSequentially("ABC");
  await expect(page.getByText("No results", { exact: true })).toBeVisible();
  expect(
    calls.filter((path) => path.includes("/device-operations?")).length,
  ).toBeGreaterThanOrEqual(3);
  await expect(
    page.getByRole("button", { name: "Create", exact: true }),
  ).toBeVisible();
  await page.goto(base + "/geo-fences");
  await expect(
    page.getByRole("cell", { name: "Fence 1", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("showing 1-10 of 53 geo fences", { exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Search Geo Fence", exact: true })
    .click();
  await page.getByRole("button", { name: "Add a tag", exact: true }).click();
  await page
    .getByRole("option", { name: "Geo Fence Name", exact: true })
    .click();
  await page
    .getByRole("textbox", { name: "Geo Fence Name", exact: true })
    .fill("Fence");
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await expect(
    page.getByText("showing 1-10 of 15 geo fences", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "2", exact: true }).click();
  await expect(
    page.getByRole("cell", { name: "Fence 11", exact: true }),
  ).toBeVisible();
  expect(
    calls.some(
      (path) => path.includes("offset=10") && path.includes("name=Fence"),
    ),
  ).toBe(true);
  expect(errors).toEqual([]);
  console.log(
    "Spec resilience checks passed: sparse/error policy schema, non-array catalogue and filtered geo paging.",
  );
} finally {
  await browser.close();
}
