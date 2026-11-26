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
const errors: string[] = [];
page.on("pageerror", (e) => errors.push(e.message));
await page.addInitScript(() =>
  localStorage.setItem("endpoint-mgt-tour", "queued"),
);
let scopes = "dm:devices:details dm:admin:devices:usage:view admin:tenant:view";
let empty = false;
let fail = false;
await page.route("**/api/device-mgt-config/**", (r) =>
  r.fulfill({ json: { isSsoEnable: false } }),
);
await page.route("**/entgra-ui-request-handler/**", (r) => {
  const path = new URL(r.request().url()).pathname;
  const ok = (data: unknown) => r.fulfill({ json: { data } });
  if (path.endsWith("/user")) return ok("admin");
  if (path.endsWith("/login-user/scopes")) return ok({ userScopes: scopes });
  if (path.endsWith("/whitelabel")) return ok({});
  if (path.endsWith("/tenants")) return ok([{ domain: "carbon.super" }]);
  if (path.endsWith("/metadata/carbon.super_birt_report_permission"))
    return fail
      ? r.fulfill({ status: 500, json: { message: "Failed" } })
      : ok({
          metaValue: JSON.stringify(
            empty
              ? []
              : [
                  {
                    name: "Ops",
                    description: "Fleet reports",
                    icon: null,
                    reports: [
                      {
                        report_name: "fleet_activity",
                        report_description: "Fleet activity",
                        sourceType: "upload",
                        report_url: null,
                        designFile: "fleet_activity.rptdesign",
                      },
                    ],
                  },
                ],
          ),
        });
  if (path.includes("/metadata/")) return ok(null);
  return ok({});
});
const base =
  process.env.ENDPOINT_MGT_TEST_URL ?? "http://localhost:5180/endpoint-mgt";
try {
  await page.goto(base + "/reports");
  await expect(
    page.getByRole("heading", { name: "Home", exact: true }),
  ).toBeVisible();
  await page.getByRole("link", { name: /Ops Fleet reports/ }).click();
  await expect(
    page.getByRole("heading", { name: "Ops", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("link", { name: /Fleet Activity Fleet activity/ })
    .click();
  await expect(page.getByText(/GAP-\d+/)).toHaveCount(0);
  await page.goto(base + "/reports/dynamic/fleet_activity");
  await expect(
    page.getByRole("heading", { name: "No Report Configuration", exact: true }),
  ).toBeVisible();
  empty = true;
  await page.goto(base + "/reports");
  await expect(
    page.getByText("label_no_categories", { exact: true }),
  ).toBeVisible();
  await page.screenshot({
    path: "tests/evidence/phase-10-reports-empty.png",
    fullPage: true,
  });
  await page.goto(base + "/reports/unknown");
  await expect(
    page.getByText("label_no_reports_in_category", { exact: true }),
  ).toBeVisible();
  fail = true;
  await page.goto(base + "/reports");
  await expect(
    page.getByText("Error occurred while trying to load reports.", {
      exact: true,
    }),
  ).toBeVisible();
  fail = false;
  await page.goto(base + "/billing");
  await expect(
    page.getByRole("heading", { name: "Usage", exact: true }),
  ).toBeVisible();
  await expect(page.getByText(/GAP-\d+/)).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Export Usage", exact: true }),
  ).toBeDisabled();
  await page.getByRole("button", { name: "My Documents", exact: true }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(
    page.getByRole("dialog").getByText("No data", { exact: false }),
  ).toBeVisible();
  await page.getByRole("dialog").getByRole("button").first().click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.screenshot({
    path: "tests/evidence/phase-10-usage-gap.png",
    fullPage: true,
  });
  await page.goto(base + "/billing/2026");
  await expect(
    page.getByRole("columnheader", { name: "Days Used", exact: true }),
  ).toBeVisible();
  scopes = "";
  await page.goto(base + "/reports/dynamic/fleet_activity");
  await expect(
    page.getByText("Please contact system administrator.", { exact: true }),
  ).toBeVisible();
  await page.goto(base + "/billing");
  await expect(
    page.getByText("Please contact system administrator.", { exact: true }),
  ).toBeVisible();
  expect(errors).toEqual([]);
  await fs.writeFile(
    "tests/evidence/phase-10-browser.json",
    JSON.stringify({ status: "passed", errors }, null, 2),
  );
  console.log("Reports and Usage boundary checks passed.");
} finally {
  await browser.close();
}
