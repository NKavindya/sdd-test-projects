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
page.on("pageerror", (e) => errors.push(e.message));
const metadata: Record<string, unknown> = { PER_DEVICE_COST: "[]" };
let tasks = [
  {
    categoryCode: "COMPLIANCE",
    name: "Compliance dynamic tasks",
    enable: true,
    frequency: 300000,
    deviceTypes: ["android"],
    operationCodes: [{ operationCode: "DEVICE_INFO" }],
    configurableDeviceTypes: ["android", "ios"],
  },
];
let username = "admin";
const requests: { path: string; method: string; body: unknown }[] = [];
await page.route("**/api/device-mgt-config/**", (r) =>
  r.fulfill({ json: { isSsoEnable: false } }),
);
await page.route("**/entgra-ui-request-handler/**", (r) => {
  const req = r.request();
  const path = new URL(req.url()).pathname;
  let body;
  try {
    body = req.postDataJSON();
  } catch {
    body = req.postData();
  }
  requests.push({ path, method: req.method(), body });
  const ok = (data: unknown) => r.fulfill({ json: { data } });
  if (path.endsWith("/user")) return ok(username);
  if (path.endsWith("/login-user/scopes"))
    return ok({
      userScopes:
        "dm:conf:view admin:tenant:view dm:metadata:view dm:metadata:update dm:metadata:create admin:dynamic-task-configurations:view admin:dynamic-task-configurations:modify",
    });
  if (path.endsWith("/whitelabel")) return ok({});
  if (path.endsWith("/features")) return ok([]);
  if (path.includes("/dynamic-task-configurations/tenants/")) {
    if (req.method() === "PUT") {
      if (path.endsWith("/reset"))
        tasks = tasks.map((task) => ({
          ...task,
          frequency: 60000,
          deviceTypes: ["android"],
        }));
      else
        tasks = (body as { categorizedDynamicTasks: typeof tasks })
          .categorizedDynamicTasks;
    }
    return ok({ categorizedDynamicTasks: tasks });
  }
  if (path.endsWith("/tenants"))
    return ok([{ domain: "example.test" }, { domain: "second.test" }]);
  if (path.endsWith("/metadata/")) {
    const value = body as { metaKey: string; metaValue: unknown };
    metadata[value.metaKey] = value.metaValue;
    return ok({});
  }
  if (path.includes("/metadata/")) {
    const key = decodeURIComponent(path.split("/").at(-1)!);
    if (req.method() === "DELETE") {
      delete metadata[key];
      return ok(null);
    }
    return metadata[key] === undefined
      ? r.fulfill({ status: 404 })
      : ok({ metaKey: key, metaValue: metadata[key] });
  }
  return ok([]);
});
const base =
  process.env.ENDPOINT_MGT_TEST_URL ?? "http://127.0.0.1:5176/endpoint-mgt";
await page.goto(
  base + "/configurations/platform-configuration/general-config/billing",
);
await expect(
  page.getByText("There are no billings to show", { exact: true }),
).toBeVisible();
await page
  .getByRole("button", { name: "Add a New Billing", exact: true })
  .first()
  .click();
let dialog = page.getByRole("dialog");
await dialog.getByRole("button", { name: "Add", exact: true }).click();
await expect(
  dialog.getByText("Please input tenant domain.", { exact: true }),
).toBeVisible();
await dialog
  .getByRole("combobox", { name: "Tenant Domain", exact: false })
  .click();
await page.getByRole("option", { name: "example.test", exact: true }).click();
await dialog.getByRole("textbox", { name: "Cost", exact: false }).fill("-1");
await dialog.getByRole("button", { name: "Add", exact: true }).click();
await expect(
  dialog.getByText("Invalid cost. Please input a positive value.", {
    exact: true,
  }),
).toBeVisible();
await dialog.getByRole("textbox", { name: "Cost", exact: false }).fill("0");
await dialog.getByRole("button", { name: "Add", exact: true }).click();
await expect(dialog).toHaveCount(0);
expect(metadata["example.test_PER_DEVICE_COST"]).toBe(0);
await expect(
  page.getByRole("cell", { name: "example.test", exact: true }),
).toBeVisible();
await page
  .getByRole("button", { name: "Add a New Billing", exact: true })
  .first()
  .click();
