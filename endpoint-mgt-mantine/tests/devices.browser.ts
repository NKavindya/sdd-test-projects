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
const base =
  process.env.ENDPOINT_MGT_TEST_URL ?? "http://localhost:5180/endpoint-mgt";
const browser = await chromium.launch({
  headless: true,
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,
  args: ["--no-sandbox"],
});
const page = await browser.newPage({ viewport: { width: 1854, height: 1000 } });
page.setDefaultTimeout(10000);
const errors: string[] = [];
page.on("pageerror", (error) => errors.push(error.message));
const calls: { method: string; url: string; body: unknown }[] = [];
let serverError = false;
let empty = false;
let permission = true;
const rows = Array.from({ length: 15 }, (_, n) => ({
  name:
    [
      "iPad Pro 13",
      "iPhone 15",
      "Dell Latitude 5440",
      "Surface Laptop 5",
      "Pixel 8",
    ][n % 5] + (n > 4 ? " " + n : ""),
  type: n % 5 < 2 ? "ios" : n % 5 < 4 ? "windows" : "android",
  deviceIdentifier: "test-" + n,
  enrolmentInfo: {
    owner: "admin",
    ownership: n % 2 ? "BYOD" : "COPE",
    status: "INACTIVE",
    dateOfLastUpdate: Date.now() - 1209600000,
  },
}));
await page.addInitScript(() =>
  localStorage.setItem("endpoint-mgt-tour", "queued"),
);
await page.route("**/api/device-mgt-config/**", (route) =>
  route.fulfill({ json: { isSsoEnable: false } }),
);
await page.route("**/entgra-ui-request-handler/**", async (route) => {
  const request = route.request();
  const url = new URL(request.url());
  let body: unknown;
  try {
    body = request.postDataJSON();
  } catch {
    body = request.postData();
  }
  calls.push({
    method: request.method(),
    url: url.pathname + url.search,
    body,
  });
  if (url.pathname.endsWith("/user"))
    return route.fulfill({ json: { data: "admin" } });
  if (url.pathname.endsWith("/login-user/scopes"))
    return route.fulfill({
      json: {
        data: {
          userScopes: permission
            ? "dm:devices:view dm:devices:ops:view dm:admin:devices:permanent-delete dm:admin:enrollment:update gm:devices:assign gm:groups:view tm:tags:mapping:create tm:tags:mapping:delete"
            : "",
        },
      },
    });
  if (url.pathname.endsWith("/whitelabel"))
    return route.fulfill({ json: { data: {} } });
  if (url.pathname.endsWith("/devices/filters"))
    return route.fulfill({
      json: {
        data: {
          statuses: ["ACTIVE", "INACTIVE", "CREATED", "REMOVED", "DELETED"],
          types: ["android", "ios", "windows"],
        },
      },
    });
  if (url.pathname.endsWith("/groups/hierarchy"))
    return route.fulfill({
      json: {
        data: {
          deviceGroups: [
            { id: 1, name: "COPE" },
            { id: 2, name: "Fleet", children: [{ id: 3, name: "Sales" }] },
          ],
          count: 3,
        },
      },
    });
  if (url.pathname.endsWith("/tags"))
    return route.fulfill({ json: { data: [{ name: "Office" }] } });
  if (url.pathname.endsWith("/users/list"))
    return route.fulfill({
      json: {
        data: {
          users: [{ username: "admin" }, { username: "operator" }],
          count: 2,
        },
      },
    });
  if (
    url.pathname.includes("/devices/device-type/") ||
    url.pathname.includes("/device-types/") ||
    url.pathname.endsWith("/device-operations")
  )
    return route.fulfill({
      json: {
        data: [
          { code: "DEVICE_RING", name: "Ring", description: "Ring the device" },
        ],
      },
    });
  if (url.pathname.endsWith("/devices")) {
    if (serverError) return route.fulfill({ status: 500, json: { code: 500 } });
    const offset = Number(url.searchParams.get("offset") ?? 0);
    const limit = Number(url.searchParams.get("limit") ?? 10);
    const filtered = url.searchParams.has("name")
      ? rows.filter((row) => row.name.includes(url.searchParams.get("name")!))
      : rows;
    return route.fulfill({
      json: {
        data: {
          devices: empty ? [] : filtered.slice(offset, offset + limit),
          count: empty ? 0 : filtered.length,
        },
      },
    });
  }
  if (url.pathname.endsWith("/search-devices"))
    return route.fulfill({ json: { data: { devices: [rows[4]], count: 1 } } });
  if (url.pathname.endsWith("/rename")) {
    const payload = body as { name: string };
    rows[0].name = payload.name;
    return route.fulfill({ status: 201, json: { data: {} } });
  }
  return route.fulfill({ json: { data: {} } });
});
try {
  await page.goto(base + "/devices");
  await expect(
    page.getByRole("link", { name: "iPad Pro 13", exact: true }),
  ).toBeVisible();
  await page.screenshot({
    path: "tests/evidence/phase-1-devices.png",
    fullPage: true,
  });
  await expect(
    page.getByRole("button", { name: "Operations", exact: true }),
  ).toBeDisabled();
  await page
    .getByRole("checkbox", { name: "Select iPad Pro 13", exact: true })
    .check();
  await expect(
    page.getByRole("button", { name: "Operations", exact: true }),
  ).toBeEnabled();
  await expect(
    page.getByRole("button", { name: "Permanent delete", exact: true }),
  ).toBeDisabled();
  await page
    .getByRole("button", { name: "Disenroll the device", exact: true })
    .click();
  await expect(page.getByText("Danger Zone", { exact: true })).toBeVisible();
  await page
    .getByRole("button", { name: "Disenroll the device", exact: true })
    .last()
    .click();
  await expect(
    page.getByRole("dialog", { name: "Disenroll this device", exact: true }),
  ).toBeVisible();
  await expect(
    page
      .getByRole("button", { name: "Disenroll the device", exact: true })
      .last(),
  ).toBeDisabled();
  await page.getByLabel(/^Enter your username:/).fill("admin");
  await expect(
    page
      .getByRole("button", { name: "Disenroll the device", exact: true })
      .last(),
  ).toBeEnabled();
  await page
    .getByRole("dialog", { name: "Disenroll this device", exact: true })
    .getByRole("button", { name: "Cancel", exact: true })
    .click();
  await page.getByRole("button", { name: "2", exact: true }).click();
  await expect(
    page.getByRole("checkbox", { name: "Select iPad Pro 13 10", exact: true }),
  ).not.toBeChecked();
  await expect(
    page.getByRole("button", { name: "Operations", exact: true }),
  ).toBeDisabled();
  await page
    .getByRole("button", { name: "Search Devices", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Add criterion", exact: true })
    .click();
  if (
    !(await page.getByRole("option", { name: "Name", exact: true }).isVisible())
  )
    await page
      .getByRole("combobox", { name: "Criterion", exact: true })
      .click();
  await page.getByRole("option", { name: "Name", exact: true }).click();
  await page.getByRole("textbox", { name: "Name", exact: true }).fill("Pixel");
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await expect(
    page.getByRole("link", { name: "Pixel 8", exact: true }),
  ).toBeVisible();
  expect(
    calls.filter((call) => call.url.includes("name=Pixel")).at(-1)?.url,
  ).toContain("offset=0");
  await page
    .getByRole("button", { name: "Advanced Search", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Set Parameters", exact: true })
    .click();
  await page
    .getByRole("textbox", { name: "Value", exact: true })
    .fill("discard");
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  await page
    .getByRole("button", { name: "Set Parameters", exact: true })
    .click();
  await expect(
    page.getByRole("textbox", { name: "Value", exact: true }),
  ).toHaveValue("");
  await page.getByRole("textbox", { name: "Value", exact: true }).fill("Pixel");
  await page.getByRole("button", { name: "OK", exact: true }).click();
  await page
    .getByRole("textbox", { name: "Location", exact: true })
    .fill("London");
  const before = calls.filter((call) =>
    call.url.includes("search-devices"),
  ).length;
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await expect(
    page.getByRole("link", { name: "Pixel 8", exact: true }),
  ).toBeVisible();
  await expect
    .poll(
      () => calls.filter((call) => call.url.includes("search-devices")).length,
    )
    .toBe(before + 1);
  expect(
    calls.filter((call) => call.url.includes("search-devices")).at(-1)?.body,
  ).toEqual({
    conditions: [
      {
        state: "AND",
        key: "DEVICE_MODEL",
        operator: "=",
        value: "Pixel",
        location: "London",
      },
    ],
  });
  await page
    .getByRole("checkbox", { name: "Device Selection Options", exact: true })
    .click();
  await page.getByText("Custom", { exact: true }).click();
  await page
    .getByLabel(
      "Extra devices for inclusion (added to the operation target):",
      { exact: true },
    )
    .fill("a, b");
  await page.screenshot({ path: "tests/evidence/phase-1-selection.png" });
  await page.getByRole("button", { name: "OK", exact: true }).click();
  await expect(
    page.getByRole("checkbox", { name: "Select Pixel 8", exact: true }),
  ).toBeDisabled();
  await expect(
    page.getByRole("button", { name: "Update Enrollment", exact: true }),
  ).toBeDisabled();
  await expect(
    page.getByRole("button", { name: "Operations", exact: true }),
  ).toBeEnabled();
  await page
    .getByRole("checkbox", { name: "Device Selection Options", exact: true })
    .uncheck();
  await page
    .getByRole("button", { name: "Clear search tags", exact: true })
    .click();
  await page
    .getByRole("checkbox", { name: "Select iPad Pro 13", exact: true })
    .check();
  await page
    .getByRole("button", { name: "Assign to groups", exact: true })
    .click();
  await expect(
    page.getByRole("checkbox", { name: "Fleet", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("checkbox", { name: "COPE", exact: true }),
  ).toHaveCount(0);
  await page.getByRole("checkbox", { name: "Sales", exact: true }).check();
  await page.getByRole("button", { name: "OK", exact: true }).click();
  await expect
    .poll(() =>
      calls.some((call) => call.url.endsWith("/groups/device/assign")),
    )
    .toBe(true);
  expect(
    calls.find((call) => call.url.endsWith("/groups/device/assign"))?.body,
  ).toEqual({
    deviceIdentifier: { id: "test-0", type: "ios" },
    deviceGroupIds: [3],
  });
  serverError = true;
  await page
    .getByRole("button", { name: "Clear search tags", exact: true })
    .click();
  await expect(
    page.getByText("Error occurred while trying to load devices.", {
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "iPad Pro 13", exact: true }),
  ).toBeVisible();
  serverError = false;
  empty = true;
  await page.reload();
  await expect(
    page.getByText("There are no devices to show", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Enroll New Device", exact: true }),
  ).toBeVisible();
  permission = false;
  await page.reload();
  await expect(
    page.getByText(
      "We are sorry, You do not have access to this page or resources for some reason.",
      { exact: true },
    ),
  ).toBeVisible();
  expect(errors).toEqual([]);
  await fs.writeFile(
    "tests/evidence/phase-1-browser.json",
    JSON.stringify(
      {
        status: "passed",
        checks: [
          "populated table",
          "bulk gating",
          "disenroll confirmations",
          "page-local selection",
          "filter page reset",
          "advanced Cancel discards",
          "one advanced POST",
          "All/Custom restrictions",
          "group hierarchy and assignment payload",
          "error preserves previous rows",
          "initial empty",
          "403 permission",
        ],
        pageErrors: errors,
      },
      null,
      2,
    ),
  );
} finally {
  await browser.close();
}
