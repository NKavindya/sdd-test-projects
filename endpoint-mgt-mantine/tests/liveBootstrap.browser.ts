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
  throw new Error(
    "Set UEM_TEST_USERNAME and UEM_TEST_PASSWORD for the live backend test.",
  );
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
await page.addInitScript(() => {
  try {
    localStorage.setItem("endpoint-mgt-tour", "queued");
  } catch {
    /* cross-origin authentication document */
  }
});
const requests: {
  path: string;
  status: number;
  shape?: string[];
  dataShape?: string[];
  dataType?: string;
}[] = [];
const errors: string[] = [];
let grantedScopes: string[] = [];
let runtimeConfigJson = false;
let uiConfigJson = false;
let createMenuCheckedAgainstLiveScopes = false;
page.on("pageerror", (e) => errors.push(e.message));
page.on("response", async (response) => {
  const path = new URL(response.url()).pathname;
  if (
    !path.startsWith("/entgra-ui-request-handler") &&
    !path.startsWith("/api/") &&
    !path.endsWith("/conf/config.json")
  )
    return;
  const item: {
    path: string;
    status: number;
    shape?: string[];
    dataShape?: string[];
    dataType?: string;
  } = { path, status: response.status() };
  requests.push(item);
  if (path.endsWith("/login")) return;
  try {
    const value = await response.json();
    if (path.endsWith("/conf/config.json"))
      runtimeConfigJson =
        response.status() === 200 &&
        response.headers()["content-type"]?.includes("application/json") ===
          true &&
        value.appName === "endpoint-mgt";
    if (path.endsWith("/configurations/ui-config"))
      uiConfigJson = response.status() === 200 && typeof value === "object";
    if (
      path.endsWith("/login-user/scopes") &&
      typeof value.data?.userScopes === "string"
    )
      grantedScopes = value.data.userScopes.split(/\s+/).filter(Boolean);
    item.shape = value && typeof value === "object" ? Object.keys(value) : [];
    item.dataType = Array.isArray(value?.data) ? "array" : typeof value?.data;
    if (
      value?.data &&
      typeof value.data === "object" &&
      !Array.isArray(value.data)
    )
      item.dataShape = Object.keys(value.data);
  } catch {
    /* binary or empty response */
  }
});
let status = "failed";
try {
  const base =
    process.env.ENDPOINT_MGT_TEST_URL ?? "http://localhost:5180/endpoint-mgt";
  await page.goto(base + "/login");
  await expect(
    page.getByRole("heading", { name: "Sign In", exact: true }),
  ).toBeVisible();
  await page.getByPlaceholder("Username", { exact: true }).fill(username);
  await page.getByPlaceholder("Password", { exact: true }).fill(password);
  const submit = page.getByRole("button", { name: /^(Log in|Continue)$/ });
  await submit.click();
  await expect(
    page.getByRole("button", { name: "Create", exact: true }),
  ).toBeVisible({ timeout: 30000 });
  await expect(page).not.toHaveURL(/\/login/);
  await page.getByRole("button", { name: "Create", exact: true }).click();
  const createItems = await page.getByRole("menuitem").allTextContents();
  await expect.poll(() => grantedScopes.length).toBeGreaterThan(0);
  const createRules: [string, string[]][] = [
    ["User", ["um:users:add"]],
    ["Role", ["rm:roles:add"]],
    ["Tag", ["tm:tags:create"]],
    ["Group", ["gm:admin:groups:add", "gm:groups:add"]],
    ["Policy", ["pm:policies:add"]],
    ["Geo Fence", ["dm:geo:geo-fence:manage"]],
    ["Certificate", ["cm:cert:add"]],
    ["ABM Profile", ["ios:dep:add"]],
  ];
  expect(createItems).toEqual(
    createRules
      .filter(([, required]) =>
        required.every((scope) => grantedScopes.includes(scope)),
      )
      .map(([name]) => name),
  );
  createMenuCheckedAgainstLiveScopes = true;
  expect(createItems).not.toContain("Subtype"); // GAP-1 explicitly hides this unrouted destination.
  await expect.poll(() => runtimeConfigJson && uiConfigJson).toBe(true);
  await expect
    .poll(() =>
      requests.some(
        (r) =>
          r.path.endsWith("/whitelabel") && r.status >= 200 && r.status < 300,
      ),
    )
    .toBe(true);
  if (grantedScopes.includes("dm:device-type:features:view"))
    await expect
      .poll(
        () =>
          new Set(
            requests
              .filter((r) => r.path.endsWith("/features") && r.status === 200)
              .map((r) => r.path),
          ).size,
      )
      .toBe(3);
  expect(errors).toEqual([]);
  await fs.mkdir("tests/evidence", { recursive: true });
  await fs.writeFile(
    "tests/evidence/live-create-menu.json",
    JSON.stringify({ createItems }, null, 2),
  );
  await page.keyboard.press("Escape");
  await expect(
    page.getByText("Error occurred while trying to load ui configurations.", {
      exact: true,
    }),
  ).toHaveCount(0);
  status = "passed";
  console.log("Live bootstrap and tenant login passed.");
} finally {
  await fs.mkdir("tests/evidence", { recursive: true });
  await fs.writeFile(
    "tests/evidence/live-bootstrap.json",
    JSON.stringify(
      {
        status,
        origin: new URL(page.url()).origin,
        path: new URL(page.url()).pathname,
        requests,
        errors,
        runtimeConfigJson,
        uiConfigJson,
        createMenuCheckedAgainstLiveScopes,
      },
      null,
      2,
    ),
  );
  await browser.close();
}
