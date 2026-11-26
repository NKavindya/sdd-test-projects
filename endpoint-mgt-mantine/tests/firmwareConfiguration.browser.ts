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
const base =
  process.env.ENDPOINT_MGT_TEST_URL ?? "http://127.0.0.1:5176/endpoint-mgt";
const callback =
  base + "/configurations/platform-configuration/firmware/config";
let entries: { name: string; value: unknown }[] = [
  { name: "sibling", value: "keep" },
];
let firmware: Record<string, unknown> = {};
let models: unknown = [];
const requests: { path: string; method: string; body: unknown }[] = [];
await page.route("https://google.example.test/signup", (r) =>
  r.fulfill({
    contentType: "text/html",
    body:
      '<a href="' +
      callback +
      '?enterpriseToken=enterprise-token">Return to console</a>',
  }),
);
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
  if (path.endsWith("/device-mgt/v1.0/configuration"))
    return ok({ configuration: [] });
  if (path.endsWith("/metadata/carbon.super_FIRMWARE_CONFIGS")) return ok(null);
  if (path.endsWith("/metadata") && req.method() === "PUT") {
    firmware = JSON.parse((body as { metaValue: string }).metaValue);
    return ok(null);
  }
  if (path.endsWith("/roles")) return ok({ roles: ["firmware-test"] });
  if (path.includes("/device-firmware-models/device-types/")) return ok(models);
  if (path.endsWith("/admin/device-firmware-models"))
    return r.fulfill({ status: 201, json: { data: body } });
  if (path.endsWith("/user")) return ok("admin");
  if (path.endsWith("/login-user/scopes"))
    return ok({
      userScopes:
        "dm:conf:view dm:conf:manage dm:metadata:view dm:metadata:update rm:roles:view dm:device-firmware-models:view dm:admin:device-firmware-models:create",
    });
  if (path.endsWith("/whitelabel")) return ok({});
  if (path.endsWith("/features")) return ok([]);
  if (path.endsWith("/android/v1.0/configuration")) {
    if (req.method() === "PUT")
      entries = (body as { configuration: typeof entries }).configuration;
    return ok({ configuration: entries });
  }
  if (path.endsWith("/enterprise/signup-url"))
    return ok({
      completionToken: "completion-token",
      signupURL: "https://google.example.test/signup",
    });
  if (path.endsWith("/enterprise/complete-signup"))
    return ok({ id: "enterprise-123" });
  if (path.endsWith("/enterprise/create-esa"))
    return ok({
      data: { client_email: "esa@example.test", client_id: "esa-id" },
    });
  if (path.endsWith("/enterprise/upgrade-url"))
    return ok({
      enterpriseType: "managedGooglePlayAccountsEnterprise",
      upgradeUrl: "https://upgrade.example.test",
    });
  if (path.includes("/enterprise/unenroll/")) return ok(null);
  return ok([]);
});
await page.goto(callback);
await expect(
  page.getByRole("combobox", { name: "Method", exact: true }),
).toHaveValue("App Store");
expect(requests.some((r) => r.path.endsWith("/roles"))).toBe(false);
await page
  .getByRole("combobox", {
    name: "Add roles for firmware test channels",
    exact: true,
  })
  .fill("firmware");
await expect(
  page.getByRole("option", { name: "firmware-test", exact: true }),
).toBeVisible();
await page.getByRole("option", { name: "firmware-test", exact: true }).click();
await page.keyboard.press("Escape");
await page.getByRole("combobox", { name: "Method", exact: true }).click();
await page.getByRole("option", { name: "CDN", exact: true }).click();
await page.getByRole("textbox", { name: "CDN URI", exact: true }).fill("bad");
await page.getByRole("button", { name: "Save", exact: true }).click();
await expect(
  page.getByText("Please enter a valid CDN URI", { exact: true }),
).toBeVisible();
await page
  .getByRole("textbox", { name: "CDN URI", exact: true })
  .fill("https://cdn.example.test");
await page.getByRole("button", { name: "Save", exact: true }).click();
await expect
  .poll(() => firmware.deliveryConfiguration)
  .toEqual({ method: "CDN", cdnUri: "https://cdn.example.test" });
expect(firmware.channels).toEqual(["firmware-test"]);
expect(requests.find((r) => r.method === "PUT")?.body).not.toHaveProperty(
  "dataType",
);
await fs.mkdir("tests/evidence", { recursive: true });
await page.screenshot({
  path: "tests/evidence/phase-9-firmware-config.png",
  fullPage: true,
});
await page.goto(base + "/configurations/platform-configuration/firmware/model");
models = [
  {
    firmwareModelName: "Live model binding",
    description: "Contracted model fields",
  },
];
await page.getByText("Windows", { exact: true }).last().click();
await expect
  .poll(() => requests.some((r) => r.path.endsWith("/device-types/WINDOWS")))
  .toBe(true);
await expect(
  page.getByRole("cell", { name: "Live model binding", exact: true }),
).toBeVisible();
await page
  .getByRole("button", { name: "Create Firmware Model", exact: true })
  .click();
await page.getByRole("button", { name: "Add", exact: true }).click();
await expect(
  page.getByText("Please enter the firmware model name", { exact: true }),
).toBeVisible();
await page
  .getByRole("textbox", { name: "Firmware Model Name", exact: true })
  .fill("Model");
await page
  .getByRole("textbox", { name: "Description", exact: true })
  .fill("Fixture model");
await page.getByRole("button", { name: "Add", exact: true }).click();
await expect(page.getByRole("dialog")).toHaveCount(0);
expect(
  requests.find((r) => r.path.endsWith("/admin/device-firmware-models"))?.body,
).toEqual({
  firmwareModelName: "Model",
  description: "Fixture model",
  deviceType: "WINDOWS",
});
await page.screenshot({
  path: "tests/evidence/phase-9-firmware-model.png",
  fullPage: true,
});
expect(errors).toEqual([]);
await browser.close();
console.log("Firmware configuration browser checks passed.");
