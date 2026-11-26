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
    if (path.endsWith("/groups/roles/share") && response.status() >= 400)
      console.log(
        JSON.stringify({
          groupCreateStatus: response.status(),
          message: value.data ?? value.message ?? "",
        }),
      );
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
let ownedId: number | undefined;
const groupName = "codex-live-group-" + Date.now();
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
  await page.goto(base + "/groups/add-group");
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page
    .getByRole("textbox", { name: "Group Name", exact: false })
    .fill(groupName);
  await page
    .getByRole("textbox", { name: "Group Description", exact: false })
    .fill("Temporary live group verification");
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page
    .getByRole("combobox", { name: "Search User Roles", exact: true })
    .click();
  await page.getByRole("option").first().click();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await expect(
    page.getByText("Successfully added the group.", { exact: true }).first(),
  ).toBeVisible({ timeout: 15000 });
  const response = await context.request.get(
    "http://localhost:5180/entgra-ui-request-handler/invoke/device-mgt/v1.0/admin/groups/hierarchy?offset=0&limit=100&depth=3",
  );
  const data = await response.json();
  const owned = (data.data.deviceGroups as { id: number; name: string }[]).find(
    (g) => g.name === groupName,
  );
  expect(owned).toBeTruthy();
  ownedId = owned!.id;
  await page.goto(base + "/groups");
  const card = page.getByRole("article", { name: groupName, exact: true });
  await expect(
    page.getByRole("heading", { name: "Device Groups", exact: true }),
  ).toBeVisible();
  await card.getByRole("button", { name: "Update Group", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await dialog
    .getByRole("textbox", { name: "Description", exact: false })
    .fill("Updated temporary live group verification");
  await dialog.getByRole("button", { name: "Update", exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await expect(
    card.getByText("Updated temporary live group verification", {
      exact: true,
    }),
  ).toBeVisible();
  await page.goto(base + "/groups/" + ownedId);
  await expect(
    page.getByText(groupName, { exact: true }).first(),
  ).toBeVisible();
  await page.getByRole("button", { name: "Delete Group", exact: true }).click();
  await page.getByRole("button", { name: "OK", exact: true }).click();
  await expect(page).toHaveURL(base + "/groups");
  ownedId = undefined;
  expect(errors).toEqual([]);
  status = "passed";
  console.log("Live group create, update, detail and delete passed.");
} finally {
  await fs.mkdir("tests/evidence", { recursive: true });
  await fs.writeFile(
    "tests/evidence/live-group-crud.json",
    JSON.stringify(
      {
        status,
        origin: new URL(page.url()).origin,
        path: new URL(page.url()).pathname,
        requests,
        errors,
      },
      null,
      2,
    ),
  );
  const cleanupResponse = await context.request.get(
    "http://localhost:5180/entgra-ui-request-handler/invoke/device-mgt/v1.0/admin/groups/hierarchy?offset=0&limit=100&depth=3",
  );
  if (cleanupResponse.ok()) {
    const body = await cleanupResponse.json();
    const owned = (
      body.data.deviceGroups as { id: number; name: string }[]
    ).find((g) => g.name === groupName);
    if (owned)
      await context.request.delete(
        "http://localhost:5180/entgra-ui-request-handler/invoke/device-mgt/v1.0/groups/id/" +
          owned.id,
      );
  }
  await browser.close();
}
