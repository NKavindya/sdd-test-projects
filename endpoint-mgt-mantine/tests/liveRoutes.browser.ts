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
let grantedScopes = new Set<string>();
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
    if (
      path.endsWith("/login-user/scopes") &&
      typeof value.data?.userScopes === "string"
    )
      grantedScopes = new Set(value.data.userScopes.split(/\s+/));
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
const routes: string[] = [
  "/reports",
  "/reports/unknown-category",
  "/reports/dynamic/missing-report",
  "/billing",
  "/billing/2026",
  "/devices",
  "/users",
  "/roles",
  "/tags",
  "/groups",
  "/configurations/certificates",
  "/policies",
  "/devices/enroll",
  "/devices/dep-devices",
  "/devices/dep-profiles",
  "/geo-fences",
  "/device-locations",
  "/notifications",
  "/configurations/platform-configuration/general-config/general",
  "/configurations/platform-configuration/android/android-general-configurations",
  "/configurations/platform-configuration/ios/mdm-profile",
  "/configurations/platform-configuration/windows/general-config",
];
const checks: unknown[] = [];
let activeRoute = "login";
const runtimeErrors: { route: string; message: string }[] = [];
page.on("pageerror", (e) =>
  runtimeErrors.push({ route: activeRoute, message: e.message }),
);
const pending = new Set<unknown>();
page.on("request", (r) => {
  const p = new URL(r.url()).pathname;
  if (
    (p.includes("/invoke/") || p.startsWith("/api/")) &&
    !p.includes("/whitelabel/")
  )
    pending.add(r);
});
page.on("requestfinished", (r) => pending.delete(r));
page.on("requestfailed", (r) => pending.delete(r));
const settle = async () => {
  for (let i = 0; i < 40; i++) {
    await page.waitForTimeout(250);
    if (!pending.size) {
      await page.waitForTimeout(350);
      if (!pending.size) return;
    }
  }
};
const inspect = async (route: string, start: number) => {
  await settle();
  await expect(
    page.getByRole("heading", {
      name: "Error occurred while loading the configuration",
      exact: true,
    }),
  ).toHaveCount(0);
  checks.push({
    route:
      route.startsWith("/devices/") &&
      !route.startsWith("/devices/enroll") &&
      !route.startsWith("/devices/dep-")
        ? route.replace(/(\/devices\/[^/]+\/)[^/]+/, "$1<device-id>")
        : route,
    headings: await page.locator("main h1,main h2,main h3").allTextContents(),
    dialogCount: await page.getByRole("dialog").count(),
    tableRows: await page.locator("main tbody tr").count(),
    requests: requests.slice(start),
  });
};
try {
  const base =
    process.env.ENDPOINT_MGT_TEST_URL ?? "http://localhost:5180/endpoint-mgt";
  await page.goto(base + "/login");
  await expect(
    page.getByRole("heading", { name: "Sign In", exact: true }),
  ).toBeVisible({ timeout: 15000 });
  await page.getByPlaceholder("Username", { exact: true }).fill(username);
  await page.getByPlaceholder("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: /^(Log in|Continue)$/ }).click();
  await expect(
    page.getByRole("button", { name: "Create", exact: true }),
  ).toBeVisible({ timeout: 30000 });
  await settle();
  const deviceResponse = await context.request.get(
    new URL(base).origin +
      "/entgra-ui-request-handler/invoke/device-mgt/v1.0/devices?offset=0&limit=10&requireDeviceInfo=true",
  );
  if (deviceResponse.ok()) {
    const body = await deviceResponse.json();
    const device = body.data?.devices?.find(
      (d: { type: string; deviceIdentifier: string }) =>
        d.type && d.deviceIdentifier,
    );
    if (device) {
      const path =
        "/devices/" +
        encodeURIComponent(device.type) +
        "/" +
        encodeURIComponent(device.deviceIdentifier);
      for (const tab of [
        "info",
        "log",
        "policy-compliance",
        "apps",
        "accounts",
      ])
        routes.push(path + "/" + tab);
    }
  }
  for (const route of routes) {
    activeRoute = route;
    const start = requests.length;
    await page.goto(base + route);
    await expect(
      page.getByRole("button", { name: "Create", exact: true }),
    ).toBeVisible({ timeout: 15000 });
    await inspect(route, start);
  }
  for (const name of [
    "User",
    "Role",
    "Tag",
    "Group",
    "Policy",
    "Geo Fence",
    "Certificate",
    "ABM Profile",
  ]) {
    activeRoute = "Create > " + name;
    await page.goto(base + "/devices");
    await expect(
      page.getByRole("button", { name: "Create", exact: true }),
    ).toBeVisible({ timeout: 15000 });
    await page.getByRole("button", { name: "Create", exact: true }).click();
    const required: Record<string, string[]> = {
      User: ["um:users:add"],
      Role: ["rm:roles:add"],
      Tag: ["tm:tags:create"],
      Group: ["gm:admin:groups:add", "gm:groups:add"],
      Policy: ["pm:policies:add"],
      "Geo Fence": ["dm:geo:geo-fence:manage"],
      Certificate: ["cm:cert:add"],
      "ABM Profile": ["ios:dep:add"],
    };
    await expect.poll(() => grantedScopes.size).toBeGreaterThan(0);
    const item = page.getByRole("menuitem", { name, exact: true });
    if (!required[name].every((scope) => grantedScopes.has(scope))) {
      checks.push({ route: activeRoute, scopeFiltered: true });
      continue;
    }
    await expect(item).toBeVisible();
    const start = requests.length;
    await item.click();
    if (!["Group", "Policy"].includes(name))
      await expect(page.getByRole("dialog")).toBeVisible();
    else
      await expect(
        page.getByRole("heading", {
          name: name === "Group" ? "Add Group" : "Add New Policy",
          exact: true,
        }),
      ).toBeVisible();
    await inspect(activeRoute, start);
  }
  expect(runtimeErrors).toEqual([]);
  console.log(
    JSON.stringify({
      routes: checks.length,
      runtimeErrors,
      failedResponses: requests
        .filter((r) => r.status >= 400)
        .map(({ path, status }) => ({ path, status })),
    }),
  );
} finally {
  await fs.mkdir("tests/evidence", { recursive: true });
  await fs.writeFile(
    "tests/evidence/live-route-audit.json",
    JSON.stringify({ checks, runtimeErrors }, null, 2),
  );
  await browser.close();
}