dialog = page.getByRole("dialog");
await dialog
  .getByRole("combobox", { name: "Tenant Domain", exact: false })
  .click();
await page.getByRole("option", { name: "example.test", exact: true }).click();
await expect(
  dialog.getByRole("button", { name: "Add", exact: true }),
).toBeDisabled();
await dialog.getByRole("button", { name: "Close", exact: true }).click();
await expect(dialog).toHaveCount(0);
await page.getByRole("button", { name: "Edit Bill", exact: true }).click();
dialog = page.getByRole("dialog");
await expect(
  dialog.getByRole("textbox", { name: "Cost", exact: false }),
).toHaveValue("0");
await dialog.getByRole("textbox", { name: "Cost", exact: false }).fill("25");
await dialog.getByRole("button", { name: "Edit", exact: true }).click();
await expect(dialog).toHaveCount(0);
expect(metadata["example.test_PER_DEVICE_COST"]).toBe(25);
await fs.mkdir("tests/evidence", { recursive: true });
await page.screenshot({
  path: "tests/evidence/phase-9-billing-configuration.png",
  fullPage: true,
});
await page.getByRole("button", { name: "Delete Bill", exact: true }).click();
await page.getByRole("button", { name: "OK", exact: true }).click();
await expect.poll(() => metadata.PER_DEVICE_COST).toBe("[]");
expect(metadata["example.test_PER_DEVICE_COST"]).toBeUndefined();
username = "admin@example.test";
await page.goto(
  base + "/configurations/platform-configuration/general-config/billing",
);
await expect(
  page.getByText(
    "We are sorry, You do not have access to this page or resources for some reason.",
    { exact: true },
  ),
).toBeVisible();

username = "admin";
await page.goto(
  base + "/configurations/platform-configuration/general-config/evaluate",
);
await page.getByRole("button", { name: "Add a Tenant", exact: true }).click();
dialog = page.getByRole("dialog");
await dialog.getByRole("button", { name: "Add", exact: true }).click();
await expect(
  dialog.getByText("Please input tenant domain.", { exact: true }),
).toBeVisible();
await dialog
  .getByRole("combobox", { name: "Tenant Domain", exact: false })
  .click();
await page.getByRole("option", { name: "second.test", exact: true }).click();
await dialog.getByRole("button", { name: "Add", exact: true }).click();
await expect(dialog).toHaveCount(0);
expect(metadata.EVALUATE_TENANTS).toBe('[{"tenantDomain":"second.test"}]');
await page.screenshot({
  path: "tests/evidence/phase-9-evaluate.png",
  fullPage: true,
});
await page
  .getByRole("button", { name: "Delete Evaluate Tenant", exact: true })
  .click();
await page.getByRole("button", { name: "OK", exact: true }).click();
await expect.poll(() => metadata.EVALUATE_TENANTS).toBe("[]");

await page.goto(
  base + "/configurations/platform-configuration/general-config/task-manager",
);
const frequency = page.getByRole("textbox", {
  name: "Frequency(min) Compliance dynamic tasks",
  exact: true,
});
await expect(frequency).toHaveValue("5");
await frequency.fill("0");
const priorUpdates = requests.filter(
  (r) => r.path.includes("/dynamic-task-configurations/") && r.method === "PUT",
).length;
await page
  .getByRole("button", { name: "Update Task Config", exact: true })
  .click();
await expect(
  page.getByText("Frequency should be 1 minute or more.", { exact: true }),
).toBeVisible();
expect(
  requests.filter(
    (r) =>
      r.path.includes("/dynamic-task-configurations/") && r.method === "PUT",
  ),
).toHaveLength(priorUpdates);
await frequency.fill("2");
await page
  .getByRole("button", { name: "Update Task Config", exact: true })
  .click();
await expect.poll(() => tasks[0].frequency).toBe(120000);
await page.screenshot({
  path: "tests/evidence/phase-9-task-manager.png",
  fullPage: true,
});
await page
  .getByRole("button", { name: "Reset Task Config", exact: true })
  .click();
await expect(frequency).toHaveValue("1");
expect(errors).toEqual([]);
await fs.writeFile(
  "tests/evidence/phase-9-tenant-configuration-browser.json",
  JSON.stringify(
    { status: "passed", requests: requests.length, errors },
    null,
    2,
  ),
);
await browser.close();
console.log("Tenant billing configuration browser checks passed.");
