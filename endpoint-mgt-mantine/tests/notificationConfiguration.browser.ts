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
const page = await browser.newPage({ viewport: { width: 1854, height: 1100 } });
page.setDefaultTimeout(10000);
await page.addInitScript(() =>
  localStorage.setItem("endpoint-mgt-tour", "queued"),
);
const errors: string[] = [];
page.on("pageerror", (e) => errors.push(e.message));
let configs: Record<string, unknown>[] = [];
let defaults = {
  defaultArchiveType: "DB",
  defaultArchiveAfter: { value: 12, unit: "months" },
};
let duplicate = false;
const requests: { path: string; method: string; body: unknown }[] = [];
await page.route("**/api/device-mgt-config/**", (r) =>
  r.fulfill({ json: { isSsoEnable: false } }),
);
await page.route("**/entgra-ui-request-handler/**", (r) => {
  const req = r.request();
  const url = new URL(req.url());
  const path = url.pathname;
  let body;
  try {
    body = req.postDataJSON();
  } catch {
    body = req.postData();
  }
  requests.push({ path: path + url.search, method: req.method(), body });
  const ok = (data: unknown, status = 200) =>
    r.fulfill({ status, json: { data } });
  if (path.endsWith("/user")) return ok("admin");
  if (path.endsWith("/login-user/scopes"))
    return ok({
      userScopes:
        "dm:conf:view dm:notificationConfig:view dm:notificationConfig:create dm:notificationConfig:update dm:notificationConfig:delete",
    });
  if (path.endsWith("/whitelabel")) return ok({});
  if (path.endsWith("/features")) return ok([]);
  if (path.endsWith("/users/list"))
    return ok({ users: [{ username: "admin" }, { username: "operator" }] });
  if (path.endsWith("/roles")) return ok({ roles: ["admin", "operators"] });
  if (path.endsWith("/device-operations"))
    return ok([
      {
        operationCode:
          url.searchParams.get("featureType") === "task"
            ? "DAILY_TASK"
            : "DEVICE_RING",
        name:
          url.searchParams.get("featureType") === "task"
            ? "Daily Task"
            : "Device Ring",
        description: "Catalogue description",
        deviceType:
          url.searchParams.get("featureType") === "task" ? "ALL" : "android",
      },
    ]);
  if (path.endsWith("/notification-configuration/check"))
    return duplicate ? r.fulfill({ status: 409 }) : r.fulfill({ status: 204 });
  if (path.endsWith("/notification-configuration/defaults")) {
    defaults = body as typeof defaults;
    return ok(null);
  }
  if (
    /notification-configuration\/\d+$/.test(path) &&
    req.method() === "DELETE"
  ) {
    configs = configs.filter((c) => c.id !== Number(path.split("/").at(-1)));
    return ok(null);
  }
  if (path.endsWith("/notification-configuration")) {
    if (req.method() === "GET") {
      const list = configs.filter(
        (c) => c.type === url.searchParams.get("type"),
      );
      return ok({
        ...defaults,
        notificationConfigurations: list,
        totalCount: list.length,
      });
    }
    if (req.method() === "POST") {
      configs.push({
        ...(body as { notificationConfigurations: Record<string, unknown>[] })
          .notificationConfigurations[0],
        id: configs.length + 1,
      });
      return ok({ ...defaults, notificationConfigurations: configs }, 201);
    }
    const config = body as Record<string, unknown>;
    configs = configs.map((c) => (c.id === config.id ? config : c));
    return ok(config);
  }
  return ok([]);
});
const base =
  process.env.ENDPOINT_MGT_TEST_URL ?? "http://127.0.0.1:5176/endpoint-mgt";
await page.goto(
  base +
    "/configurations/platform-configuration/general-config/notifications-config",
);
await expect(
  page.getByRole("heading", { name: "Notification Config", exact: true }),
).toBeVisible();
await expect(
  page.getByRole("button", { name: "Save", exact: true }),
).toBeDisabled();
await page.getByRole("combobox", { name: "Period unit", exact: true }).click();
await page.getByRole("option", { name: "weeks", exact: true }).click();
await expect(
  page.getByRole("textbox", { name: "Period value", exact: true }),
).toHaveValue("4");
await page.getByRole("button", { name: "Save", exact: true }).click();
await expect(
  page.getByRole("button", { name: "Save", exact: true }),
).toBeDisabled();
expect(defaults.defaultArchiveAfter).toEqual({ value: 4, unit: "weeks" });
await expect(
  page
    .locator(".mantine-SimpleGrid-root")
    .first()
    .locator(":scope > *")
    .first()
    .getByRole("button", {
      name: "add a new Notification Config +",
      exact: true,
    }),
).toBeVisible();
await page
  .getByRole("button", { name: "add a new Notification Config +", exact: true })
  .click();
let dialog = page.getByRole("dialog");
await expect(dialog).toBeVisible();
await dialog.getByRole("button", { name: "Submit", exact: true }).click();
await expect(
  dialog.getByText("Select the device type", { exact: true }),
).toBeVisible();
await expect(
  dialog.getByText("Please select at least one user or role", { exact: true }),
).toBeVisible();
await dialog
  .getByRole("combobox", { name: "Device Type", exact: true })
  .click();
await page.getByRole("option", { name: "android", exact: true }).click();
await dialog
  .getByRole("combobox", { name: "Operation Code", exact: true })
  .fill("DEVICE");
await page.getByRole("option", { name: "DEVICE_RING", exact: true }).click();
await expect(
  dialog.getByRole("textbox", { name: "Configuration Name", exact: true }),
).toHaveValue("Device Ring Notifications");
await dialog
  .getByRole("combobox", { name: "Select users", exact: true })
  .fill("admin");
