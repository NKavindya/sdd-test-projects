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
  base + "/configurations/platform-configuration/ios/mdm-profile";
let entries: { name: string; value: unknown }[] = [
  { name: "sibling", value: "keep" },
];
let abm: Record<string, string> = {};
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
  if (path.endsWith("/metadata/DEP_META_KEY"))
    return ok({ metaKey: "DEP_META_KEY", metaValue: JSON.stringify(abm) });
  if (path.endsWith("/metadata/") && req.method() === "PUT") {
    abm = JSON.parse((body as { metaValue: string }).metaValue);
    return ok(null);
  }
  if (path.endsWith("/user")) return ok("admin");
  if (path.endsWith("/login-user/scopes"))
    return ok({
      userScopes: "ios:conf:view ios:conf:manage",
    });
  if (path.endsWith("/whitelabel")) return ok({});
  if (path.endsWith("/features")) return ok([]);
  if (path.endsWith("/ios/v1.0/configuration")) {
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
await page.getByRole("button", { name: "Save", exact: true }).click();
await expect(
  page.getByText("SCEP country is a required field. It cannot be empty", {
    exact: true,
  }),
).toBeVisible();
for (const [name, value] of [
  ["Country (C)", "LK"],
  ["State (ST)", "Western"],
  ["Locality (L)", "Colombo"],
  ["Organization (O)", "Company"],
  ["organization unit (OU)", "IT"],
  ["Organization Display Name", "Company"],
  ["MDM Certificate Password", "fixture-password"],
  ["MDM certificate topic ID", "fixture-topic"],
])
  await page.getByLabel(name, { exact: true }).fill(value);
await page.locator("input[type=file]").setInputFiles({
  name: "fixture.p12",
  mimeType: "application/x-pkcs12",
  buffer: Buffer.from("fixture-certificate"),
});
await expect(page.getByText("fixture.p12", { exact: true })).toBeVisible();
await page.getByRole("button", { name: "Save", exact: true }).click();
await expect
  .poll(() => entries.find((e) => e.name === "MDMCertName")?.value)
  .toBe("fixture.p12");
expect(entries).toContainEqual({ name: "iOSConfigMDMMode", value: "1" });
expect(entries).toContainEqual({ name: "sibling", value: "keep" });
expect(String(entries.find((e) => e.name === "MDMCert")?.value)).toMatch(
  /^data:application\/x-pkcs12;base64,/,
);
await page.reload();
await expect(page.getByText("fixture.p12", { exact: true })).toBeVisible();
await fs.mkdir("tests/evidence", { recursive: true });
await page.screenshot({
  path: "tests/evidence/phase-9-ios-mdm.png",
  fullPage: true,
});
await page.goto(base + "/configurations/platform-configuration/ios/ios-eula");
await page
  .getByRole("textbox", { name: "EULA", exact: true })
  .fill("License content");
await page.getByRole("button", { name: "Save", exact: true }).click();
await expect
  .poll(() => entries.find((e) => e.name === "iosEula")?.value)
  .toBe("License content");
await page.getByRole("textbox", { name: "EULA", exact: true }).fill("");
await page.getByRole("button", { name: "Save", exact: true }).click();
await expect
  .poll(() => entries.find((e) => e.name === "iosEula")?.value)
  .toBe("<p><br></p>");
await page.screenshot({
  path: "tests/evidence/phase-9-ios-eula.png",
  fullPage: true,
});
await page.goto(base + "/configurations/platform-configuration/ios/apns");
await page.getByRole("button", { name: "Save", exact: true }).click();
await expect(
  page.getByText("APNS Certificate is a required field. It cannot be empty", {
    exact: true,
  }),
).toBeVisible();
await page.locator("input[type=file]").setInputFiles({
  name: "apns.bin",
  mimeType: "application/octet-stream",
  buffer: Buffer.from("fixture-apns"),
});
await page
  .getByLabel("APNS Certificate Password", { exact: true })
  .fill("apns-fixture");
await page.getByRole("button", { name: "Save", exact: true }).click();
await expect
  .poll(() => entries.find((e) => e.name === "APNSCertName")?.value)
  .toBe("apns.bin");
expect(entries).toContainEqual({ name: "iOSConfigAPNSMode", value: "1" });
expect(entries).toContainEqual({ name: "MDMCertName", value: "fixture.p12" });
await page.reload();
await expect(page.getByText("apns.bin", { exact: true })).toBeVisible();
await page.screenshot({
  path: "tests/evidence/phase-9-ios-apns.png",
  fullPage: true,
});
await page.goto(base + "/configurations/platform-configuration/ios/dep");
await page.getByRole("button", { name: "Save", exact: true }).click();
await expect(
  page.getByText(
    "Access Secret Value is a required field. It cannot be empty",
    { exact: true },
  ),
).toBeVisible();
for (const name of [
  "Consume Key",
  "Consumer Secret",
  "Access Token",
  "Access Secret",
  "Access Token Expiry",
  "VPP Token",
])
  await page
    .getByRole("textbox", { name, exact: true })
    .fill("fixture-" + name);
await page.getByRole("button", { name: "Save", exact: true }).click();
await expect.poll(() => abm.consumerKey).toBe("fixture-Consume Key");
expect(Object.keys(abm)).toHaveLength(7);
await page.reload();
await expect(
  page.getByRole("textbox", { name: "Consumer Secret", exact: true }),
).toHaveValue("fixture-Consumer Secret");
await page.screenshot({
  path: "tests/evidence/phase-9-ios-abm.png",
  fullPage: true,
});
expect(errors).toEqual([]);
await browser.close();
console.log("iOS configuration browser checks passed.");
