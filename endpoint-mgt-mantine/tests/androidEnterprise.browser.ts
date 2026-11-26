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
  base + "/configurations/platform-configuration/android/android-for-work";
let entries: { name: string; value: unknown }[] = [
  { name: "sibling", value: "keep" },
];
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
  if (path.endsWith("/user")) return ok("admin");
  if (path.endsWith("/login-user/scopes"))
    return ok({
      userScopes: "and:conf:view and:conf:manage and:enterprise:modify",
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
  page.getByRole("radio", { name: "Managed Google Play Account", exact: true }),
).toBeChecked();
await page
  .getByRole("textbox", { name: "Enterprise ID", exact: true })
  .fill("has spaces");
await page.getByRole("button", { name: "Save", exact: true }).click();
await expect(
  page.getByText("Enterprise ID should not contain any spaces.", {
    exact: true,
  }),
).toBeVisible();
await page
  .getByRole("textbox", { name: "Enterprise ID", exact: true })
  .fill("manual-enterprise");
await page.getByRole("button", { name: "Save", exact: true }).click();
await expect
  .poll(() => entries.find((e) => e.name === "enterpriseId")?.value)
  .toBe("manual-enterprise");
expect(entries.some((e) => e.name === "esa")).toBe(false);
await page
  .getByRole("radio", { name: "Managed Google Work Account", exact: true })
  .check();
await page
  .getByRole("textbox", { name: "Admin Email (Optional)", exact: true })
  .fill(" admin@example.test ");
await page
  .getByRole("combobox", { name: "Allowed Domains (Optional)", exact: true })
  .fill("one.test,two.test");
await page
  .getByRole("combobox", { name: "Allowed Domains (Optional)", exact: true })
  .press("Enter");
await fs.mkdir("tests/evidence", { recursive: true });
await page.screenshot({
  path: "tests/evidence/phase-9-android-enterprise-signup.png",
  fullPage: true,
});
await page
  .getByRole("button", { name: "Begin Configuration", exact: true })
  .click();
await expect(page).toHaveURL("https://google.example.test/signup");
const begin = requests.find((r) => r.path.endsWith("/enterprise/signup-url"));
expect(begin?.body).toEqual({
  callbackURL: callback,
  adminEmail: "admin@example.test",
  allowedDomains: "one.test,two.test",
});
await page
  .getByRole("link", { name: "Return to console", exact: true })
  .click();
await expect(
  page.getByRole("heading", {
    name: "Android for Work Integration Active",
    exact: true,
  }),
).toBeVisible();
await expect(page).not.toHaveURL(/enterpriseToken/);
expect(
  requests.find((r) => r.path.endsWith("/enterprise/complete-signup"))?.body,
).toEqual({
  completionToken: "completion-token",
  enterpriseToken: "enterprise-token",
});
expect(
  requests.find((r) => r.path.endsWith("/enterprise/create-esa"))?.body,
).toEqual({ enterpriseId: "enterprise-123", keyType: "googleCredentials" });
expect(entries).toContainEqual({
  name: "esa",
  value: { client_email: "esa@example.test", client_id: "esa-id" },
});
expect(entries).toContainEqual({
  name: "androidEnterpriseAccountType",
  value: "work",
});
expect(
  await page.evaluate(() => sessionStorage.getItem("completionToken")),
).toBeNull();
await expect(
  page.getByRole("link", { name: "Upgrade for free", exact: true }),
).toHaveAttribute("href", "https://upgrade.example.test/");
await page
  .getByRole("button", { name: "View full ESA payload", exact: true })
  .click();
await expect(
  page.getByText('"client_email": "esa@example.test",', { exact: false }),
).toBeVisible();
await page.screenshot({
  path: "tests/evidence/phase-9-android-enterprise-active.png",
  fullPage: true,
});
await page.getByRole("button", { name: "Unenroll", exact: true }).click();
await expect(
  page.getByText("Are you sure unregister from EMM?", { exact: true }),
).toBeVisible();
await page.getByRole("button", { name: "Yes", exact: true }).click();
await expect(
  page.getByRole("button", { name: "Begin Configuration", exact: true }),
).toBeVisible();
expect(
  requests.find((r) => r.path.endsWith("/unenroll/enterprise-123"))?.method,
).toBe("GET");
await expect.poll(() => entries).toEqual([{ name: "sibling", value: "keep" }]);
expect(errors).toEqual([]);
await fs.writeFile(
  "tests/evidence/phase-9-android-enterprise-browser.json",
  JSON.stringify(
    { status: "passed", requests: requests.length, errors },
    null,
    2,
  ),
);
await browser.close();
console.log("Android Enterprise browser checks passed.");