await page.getByRole("option", { name: "admin", exact: true }).click();
await page.keyboard.press("Escape");
await dialog
  .getByRole("switch", { name: "Enable Critical Criteria Only", exact: true })
  .press("Space");
await dialog.getByRole("button", { name: "Submit", exact: true }).click();
await expect(
  dialog.getByText("Please select at least one status.", { exact: true }),
).toBeVisible();
await dialog
  .locator('input[placeholder="Select critical statuses"]')
  .press("ArrowDown");
await page.getByRole("option", { name: "ERROR", exact: true }).click();
await page.keyboard.press("Escape");
await dialog
  .locator('input[placeholder="Select trigger points"]')
  .press("ArrowDown");
await page.getByRole("option", { name: "Immediate", exact: true }).click();
await page.keyboard.press("Escape");
await fs.mkdir("tests/evidence", { recursive: true });
await page.screenshot({
  path: "tests/evidence/phase-9-notification-form.png",
  fullPage: true,
});
await dialog.getByRole("button", { name: "Submit", exact: true }).click();
await expect(dialog).toHaveCount(0);
await expect(
  page.getByRole("heading", { name: "DEVICE_RING", exact: true }),
).toBeVisible();
const posted = requests.find(
  (r) => r.method === "POST" && r.path.endsWith("/notification-configuration"),
)!.body as {
  notificationConfigurations: {
    id: number;
    recipients: unknown;
    notificationSettings: unknown;
  }[];
};
expect(posted.notificationConfigurations[0]).toMatchObject({
  id: 0,
  recipients: { users: ["admin"], roles: [] },
  notificationSettings: {
    criticalCriteriaOnly: { status: true, criticalCriteria: ["ERROR"] },
    notificationTriggerPoints: ["immediate"],
    archiveAfter: null,
  },
});
await page
  .getByRole("button", { name: "Config Settings", exact: true })
  .click();
await expect(
  page.getByRole("dialog").getByText("General Information", { exact: true }),
).toBeVisible();
await page
  .getByRole("dialog")
  .getByRole("button", { name: "Close", exact: true })
  .click();
await expect(page.getByRole("dialog")).toHaveCount(0);
await page.getByRole("button", { name: "Recipients", exact: true }).click();
await expect(
  page.getByRole("dialog").getByText("No roles assigned", { exact: true }),
).toBeVisible();
await page
  .getByRole("dialog")
  .getByRole("button", { name: "OK", exact: true })
  .click();
await expect(page.getByRole("dialog")).toHaveCount(0);
await page.getByRole("button", { name: "Edit Config", exact: true }).click();
dialog = page.getByRole("dialog");
await expect(
  dialog.getByRole("combobox", { name: "Operation Code", exact: true }),
).toBeDisabled();
await expect(
  dialog.getByRole("combobox", { name: "Device Type", exact: true }),
).toBeDisabled();
await dialog.getByRole("button", { name: "Submit", exact: true }).click();
await expect(dialog).toHaveCount(0);
expect(
  requests.find(
    (r) => r.method === "PUT" && r.path.endsWith("/notification-configuration"),
  )?.body,
).toMatchObject({ id: 1, code: "DEVICE_RING" });
await page.screenshot({
  path: "tests/evidence/phase-9-notification-cards.png",
  fullPage: true,
});
await page.getByRole("button", { name: "Delete Config", exact: true }).click();
await page.getByRole("button", { name: "Continue", exact: true }).click();
dialog = page.getByRole("dialog");
await expect(
  dialog.getByRole("button", { name: "Delete", exact: true }),
).toBeDisabled();
await dialog
  .getByRole("textbox", { name: "Enter your username:", exact: true })
  .fill("admin");
await dialog.getByRole("button", { name: "Delete", exact: true }).click();
await expect(dialog).toHaveCount(0);
expect(configs).toEqual([]);
await page.getByRole("tab", { name: "Tasks", exact: true }).click();
await page
  .getByRole("button", { name: "add a new Notification Config +", exact: true })
  .click();
dialog = page.getByRole("dialog");
await expect(
  dialog.getByRole("combobox", { name: "Device Type", exact: true }),
).toBeDisabled();
await dialog
  .getByRole("combobox", { name: "Operation Code", exact: true })
  .click();
await page
  .getByRole("option", { name: "DAILY_TASK — Daily Task", exact: true })
  .click();
await expect(
  dialog.getByRole("combobox", { name: "Device Type", exact: true }),
).toHaveValue("ALL");
await expect(
  dialog.getByText("Notification Trigger Point", { exact: true }),
).toHaveCount(0);
await dialog
  .getByRole("combobox", { name: "Select Roles", exact: true })
  .fill("operators");
await page.getByRole("option", { name: "operators", exact: true }).click();
await page.keyboard.press("Escape");
await dialog.getByRole("button", { name: "Submit", exact: true }).click();
await expect(dialog).toHaveCount(0);
expect(
  (configs[0].notificationSettings as { notificationTriggerPoints: string[] })
    .notificationTriggerPoints,
).toEqual([]);
duplicate = true;
await page
  .getByRole("button", { name: "add a new Notification Config +", exact: true })
  .click();
await page
  .getByRole("dialog")
  .getByRole("combobox", { name: "Operation Code", exact: true })
  .click();
await page
  .getByRole("option", { name: "DAILY_TASK — Daily Task", exact: true })
  .click();
await expect(
  page.getByRole("heading", {
    name: "A duplicate notification configuration already exists.",
    exact: true,
  }),
).toBeVisible();
expect(errors).toEqual([]);
await fs.writeFile(
  "tests/evidence/phase-9-notification-config-browser.json",
  JSON.stringify(
    { status: "passed", requests: requests.length, errors },
    null,
    2,
  ),
);
await browser.close();
console.log("Notification configuration browser checks passed.");
