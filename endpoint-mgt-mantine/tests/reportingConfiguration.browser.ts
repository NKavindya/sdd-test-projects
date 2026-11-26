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
  base + "/configurations/platform-configuration/reporting-config/mail-alerts";
let entries: { name: string; value: unknown }[] = [
  { name: "sibling", value: "keep" },
];
let tenants = [{ domain: "carbon.super" }, { domain: "tenant.test" }];
let permissionMap: Record<string, unknown> = {};
let tenantCatalogue: unknown = null;
let catalogue: unknown = [
  {
    name: "Default",
    description: "Default category for uncategorised reports.",
    icon: null,
    reports: [],
  },
  { name: "Ops", description: "Operations", icon: null, reports: [] },
];
let reporting: Record<string, unknown> = {};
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
  if (path.endsWith("/device-mgt-config/v1.0/tenants")) return ok(tenants);
  if (path.includes("/admin/users/domain/")) {
    tenants = tenants.filter((t) => t.domain !== "tenant.test");
    return ok(null);
  }
  if (path.endsWith("/metadata/report_permission_list"))
    return ok({ metaValue: JSON.stringify(permissionMap) });
  if (path.endsWith("/metadata/tenant.test_birt_report_permission")) {
    if (req.method() === "DELETE") {
      tenantCatalogue = null;
      return ok(null);
    }
    return tenantCatalogue
      ? ok({ metaValue: JSON.stringify(tenantCatalogue) })
      : r.fulfill({ status: 404, json: {} });
  }
  if (
    path.endsWith("/metadata/") &&
    (body as { metaKey?: string })?.metaKey === "report_permission_list"
  ) {
    permissionMap = JSON.parse((body as { metaValue: string }).metaValue);
    return ok(null);
  }
  if (
    path.endsWith("/metadata/") &&
    (body as { metaKey?: string })?.metaKey ===
      "tenant.test_birt_report_permission"
  ) {
    tenantCatalogue = JSON.parse((body as { metaValue: string }).metaValue);
    return ok(null);
  }
  if (path.endsWith("/metadata/carbon.super_birt_report_permission"))
    return ok({ metaValue: JSON.stringify(catalogue) });
  if (
    path.endsWith("/metadata/") &&
    (body as { metaKey?: string })?.metaKey ===
      "carbon.super_birt_report_permission"
  ) {
    catalogue = JSON.parse((body as { metaValue: string }).metaValue);
    return ok(null);
  }
  if (path.endsWith("/birt/template") && req.method() === "POST")
    return ok({ status: 201 });
  if (path.endsWith("/birt/template/file")) return ok({ status: 201 });
  if (path.endsWith("/metadata/REPORTING_CONFIG"))
    return ok({ metaValue: JSON.stringify(reporting) });
  if (path.endsWith("/metadata/") && req.method() === "PUT") {
    reporting = JSON.parse((body as { metaValue: string }).metaValue);
    return ok(null);
  }
  if (path.endsWith("/user")) return ok("admin");
  if (path.endsWith("/login-user/scopes"))
    return ok({
      userScopes: "admin:tenant:view um:admin:tenants:remove",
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
await page.getByRole("button", { name: "Save", exact: true }).click();
await expect(
  page.getByText("Mail Sender is a required field. It cannot be empty", {
    exact: true,
  }),
).toBeVisible();
for (const [name, value] of [
  ["Mail Sender", "sender@domain.com"],
  ["Mail Sender Password", "fixture-app-password"],
  ["Mail Subject", "Report subject"],
])
  await page.getByLabel(name, { exact: true }).fill(value);
await page
  .getByRole("combobox", { name: "Mail Receivers", exact: true })
  .fill("receiver@domain.com");
await page
  .getByRole("combobox", { name: "Mail Receivers", exact: true })
  .press("Enter");
await page.getByRole("button", { name: "Save", exact: true }).click();
await expect.poll(() => reporting.tenantDomain).toBe("carbon.super");
expect(reporting.mailReceivers).toEqual(["receiver@domain.com"]);
expect(reporting).not.toHaveProperty("mailHeaderColor");
expect(reporting).not.toHaveProperty("mailFooterColor");
await page.reload();
await expect(
  page.getByLabel("Mail Sender Password", { exact: true }),
).toHaveValue("fixture-app-password");
await expect(
  page.getByLabel("Mail Sender Password", { exact: true }),
).toHaveAttribute("type", "password");
await fs.mkdir("tests/evidence", { recursive: true });
await page.screenshot({
  path: "tests/evidence/phase-9-reporting-mail.png",
  fullPage: true,
});
await page.goto(
  base +
    "/configurations/platform-configuration/reporting-config/report-templates",
);
await page.getByRole("button", { name: /Add more reports/ }).click();
await page.getByText("URL:", { exact: true }).click();
await page
  .getByRole("textbox", { name: "URL:", exact: true })
  .fill("https://reports.example.test/device_log.rptdesign");
await page.getByRole("button", { name: "Save", exact: true }).click();
await expect(
  page.getByRole("dialog", { name: "Report Configuaration", exact: true }),
).toBeVisible();
await page
  .getByRole("textbox", { name: "Report Description", exact: true })
  .fill("Configured report");
await page.getByRole("button", { name: "Save", exact: true }).click();
await expect(page.getByRole("dialog")).toHaveCount(0);
await expect(
  page.getByText("Configured report", { exact: true }),
).toBeVisible();
await page
  .getByRole("button", { name: "Move Report to Another Category", exact: true })
  .click();
await page.getByRole("combobox", { name: "Move To", exact: true }).click();
await page.getByRole("option", { name: "Ops", exact: true }).click();
await page.getByRole("button", { name: "Move", exact: true }).click();
await expect(page.getByRole("dialog")).toHaveCount(0);
await page.getByRole("button", { name: /Add more reports/ }).click();
await page.locator("input[type=file]").setInputFiles({
  name: "discard.rptdesign",
  mimeType: "text/xml",
  buffer: Buffer.from("<report/>"),
});
await page.getByRole("button", { name: "Save", exact: true }).click();
await expect(
  page.getByRole("dialog", { name: "Report Configuaration", exact: true }),
).toBeVisible();
await page.getByRole("button", { name: "Cancel", exact: true }).click();
await expect(page.getByRole("dialog")).toHaveCount(0);
expect(
  requests.some(
    (r) =>
      r.method === "DELETE" &&
      JSON.stringify(r.body) === '["discard.rptdesign"]',
  ),
).toBe(true);
await page.getByRole("button", { name: "Delete", exact: true }).click();
await page.getByRole("button", { name: "Yes", exact: true }).click();
await expect(page.getByText("Configured report", { exact: true })).toHaveCount(
  0,
);
await page.screenshot({
  path: "tests/evidence/phase-9-report-templates.png",
  fullPage: true,
});
await page.route("https://icons.example.test/icon.png", (r) =>
  r.fulfill({
    contentType: "image/png",
    body: Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aX1sAAAAASUVORK5CYII=",
      "base64",
    ),
  }),
);
await page.goto(
  base +
    "/configurations/platform-configuration/reporting-config/report-category",
);
await page
  .getByRole("button", { name: "Add Report Category", exact: true })
  .click();
await page
  .getByRole("textbox", { name: "Report Category Name", exact: true })
  .fill("Default");
await page.getByRole("button", { name: "Add", exact: true }).click();
await expect(
  page.getByText("[Reserved category name]", { exact: true }),
).toBeVisible();
await page
  .getByRole("textbox", { name: "Report Category Name", exact: true })
  .fill("Security");
await page.getByText("URL", { exact: true }).click();
await page
  .getByRole("textbox", { name: "URL", exact: true })
  .fill("https://icons.example.test/icon.png");
await page.getByRole("button", { name: "Add", exact: true }).click();
await expect(page.getByRole("dialog")).toHaveCount(0);
await expect(page.getByText("Security", { exact: true })).toBeVisible();
expect(
  (catalogue as { name: string }[]).some((c) => c.name === "Default"),
).toBe(true);
await page.screenshot({
  path: "tests/evidence/phase-9-report-categories.png",
  fullPage: true,
});
catalogue = [
  {
    name: "Default",
    description: "Default category for uncategorised reports.",
    icon: null,
    reports: [],
  },
  {
    name: "Ops",
    description: "Operations",
    icon: null,
    reports: [
      {
        report_name: "fleet",
        report_url: null,
        report_description: "Fleet report",
        sourceType: "upload",
        designFile: "fleet.rptdesign",
      },
    ],
  },
];
await page.goto(
  base +
    "/configurations/platform-configuration/reporting-config/report-permission",
);
await page.getByRole("button", { name: "Add", exact: true }).click();
await page.getByRole("button", { name: "Add", exact: true }).last().click();
await expect(
  page.getByText("Please select a tenant domain.", { exact: true }),
).toBeVisible();
await page
  .getByRole("combobox", { name: "Tenant Domain", exact: true })
  .click();
await page.getByRole("option", { name: "tenant.test", exact: true }).click();
await page
  .getByRole("combobox", { name: "Report Category", exact: true })
  .click();
await page.getByRole("option", { name: "Ops", exact: true }).click();
await page.getByRole("combobox", { name: "Report Name", exact: true }).click();
await page.getByRole("option", { name: "fleet", exact: true }).click();
await page.keyboard.press("Escape");
await page.getByRole("button", { name: "Add", exact: true }).last().click();
await expect(page.getByRole("dialog")).toHaveCount(0);
expect(permissionMap["tenant.test"]).toEqual({ Ops: ["fleet"] });
expect(tenantCatalogue).toEqual([
  {
    name: "Ops",
    description: "Operations",
    icon: null,
    reports: [
      {
        report_name: "fleet",
        report_url: null,
        report_description: "Fleet report",
        sourceType: "upload",
        designFile: "fleet.rptdesign",
      },
    ],
  },
]);
await page.getByRole("button", { name: "Delete", exact: true }).click();
await page.getByRole("button", { name: "Yes", exact: true }).click();
await expect.poll(() => Object.keys(permissionMap).length).toBe(0);
expect(tenantCatalogue).toBeNull();
await page.screenshot({
  path: "tests/evidence/phase-9-report-permissions.png",
  fullPage: true,
});
await page.goto(
  base +
    "/configurations/platform-configuration/advanced-config/manage-tenants",
);
await expect(
  page.getByRole("cell", { name: "carbon.super", exact: true }),
).toHaveCount(0);
await page.getByRole("button", { name: "Delete Tenant", exact: true }).click();
await page
  .getByRole("button", { name: "Delete this Tenant", exact: true })
  .click();
let dialog = page.getByRole("dialog", {
  name: "Delete this Tenant",
  exact: true,
});
await dialog
  .getByRole("button", { name: "Delete Tenant", exact: true })
  .click();
await expect(
  page.getByText("Please enter the tenant domain.", { exact: true }),
).toBeVisible();
await page
  .getByRole("textbox", { name: "Enter the Tenant Domain", exact: true })
  .fill("wrong.test");
await dialog
  .getByRole("button", { name: "Delete Tenant", exact: true })
  .click();
await expect(page.getByRole("dialog")).toHaveCount(0);
expect(requests.some((r) => r.path.includes("/admin/users/domain/"))).toBe(
  false,
);
await page.getByRole("button", { name: "Delete Tenant", exact: true }).click();
await page
  .getByRole("button", { name: "Delete this Tenant", exact: true })
  .click();
dialog = page.getByRole("dialog", { name: "Delete this Tenant", exact: true });
await page
  .getByRole("textbox", { name: "Enter the Tenant Domain", exact: true })
  .fill("tenant.test");
await page
  .getByRole("checkbox", {
    name: "Delete Application Artifacts of Tenant",
    exact: true,
  })
  .check();
await dialog
  .getByRole("button", { name: "Delete Tenant", exact: true })
  .click();
await expect(page.getByRole("dialog")).toHaveCount(0);
await expect.poll(() => tenants.length).toBe(1);
await page.screenshot({
  path: "tests/evidence/phase-9-manage-tenants.png",
  fullPage: true,
});
expect(errors).toEqual([]);
await browser.close();
console.log("Reporting configuration browser checks passed.");
