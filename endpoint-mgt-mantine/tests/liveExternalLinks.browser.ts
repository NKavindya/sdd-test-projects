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
    "Set UEM_TEST_USERNAME and UEM_TEST_PASSWORD for live checks.",
  );
const base =
  process.env.ENDPOINT_MGT_TEST_URL ?? "http://localhost:5180/endpoint-mgt";
const origin = new URL(base).origin;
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
    /* cross-origin SSO document */
  }
});
const errors: string[] = [];
page.on("pageerror", (e) => errors.push(e.message));
const checks: {
  name: string;
  path: string;
  status: number;
  contentType: string;
  target: string | null;
}[] = [];
let status = "failed";
try {
  await page.goto(base + "/login");
  await page.getByPlaceholder("Username", { exact: true }).fill(username);
  await page.getByPlaceholder("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: /^(Log in|Continue)$/ }).click();
  await expect(
    page.getByRole("button", { name: "Create", exact: true }),
  ).toBeVisible({ timeout: 30000 });
  for (const [name, path] of [
    ["App Store", "/store"],
    ["App Publisher", "/publisher"],
  ]) {
    const link = page.getByRole("link", { name, exact: true });
    await expect(link).toHaveAttribute("href", path);
    await expect(link).toHaveAttribute("target", "_blank");
    const response = await context.request.get(origin + path + "/");
    const contentType = response.headers()["content-type"] ?? "";
    checks.push({
      name,
      path,
      status: response.status(),
      contentType,
      target: await link.getAttribute("target"),
    });
    expect(response.status()).toBe(200);
    expect(contentType).toContain("text/html");
    expect(await response.text()).not.toContain("/@vite/client");
  }
  expect(errors).toEqual([]);
  status = "passed";
  console.log("Live App Store and Publisher links reach UEM documents.");
} finally {
  await fs.mkdir("tests/evidence", { recursive: true });
  await fs.writeFile(
    "tests/evidence/live-external-links.json",
    JSON.stringify({ status, checks, errors }, null, 2),
  );
  await browser.close();
}
