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
let ownerStatus = 200;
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
          users: [{ username: "admin" }, { username: "operator@test.com" }],
          count: 2,
        },
      },
    });
  if (url.pathname.endsWith("/admin/devices/device-owner")) {
    expect(request.headers()["content-type"]).toContain("application/json");
    if (ownerStatus !== 200)
      return route.fulfill({
        status: ownerStatus,
        body:
          ownerStatus === 400
            ? "Invalid device identifiers are found with the request."
            : "Device owner updating is failed.",
      });
    for (const row of rows)
      if ((body as string[]).includes(row.deviceIdentifier))
        row.enrolmentInfo.owner = url.searchParams.get("owner")!;
    return route.fulfill({
      json: { data: "Device owner is updated successfully." },
    });
  }
  if (
    url.pathname.includes("/devices/device-type/") ||
    url.pathname.includes("/device-types/") ||
    url.pathname.endsWith("/device-operations")
  )
    return route.fulfill({
      json: {
        data: [
          {
            code: "DEVICE_RING",
            name: "Ring",
            description: "Ring the device",
            metadataEntries: [
              {
                name: "operationMeta",
                value: {
                  method: "POST",
                  uri: "/api/device-mgt/ios/v1.0/admin/devices/ring",
                  uiParams: [],
                },
              },
            ],
          },
        ],
      },
    });
  if (url.pathname.endsWith("/ring"))
    return route.fulfill({ status: 201, json: { data: {} } });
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
rows[0].enrolmentInfo.status = "REMOVED";
try {
  await page.goto(base + "/devices");
  await page
    .getByRole("checkbox", { name: "Select iPad Pro 13", exact: true })
    .check();
  await page
    .getByRole("button", { name: "Permanent delete", exact: true })
    .click();
  const confirm = page.getByRole("dialog");
  await expect(
    confirm.getByRole("button", { name: "Delete", exact: true }),
  ).toBeDisabled();
  await confirm
    .getByRole("textbox", { name: "Enter your username:", exact: true })
    .fill("admin");
  await confirm.getByRole("button", { name: "Delete", exact: true }).click();
  await expect
    .poll(
      () =>
        calls.filter((call) =>
          call.url.endsWith("/admin/devices/permanent-delete"),
        ).length,
    )
    .toBe(1);
  expect(
    calls.find((call) => call.url.endsWith("/admin/devices/permanent-delete")),
  ).toMatchObject({ method: "PUT", body: ["test-0"] });
  rows[0].enrolmentInfo.status = "ACTIVE";
  await page.reload();
  await page
    .getByRole("checkbox", { name: "Select iPad Pro 13", exact: true })
    .check();
  async function assignToGroups() {
    await page
      .getByRole("button", { name: "Assign to groups", exact: true })
      .click();
    const picker = page.getByRole("dialog", {
      name: "Grouping Devices",
      exact: true,
    });
    await expect(
      picker.getByRole("checkbox", { name: "COPE", exact: true }),
    ).toHaveCount(0);
    await picker.getByRole("checkbox", { name: "Sales", exact: true }).check();
    await picker.getByRole("checkbox", { name: "Fleet", exact: true }).check();
    await picker.getByRole("button", { name: "OK", exact: true }).click();
    await expect(picker).toHaveCount(0);
    const toast = page
      .getByRole("alert")
      .filter({ hasText: "Successfully added to the device group." });
    await expect(toast).toContainText("Done");
    await toast.getByRole("button").click();
  }
  await assignToGroups();
  expect(
    calls.filter((call) => call.url.endsWith("/groups/device/assign")),
  ).toEqual([
    {
      method: "POST",
      url: "/entgra-ui-request-handler/invoke/device-mgt/v1.0/groups/device/assign",
      body: {
        deviceIdentifier: { id: "test-0", type: "ios" },
        deviceGroupIds: [3, 2],
      },
    },
  ]);
  expect(
    calls.some((call) =>
      call.url.endsWith("/groups/hierarchy?depth=99&offset=0&limit=99"),
    ),
  ).toBe(true);
  await page
    .getByRole("checkbox", { name: "Select iPad Pro 13", exact: true })
    .check();
  await page
    .getByRole("checkbox", { name: "Select iPhone 15", exact: true })
    .check();
  await assignToGroups();
  expect(
    calls.filter((call) => call.url.endsWith("/groups/device/assign")),
  ).toHaveLength(1);
  expect(calls.filter((call) => call.url.includes("/devices/add"))).toEqual([
    {
      method: "POST",
      url: "/entgra-ui-request-handler/invoke/device-mgt/v1.0/groups/id/3/devices/add",
      body: [
        { id: "test-0", type: "ios" },
        { id: "test-1", type: "ios" },
      ],
    },
  ]);
  await page
    .getByRole("checkbox", { name: "Select iPad Pro 13", exact: true })
    .check();
  await page.getByRole("button", { name: "Operations", exact: true }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Ring", exact: true })
    .click();
  await expect
    .poll(
      () =>
        calls.filter((call) =>
          call.url.includes("/admin/devices/ring?type=device"),
        ).length,
    )
    .toBe(1);
  expect(
    calls.find((call) => call.url.includes("/admin/devices/ring?type=device"))
      ?.body,
  ).toEqual({ operation: {}, otherIdentifiers: ["test-0"] });
  await page
    .getByRole("alert")
    .filter({ hasText: "Operation Triggered!" })
    .getByRole("button")
    .click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Close", exact: true })
    .click();
  await page.getByRole("button", { name: "Tags", exact: true }).click();
  await page
    .getByRole("menuitem", { name: "Assign Tags", exact: true })
    .click();
  await page
    .getByRole("dialog")
    .getByRole("combobox", { name: "Tags", exact: true })
    .fill("Office");
  await page.getByRole("option", { name: "Office", exact: true }).click();
  await page.keyboard.press("Escape");
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "OK", exact: true })
    .click();
  await expect
    .poll(
      () => calls.filter((call) => call.url.endsWith("/tags/mapping")).length,
    )
    .toBe(1);
  expect(
    calls.find((call) => call.url.endsWith("/tags/mapping")),
  ).toMatchObject({
    method: "POST",
    body: {
      deviceType: "ios",
      deviceIdentifiers: ["test-0"],
      tags: ["Office"],
    },
  });
  await expect(page.getByRole("dialog")).toHaveCount(0);
  const selectedDevice = page.getByRole("checkbox", {
    name: "Select iPad Pro 13",
    exact: true,
  });
  await selectedDevice.check();
  await page
    .getByRole("button", { name: "Update Enrollment", exact: true })
    .click();
  const ownerDialog = page.getByRole("dialog");
  const ownerCalls = () =>
    calls.filter((call) => call.url.includes("/admin/devices/device-owner"));
  await ownerDialog.getByRole("button", { name: "OK", exact: true }).click();
  expect(ownerCalls()).toHaveLength(0);
  await ownerDialog
    .getByRole("combobox", { name: "Owner", exact: true })
    .fill("operator");
  await page
    .getByRole("option", { name: "operator@test.com", exact: true })
    .click();
  for (const [index, status] of [400, 500].entries()) {
    ownerStatus = status;
    await ownerDialog.getByRole("button", { name: "OK", exact: true }).click();
    await expect.poll(() => ownerCalls().length).toBe(index + 1);
    const message =
      status === 400
        ? "Invalid device identifiers are found with the request."
        : "Error occurred while updating enrollment.";
    const alert = page.getByRole("alert").filter({ hasText: message });
    await expect(alert).toBeVisible();
    await expect(ownerDialog).toBeVisible();
    await expect(selectedDevice).toBeChecked();
    await alert.getByRole("button").click();
  }
  ownerStatus = 200;
  await ownerDialog.getByRole("button", { name: "OK", exact: true }).click();
  await expect.poll(() => ownerCalls().length).toBe(3);
  for (const call of ownerCalls()) {
    expect(call.method).toBe("PUT");
    expect(new URL(call.url, base).searchParams.get("owner")).toBe(
      "operator@test.com",
    );
    expect(call.body).toEqual(["test-0"]);
  }
  const ownerSuccess = page
    .getByRole("alert")
    .filter({ hasText: "Device owner changed to operator@test.com" });
  await expect(ownerSuccess).toContainText("Done");
  await expect(ownerDialog).toHaveCount(0);
  await expect(selectedDevice).not.toBeChecked();
  await expect(
    page.getByRole("cell", { name: "operator@test.com", exact: true }),
  ).toBeVisible();
  expect(errors).toEqual([]);
  await fs.writeFile(
    "tests/evidence/devices-bulk-wiring.json",
    JSON.stringify(
      {
        status: "passed",
        checked: [
          "typed permanent delete / identifier array",
          "metadata-driven device Ring / explicit target",
          "tag mapping",
          "one-device assign DTO / all ticked groups",
          "two-device add array / first ticked group only",
          "owner query / identifier array / no transfer DTO",
          "owner 400 and 500 preserve selection and allow retry",
          "owner success toast / clear selection / reload owner column",
        ],
        errors,
      },
      null,
      2,
    ),
  );
  console.log("Bulk delete, operation, tag and owner-update flows passed.");
} finally {
  await browser.close();
}
