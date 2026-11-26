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
  await page.goto(base + "/policy/add");
  await page.getByText("Android", { exact: true }).first().click();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await expect(
    page.getByRole("tab", { name: "General Policies", exact: true }),
  ).toBeVisible();
  await page.screenshot({
    path: "tests/evidence/spec-parity-policy-live.png",
    fullPage: true,
  });
  await page.goto(
    base +
      "/configurations/platform-configuration/general-config/notifications-config",
  );
  await page
    .getByRole("button", {
      name: "add a new Notification Config +",
      exact: true,
    })
    .click();
  const dialog = page.getByRole("dialog");
  await dialog
    .getByRole("combobox", { name: "Device Type", exact: true })
    .click();
  await page.getByRole("option", { name: "android", exact: true }).click();
  await dialog
    .getByRole("combobox", { name: "Operation Code", exact: true })
    .pressSequentially("RING");
  await expect
    .poll(
      () =>
        responses.filter((response) =>
          response.path.endsWith("/device-operations"),
        ).length,
    )
    .toBeGreaterThan(0);
  await page.screenshot({
    path: "tests/evidence/spec-parity-notification-live.png",
    fullPage: true,
  });
  await page.goto(base + "/groups");
  const gear = page
    .getByRole("button", { name: "Operations", exact: true })
    .first();
  await gear.waitFor({ state: "visible" });
  if (await gear.count()) {
    await gear.click();
    await expect(
      page.getByRole("dialog", { name: "Operations", exact: true }),
    ).toBeVisible();
    await expect
      .poll(() =>
        responses.some((response) =>
          response.path.endsWith("/groups/device-types"),
        ),
      )
      .toBe(true);
  }
  await page.goto(base + "/geo-fences");
  await expect
    .poll(() =>
      responses.some((response) => response.path.endsWith("/geo-fence")),
    )
    .toBe(true);
  await expect(page.getByText(/GAP-\d+/)).toHaveCount(0);
  await page.screenshot({
    path: "tests/evidence/spec-parity-geo-live.png",
    fullPage: true,
  });
  await page.goto(base + "/device-locations");
  await page
    .getByRole("button", { name: "View Geo-fences", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Remove Geo-fences", exact: true }),
  ).toBeVisible();
  await expect
    .poll(() =>
      page.locator(".leaflet-overlay-pane path.leaflet-interactive").count(),
    )
    .toBeGreaterThan(0);
  expect(errors).toEqual([]);
  console.log(JSON.stringify({ errors, responses }));
  await fs.writeFile(
    "tests/evidence/spec-parity-live.json",
    JSON.stringify({ errors, responses }, null, 2),
  );
} finally {
  console.log(JSON.stringify({ errors, responses }));
  await page.screenshot({
    path: "tests/evidence/spec-parity-last.png",
    fullPage: true,
  });
  await browser.close();
}
