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
const base =
  process.env.ENDPOINT_MGT_TEST_URL ?? "http://localhost:5180/endpoint-mgt";
const api =
  new URL(base).origin + "/entgra-ui-request-handler/invoke/device-mgt/v1.0";
const stamp = Date.now();
const userName = "codex-user-" + stamp;
const roleName = "codex-user-role-" + stamp;
let roleOwned = false;
let userOwned = false;
let status = "failed";
const checks: string[] = [];
page.on("response", (response) => {
  if (
    new URL(response.url()).pathname.endsWith("/device-mgt/v1.0/users") &&
    response.request().method() === "POST" &&
    response.status() === 201
  )
    userOwned = true;
});

try {
  await page.goto(base + "/login");
  await page.getByPlaceholder("Username", { exact: true }).fill(username);
  await page.getByPlaceholder("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: /^(Log in|Continue)$/ }).click();
  await expect(
    page.getByRole("button", { name: "Create", exact: true }),
  ).toBeVisible({ timeout: 30000 });
  const role = await context.request.post(api + "/roles", {
    data: { roleName: "PRIMARY/" + roleName, users: [] },
  });
  expect(role.status()).toBe(201);
  roleOwned = true;
  await page.goto(base + "/users?add-new-user=true");
  let dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  for (const [name, value] of [
    ["First Name", "Live"],
    ["Last Name", "Verification"],
    ["Username", userName],
    ["Email", userName + "@example.invalid"],
  ])
    await dialog.getByRole("textbox", { name, exact: false }).fill(value);
  const initialPassword = "Tmp!" + stamp + "A";
  await dialog.locator("input[type=password]").nth(0).fill(initialPassword);
  await dialog.locator("input[type=password]").nth(1).fill(initialPassword);
  await dialog
    .getByRole("combobox", { name: "User Roles", exact: false })
    .click();
  await page.getByRole("option", { name: new RegExp(roleName) }).click();
  await page.keyboard.press("Escape");
  await dialog.getByRole("button", { name: "Add", exact: true }).click();
  await expect(dialog).toHaveCount(0);
  userOwned = true;
  checks.push("create");
  await page.getByRole("button", { name: "Search Users", exact: true }).click();
  await page.getByRole("button", { name: "Add a tag", exact: true }).click();
  await page.getByRole("option", { name: "Username", exact: true }).click();
  await page
    .getByRole("textbox", { name: "Username", exact: true })
    .fill(userName);
  await page.getByRole("button", { name: "Search", exact: true }).click();
  const row = page.getByRole("row").filter({
    has: page.getByRole("cell", {
      name: new RegExp("^(PRIMARY/)?" + userName + "$"),
    }),
  });
  await expect(row).toHaveCount(1);
  checks.push("search");
  await row.getByRole("button", { name: "Edit User", exact: true }).click();
  dialog = page.getByRole("dialog");
  await dialog
    .getByRole("textbox", { name: "First Name", exact: false })
    .fill("Updated");
  await dialog.getByRole("button", { name: "Update", exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await expect(
    row.getByRole("cell", { name: "Updated", exact: true }),
  ).toBeVisible();
  checks.push("update");
  await row.getByRole("button", { name: "Delete User", exact: true }).click();
  await page.getByRole("button", { name: "OK", exact: true }).click();
  await expect(row).toHaveCount(0);
  userOwned = false;
  checks.push("delete");
  expect(errors).toEqual([]);
  status = "passed";
  console.log("Live user create, search, update and delete passed.");
} finally {
  const cleanup: { resource: string; status: number }[] = [];
  if (userOwned) {
    const response = await context.request.delete(
      api +
        "/users?username=" +
        encodeURIComponent(userName) +
        "&domain=PRIMARY",
    );
    cleanup.push({ resource: "owned user", status: response.status() });
  }
  if (roleOwned) {
    const response = await context.request.delete(
      api + "/roles/" + encodeURIComponent(roleName) + "?user-store=PRIMARY",
    );
    cleanup.push({ resource: "owned role", status: response.status() });
  }
  const cleanupFailures = cleanup.filter((result) => result.status >= 400);
  if (cleanupFailures.length) status = "failed";
  await fs.mkdir("tests/evidence", { recursive: true });
  await fs.writeFile(
    "tests/evidence/live-user-crud.json",
    JSON.stringify({ status, checks, requests, errors, cleanup }, null, 2),
  );
  await browser.close();
  expect(cleanupFailures).toEqual([]);
}
