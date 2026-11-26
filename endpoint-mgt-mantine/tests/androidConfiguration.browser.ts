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
let scopes = "and:conf:view and:conf:manage";
let entries: { name: string; value: unknown }[] = [
  { name: "notifierType", value: "2" },
  { name: "fcmAPIKey", value: "placeholder" },
  { name: "notifierFrequency", value: "120000" },
  { name: "androidEula", value: "<p>Tenant license</p>" },
  { name: "isContinuousLocationEnabled", value: true },
  { name: "locationPublishFrequency", value: "10" },
  { name: "sibling", value: { retain: true } },
];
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
  if (path.endsWith("/user")) return ok("admin");
  if (path.endsWith("/login-user/scopes")) return ok({ userScopes: scopes });
  if (path.endsWith("/whitelabel")) return ok({});
  if (path.endsWith("/features")) return ok([]);
  if (path.endsWith("/android/v1.0/configuration")) {
    if (req.method() === "PUT")
      entries = (body as { configuration: typeof entries }).configuration;
    return ok({ configuration: entries });
  }
  return ok([]);
});
const base =
  (process.env.ENDPOINT_MGT_TEST_URL ?? "http://127.0.0.1:5176/endpoint-mgt") +
  "/configurations/platform-configuration";
await page.goto(base + "/android/android-general-configurations");
await expect(
  page.getByRole("textbox", { name: "API Key", exact: false }),
).toHaveValue("placeholder");
await expect(
  page.getByRole("textbox", { name: "Polling Interval", exact: false }),
).toHaveCount(0);
await expect(
  page.getByRole("combobox", {
    name: "Location Publish Frequency",
    exact: true,
  }),
).toHaveValue("10");
await page
  .getByRole("combobox", { name: "Type of Communication", exact: false })
  .click();
await page.getByRole("option", { name: "Local Polling", exact: true }).click();
await expect(
  page.getByRole("textbox", { name: "Polling Interval", exact: false }),
).toHaveValue("120");
await page
  .getByRole("textbox", { name: "Polling Interval", exact: false })
  .fill("30");
await page.getByRole("button", { name: "Save", exact: true }).click();
await expect(
  page.getByText("Minimum polling is 60 seconds", { exact: true }),
).toBeVisible();
expect(requests.filter((r) => r.method === "PUT")).toHaveLength(0);
await page
  .getByRole("textbox", { name: "Polling Interval", exact: false })
  .fill("90");
await page.getByRole("button", { name: "Save", exact: true }).click();
await expect
  .poll(() => entries.find((e) => e.name === "notifierFrequency")?.value)
  .toBe("90000");
expect(entries).toContainEqual({ name: "sibling", value: { retain: true } });
expect(requests.find((r) => r.method === "PUT")?.body).toMatchObject({
  type: "android",
});
await fs.mkdir("tests/evidence", { recursive: true });
await page.screenshot({
  path: "tests/evidence/phase-9-android-general.png",
  fullPage: true,
});
scopes = "and:conf:view";
await page.goto(base + "/android/android-general-configurations");
await expect(
  page.getByText(
    "Android Platform Configuration manage permissions are not given",
    { exact: true },
  ),
).toBeVisible();
await expect(
  page.getByRole("button", { name: "Save", exact: true }),
).toBeDisabled();
scopes = "and:conf:view and:conf:manage";
entries = [];
await page.goto(base + "/android/android-general-configurations");
await expect(
  page.getByRole("textbox", { name: "Polling Interval", exact: false }),
).toHaveValue("60");
await expect(
  page.getByRole("checkbox", {
    name: "Enable Continuous Device Location Publishing",
    exact: true,
  }),
).not.toBeChecked();

entries = [
  { name: "deviceAppList", value: "com.example.one,com.example.two" },
  { name: "isCustomDeviceNameRequired", value: true },
  { name: "sibling", value: "keep" },
];
await page.goto(base + "/android/android-general-configurations");
await expect(
  page.getByRole("button", { name: "Save", exact: true }),
).toBeVisible();
const beforePolicy = requests.filter(
  (r) => r.path.endsWith("/android/v1.0/configuration") && r.method === "GET",
).length;
await page
  .locator(
    'a[href="/endpoint-mgt/configurations/platform-configuration/android/policy-config"]',
  )
  .click();
await expect(
  page.getByRole("textbox", { name: "Restrictable App List", exact: true }),
).toHaveValue("com.example.one,com.example.two");
expect(
  requests.filter(
    (r) => r.path.endsWith("/android/v1.0/configuration") && r.method === "GET",
  ),
).toHaveLength(beforePolicy);
await page
  .getByRole("textbox", { name: "Restrictable App List", exact: true })
  .fill("");
await page
  .getByRole("checkbox", {
    name: "Force device renaming on enrollment",
    exact: true,
  })
  .uncheck();
await page.getByRole("button", { name: "Configure", exact: true }).click();
await expect
  .poll(() => entries.some((e) => e.name === "deviceAppList"))
  .toBe(false);
expect(entries).toContainEqual({
  name: "isCustomDeviceNameRequired",
  value: false,
});
expect(entries).toContainEqual({ name: "sibling", value: "keep" });
await page.screenshot({
  path: "tests/evidence/phase-9-android-policy.png",
  fullPage: true,
});

entries.push({
  name: "android.app.extra.PROVISIONING_DEVICE_ADMIN_COMPONENT_NAME",
  value: "io.entgra.agent/Admin",
});
await page.goto(base + "/android/kiosk-provisioning");
await expect(
  page.getByRole("textbox", { name: "Provisioning Component", exact: true }),
).toHaveValue("io.entgra.agent/Admin");
await expect(
  page.getByRole("combobox", { name: "Enable Encryption", exact: true }),
).toHaveValue("False");
await expect(
  page.getByRole("combobox", { name: "Enable All System Apps", exact: true }),
).toHaveValue("True");
await expect(
  page.getByRole("checkbox", { name: "MSSL Enabled", exact: true }),
).not.toBeChecked();
await page
  .getByRole("textbox", { name: "Provisioning Component", exact: true })
  .fill("");
await page
  .getByRole("combobox", { name: "Ownership Type", exact: true })
  .click();
await page.getByRole("option", { name: "COSU", exact: true }).click();
await page.getByRole("button", { name: "Save", exact: true }).click();
await expect
  .poll(() =>
    entries.some(
      (e) =>
        e.name === "android.app.extra.PROVISIONING_DEVICE_ADMIN_COMPONENT_NAME",
    ),
  )
  .toBe(false);
expect(entries).toContainEqual({
  name: "android.app.extra.PROVISIONING_SKIP_ENCRYPTION",
  value: "false",
});
expect(entries).toContainEqual({
  name: "android.app.extra.PROVISIONING_LEAVE_ALL_SYSTEM_APPS_ENABLED",
  value: "true",
});
expect(entries).toContainEqual({
  name: "android.app.extra.defaultOwner",
  value: "COSU",
});
expect(entries).toContainEqual({
  name: "android.app.extra.AuthType",
  value: false,
});
expect(entries).toContainEqual({ name: "sibling", value: "keep" });
await page.screenshot({
  path: "tests/evidence/phase-9-android-kiosk.png",
  fullPage: true,
});
expect(errors).toEqual([]);
await fs.writeFile(
  "tests/evidence/phase-9-android-browser.json",
  JSON.stringify(
    { status: "passed", requests: requests.length, errors },
    null,
    2,
  ),
);
await browser.close();
console.log("Android General configuration browser checks passed.");
