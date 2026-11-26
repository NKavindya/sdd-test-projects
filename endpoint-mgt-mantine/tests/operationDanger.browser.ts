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
const serverError = false;
const empty = false;
const permission = true;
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
          {
            code: "WIPE_DATA",
            name: "Factory Reset",
            metadataEntries: [
              {
                name: "operationMeta",
                value: {
                  method: "POST",
                  uri: "/api/device-mgt/ios/v1.0/admin/devices/wipe-data",
                  uiParams: [],
                },
              },
            ],
            confirmationTexts: {
              deleteConfirmModalTitle: "wipe_data",
              deleteConfirmModalText: "wipe_device_data_permanent_text",
              deleteConfirmationTextDescribe: "enter_confirm_text",
              deleteConfirmationText: "factory_reset",
              confirmText: "factory_reset",
              cancelText: "cancel",
              inputLabel: "enter_confirmation",
            },
            dangerZoneTooltipTexts: {
              toolTipTitle: "factory_reset",
              toolTipPopConfirmText: "factory_reset_permanent",
              confirmText: "factory_reset",
              cancelText: "cancel",
            },
          },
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
  return route.fulfill({ status: 201, json: { data: {} } });
});
try {
  await page.goto(base + "/devices");
  await page
    .getByRole("checkbox", { name: "Select iPad Pro 13", exact: true })
    .check();
  await page.getByRole("button", { name: "Operations", exact: true }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Factory Reset", exact: true })
    .click();
  expect(calls.filter((call) => call.url.includes("/wipe-data"))).toHaveLength(
    0,
  );
  await page
    .locator(".mantine-Popover-dropdown")
    .getByRole("button", { name: "Factory Reset", exact: true })
    .click();
  const confirmation = page.getByRole("dialog").last();
  await expect(confirmation.getByRole("textbox")).toBeVisible();
  await expect(
    confirmation.getByRole("button", { name: "Factory Reset", exact: true }),
  ).toBeDisabled();
  await confirmation.getByRole("textbox").fill("wrong");
  await expect(
    confirmation.getByRole("button", { name: "Factory Reset", exact: true }),
  ).toBeDisabled();
  await confirmation.getByRole("textbox").fill("Factory Reset");
  await confirmation
    .getByRole("button", { name: "Factory Reset", exact: true })
    .click();
  await expect
    .poll(
      () =>
        calls.filter((call) => call.url.includes("/wipe-data?type=device"))
          .length,
    )
    .toBe(1);
  expect(
    calls.find((call) => call.url.includes("/wipe-data?type=device"))?.body,
  ).toEqual({ operation: {}, deviceIDs: ["test-0"] });
  expect(errors).toEqual([]);
  await fs.writeFile(
    "tests/evidence/operation-danger.json",
    JSON.stringify(
      {
        status: "passed",
        checks: [
          "no send before popover confirmation",
          "exact typed phrase",
          "explicit device target",
        ],
        errors,
      },
      null,
      2,
    ),
  );
  console.log("Dangerous operation confirmation passed.");
} finally {
  await browser.close();
}
