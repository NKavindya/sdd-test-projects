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
const base =
  process.env.ENDPOINT_MGT_TEST_URL ?? "http://localhost:5180/endpoint-mgt";
const browser = await chromium.launch({
  headless: true,
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,
  args: ["--no-sandbox"],
});
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
const errors: string[] = [];
page.on("pageerror", (error) => errors.push(error.message));
let authenticated = false;
let expire = false;
let scopes =
  "dm:devices:view dm:devices:details dm:notifications:view um:users:add rm:roles:add tm:tags:view";
await page.addInitScript(() =>
  localStorage.setItem("endpoint-mgt-tour", "queued"),
);
await page.route("**/api/device-mgt-config/**", (route) =>
  route.fulfill({ json: { isSsoEnable: false } }),
);
await page.route("**/entgra-ui-request-handler/**", async (route) => {
  const url = new URL(route.request().url());
  if (url.pathname.endsWith("/users/credentials") && expire) {
    authenticated = false;
    return route.fulfill({
      status: 401,
      json: { code: 401, data: "unauthorized" },
    });
  }

  if (url.pathname.endsWith("/traccar/token"))
    return route.fulfill({ status: 500, json: { data: null } });
  if (url.pathname.endsWith("/user"))
    return route.fulfill({
      status: authenticated ? 200 : 401,
      json: authenticated ? { data: "admin" } : { code: 401 },
    });
  if (url.pathname.endsWith("/login-user/scopes"))
    return route.fulfill({ json: { data: { userScopes: scopes } } });
  if (url.pathname.endsWith("/login")) {
    const params = new URLSearchParams(route.request().postData() ?? "");
    if (params.get("password") === "valid") {
      authenticated = true;
      return route.fulfill({ json: { data: {} } });
    }
    return route.fulfill({ status: 401, json: { code: 401 } });
  }
  if (url.pathname.endsWith("/whitelabel"))
    return route.fulfill({
      json: {
        data: { appTitle: "Entgra", footerText: "Unified Endpoint Manager" },
      },
    });
  if (url.pathname.endsWith("/ConnectSSE"))
    return route.fulfill({
      contentType: "text/event-stream",
      body: 'data: {"unreadCount":3}\n\n',
    });
  return route.fulfill({ json: { data: {} } });
});
try {
  await page.goto(base + "/devices");
  await expect(
    page.getByRole("heading", { name: "Sign In", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Log in", exact: true }).click();
  await expect(page.getByText("Please input your username!")).toBeVisible();
  await page
    .getByRole("textbox", { name: "Username", exact: true })
    .fill("admin");
  await page.getByLabel("Password", { exact: true }).fill("wrong");
  await page.getByRole("button", { name: "Log in", exact: true }).click();
  await expect(page.getByText("Invalid Login Details")).toBeVisible();
  await page.getByLabel("Password", { exact: true }).fill("valid");
  await page.getByRole("button", { name: "Log in", exact: true }).click();
  await expect(page.getByText("Endpoint Mgt", { exact: true })).toBeVisible();
  await expect(page.getByText("Device Tracker", { exact: true })).toBeVisible();
  let popups = 0;
  page.on("popup", () => {
    popups++;
  });
  await page.getByText("Device Tracker", { exact: true }).click();
  await expect(page.getByText("Error", { exact: true }).first()).toBeVisible();
  expect(popups).toBe(0);
  await expect(page.getByText("Dashboard", { exact: true })).toHaveCount(0);
  await page.screenshot({
    path: "tests/evidence/phase-0-shell.png",
    fullPage: true,
  });
  await expect(page.locator("body")).toHaveCSS("font-family", /Poppins/);
  await page.getByRole("button", { name: "Create", exact: true }).click();
  await expect(
    page.getByRole("menuitem", { name: "User", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("menuitem", { name: "Policy", exact: true }),
  ).toHaveCount(0);
  await page.keyboard.press("Escape");
  await page.getByRole("combobox", { name: "Language", exact: true }).click();
  await page.getByRole("option", { name: "🇫🇷 French" }).click();
  await expect(
    page.getByText("Gestion des terminaux", { exact: true }),
  ).toBeVisible();
  await page.getByRole("combobox", { name: "Langue", exact: true }).click();
  await page.getByRole("option", { name: "🇬🇧 Anglais" }).click();
  await page.getByRole("button", { name: "Profile", exact: true }).click();
  await page.getByRole("menuitem", { name: "Change Password" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByRole("button", { name: "Change", exact: true }).click();
  await expect(page.getByText("Required", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  await page
    .getByRole("button", { name: "Collapse menu", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Expand menu", exact: true }),
  ).toBeVisible();
  scopes = "";
  await page.goto(base + "/unknown");
  await expect(
    page.getByRole("button", { name: "Profile", exact: true }),
  ).toBeVisible();
  await expect(page.getByText("All Devices", { exact: true })).toHaveCount(0);
  expire = true;
  await page.getByRole("button", { name: "Profile", exact: true }).click();
  await page.getByRole("menuitem", { name: "Change Password" }).click();
  await page
    .getByLabel("Type your current password:", { exact: true })
    .fill("old");
  await page
    .getByLabel("Type a new password:", { exact: true })
    .fill("newpass");
  await page
    .getByLabel("Confirm your new password:", { exact: true })
    .fill("newpass");
  await page.getByRole("button", { name: "Change", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Sign In", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("Error occurred while changing password."),
  ).toHaveCount(0);
  await page.route("**/public/conf/config.json", (route) =>
    route.fulfill({ status: 500, body: "" }),
  );
  await page.reload();
  await expect(
    page.getByText("Error occurred while loading the configuration", {
      exact: true,
    }),
  ).toBeVisible();
  expect(errors).toEqual([]);
  await fs.writeFile(
    "tests/evidence/phase-0-browser.json",
    JSON.stringify(
      {
        status: "passed",
        checks: [
          "login validation",
          "invalid credentials",
          "login return URL",
          "scope menu filtering",
          "Create filtering",
          "analytics allow-list",
          "Tracker visibility and failed-token notification without a window",
          "Poppins font",
          "language switching",
          "password validation",
          "collapse",
          "unknown route shell",
        ],
        pageErrors: errors,
      },
      null,
      2,
    ),
  );
} finally {
  await browser.close();
}
