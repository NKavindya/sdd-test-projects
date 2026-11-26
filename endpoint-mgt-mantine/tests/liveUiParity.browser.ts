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
const username = process.env.UEM_TEST_USERNAME;
const password = process.env.UEM_TEST_PASSWORD;
if (!username || !password)
  throw new Error("Set live test credentials in the environment.");
const browser = await chromium.launch({
  headless: true,
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,
  args: ["--no-sandbox"],
});
const context = await browser.newContext({
  ignoreHTTPSErrors: true,
  viewport: { width: 1440, height: 1000 },
});
const page = await context.newPage();
page.setDefaultTimeout(20000);
await page.addInitScript(() =>
  localStorage.setItem("endpoint-mgt-tour", "queued"),
);
const errors: string[] = [];
page.on("console", (message) => {
  if (message.type() === "error") console.log(message.text());
});
page.on("pageerror", (error) => errors.push(error.message));
const responses: {
  path: string;
  status: number;
  shape: string[];
  rowShape?: string[];
}[] = [];
page.on("response", async (response) => {
  const path = new URL(response.url()).pathname;
  if (!/policy-ui|groups\/device-types|device-operations|geo-fence/.test(path))
    return;
  try {
    const body = await response.json();
    const data = body?.data;
    responses.push({
      path,
      status: response.status(),
      shape: data && typeof data === "object" ? Object.keys(data) : [],
      rowShape: Array.isArray(data)
        ? Object.keys(data[0] ?? {})
        : Array.isArray(data?.data)
          ? Object.keys(data.data[0] ?? {})
          : undefined,
    });
  } catch {
    responses.push({ path, status: response.status(), shape: [] });
  }
});
const base =
  process.env.ENDPOINT_MGT_TEST_URL ?? "http://localhost:5180/endpoint-mgt";
try {
  await page.goto(base + "/login");
  await page.getByPlaceholder("Username", { exact: true }).fill(username);
  await page.getByPlaceholder("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: /^(Log in|Continue)$/ }).click();
  await expect(
    page.getByRole("button", { name: "Create", exact: true }),
  ).toBeVisible({ timeout: 30000 });

  const searchChecks = [];
  for (const [route, title] of [
    ["/devices", "Search Devices"],
    ["/policies", "Search Policies"],
    ["/users", "Search Users"],
    ["/roles", "Search Roles"],
    ["/tags", "Search Tags"],
    ["/groups", "Search Groups"],
    ["/configurations/certificates", "Search Certificates"],
    [
      "/configurations/platform-configuration/general-config/notifications-config",
      "Search Notification Configurations",
    ],
  ]) {
    await page.goto(base + route);
    const control = page.getByRole("button", { name: title, exact: true });
    await expect(control).toBeVisible();
    await expect(control).toHaveCSS("background-color", "rgb(250, 250, 250)");
    await control.click();
    const add = page
      .getByRole("button", {
        name: route === "/devices" ? "Add criterion" : "Add a tag",
        exact: true,
      })
      .first();
    await expect(add).toBeVisible();
    await expect(add).toHaveCSS("border-top-style", "dashed");
    await expect(
      page
        .getByRole("button", { name: "Clear search tags", exact: true })
        .first(),
    ).toHaveCSS("border-top-style", "dashed");
    searchChecks.push(route);
    if (route === "/policies")
      await page.screenshot({
        path: "tests/evidence/shared-search-policies-live.png",
        fullPage: true,
      });
  }
  const platforms = [];
  for (const platform of ["Android", "iOS", "Windows"]) {
    await page.goto(base + "/policy/add");
    await page.getByText(platform, { exact: true }).first().click();
    await page.getByRole("button", { name: "Continue", exact: true }).click();
    await expect(
      page.getByRole("tab", { name: "General Policies", exact: true }),
    ).toBeVisible();
    await expect(page.locator("main")).not.toContainText(
      /android_[a-z_]+_title|ios_[a-z_]+_title|windows_[a-z_]+_title/,
    );
    await page.screenshot({
      path:
        "tests/evidence/policy-" +
        platform.toLowerCase() +
        "-translated-live.png",
      fullPage: true,
    });
    platforms.push(platform);
  }
  expect(errors).toEqual([]);
  console.log(JSON.stringify({ searchChecks, platforms, errors }));
  await fs.writeFile(
    "tests/evidence/ui-parity-live.json",
    JSON.stringify({ searchChecks, platforms, errors }, null, 2),
  );
} finally {
  await browser.close();
}
