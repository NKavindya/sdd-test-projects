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
  const schema = (value: unknown, depth = 0): unknown =>
    depth > 3
      ? typeof value
      : Array.isArray(value)
        ? {
            arrayLength: value.length,
            element: value.length ? schema(value[0], depth + 1) : null,
          }
        : value && typeof value === "object"
          ? Object.fromEntries(
              Object.entries(value).map(([k, v]) => [k, schema(v, depth + 1)]),
            )
          : typeof value;
  const shapes: unknown[] = [];
  for (const path of [
    "/device-mgt/v1.0/admin/groups/hierarchy?offset=0&limit=100&depth=3",
    "/device-mgt/v1.0/geo-services/geo-fence",
    "/device-mgt/v1.0/device-firmware-models/device-types/ANDROID",
  ]) {
    const response = await context.request.get(
      "http://localhost:5180/entgra-ui-request-handler/invoke" + path,
    );
    shapes.push({
      path,
      status: response.status(),
      shape: schema(await response.json()),
    });
  }
  await fs.writeFile(
    "tests/evidence/live-response-shapes.json",
    JSON.stringify(shapes, null, 2),
  );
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
      },
      null,
      2,
    ),
  );
  await browser.close();
}
