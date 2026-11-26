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
const config = JSON.parse(await fs.readFile("public/conf/config.json", "utf8"));
config.analyticEnabledDomains = ["carbon.super"];
for (const [group, entries] of Object.entries(config.grafanaConfig))
  for (const key of Object.keys(entries as object))
    config.grafanaConfig[group][key] =
      "d-solo/" + group + "/" + key + "?orgId=1";
const browser = await chromium.launch({
  headless: true,
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,
  args: ["--no-sandbox"],
});
const page = await browser.newPage({ viewport: { width: 1854, height: 1100 } });
const errors: string[] = [];
page.on("pageerror", (e) => errors.push(e.message));
let scopes = "grafana:api:view gm:groups:view dm:devices:view";
await page.addInitScript(() =>
  localStorage.setItem("endpoint-mgt-tour", "queued"),
);
await page.route("**/public/conf/config.json", (r) =>
  r.fulfill({ json: config }),
);
await page.route("**/api/device-mgt-config/**", (r) =>
  r.fulfill({ json: { isSsoEnable: false } }),
);
await page.route("**/entgra-ui-request-handler/**", (r) => {
  const path = new URL(r.request().url()).pathname;
  const ok = (data: unknown) => r.fulfill({ json: { data } });
  if (path.includes("/grafana/"))
    return r.fulfill({
      contentType: "text/html",
      body: "<p>Grafana fixture</p>",
    });
  if (path.endsWith("/user")) return ok("admin");
  if (path.endsWith("/login-user/scopes")) return ok({ userScopes: scopes });
  if (path.endsWith("/whitelabel")) return ok({});
  if (path.endsWith("/groups/hierarchy"))
    return ok({ deviceGroups: [{ id: 1, name: "Fleet" }], count: 1 });
  if (path.endsWith("/devices/filters"))
    return ok({ statuses: ["ACTIVE"], types: ["android"] });
  if (path.endsWith("/reports/filters")) return ok({});
  if (path.endsWith("/devices"))
    return ok({ devices: [{ name: "Phone One" }], count: 1 });
  return ok({});
});
const base =
  process.env.ENDPOINT_MGT_TEST_URL ?? "http://localhost:5180/endpoint-mgt";
async function ids(expected: number[]) {
  await expect(page.locator("iframe")).toHaveCount(expected.length);
  await expect
    .poll(async () =>
      Promise.all(
        (await page.locator("iframe").all()).map(async (f) =>
          Number(
            new URL((await f.getAttribute("src"))!).searchParams.get("panelId"),
          ),
        ),
      ),
    )
    .toEqual(expected);
}
try {
  await page.goto(base + "/dashboard");
  await ids([2, 4, 2, 2, 2, 6, 5]);
  await expect(page.getByRole("heading")).toHaveCount(0);
  const before = await page.locator("iframe").first().getAttribute("src");
  await page.getByText("Last 30 days", { exact: true }).click();
  await expect
    .poll(() => page.locator("iframe").first().getAttribute("src"))
    .not.toBe(before);
  await page.screenshot({
    path: "tests/evidence/phase-11-dashboard.png",
    fullPage: true,
  });
  await page.goto(base + "/analytics");
  await expect(page.locator("main .mantine-Card-root")).toHaveCount(10);
  await expect(page.locator("iframe")).toHaveCount(0);
  const cases: [string, number[]][] = [
    ["device-assignment", [5, 2]],
    ["device-firmware", [2]],
    ["device-hardware", [2, 4]],
    ["device-inventory", [8, 2, 4, 6, 10]],
    ["device-location", [4]],
    ["operations", [5, 2, 3]],
    ["policy", [2, 7]],
    ["security", [2, 4, 10, 8, 6, 12]],
    ["applications/applications-overview", [15, 2, 8, 13]],
    ["applications/applications-usage", [13]],
    ["applications/applications-launch", [14]],
    ["device-connectivity", [4, 6, 4, 4, 2]],
    ["device-connectivity/mobile-connectivity", [2, 2, 3, 5, 2]],
    ["device-connectivity/wifi-connectivity", [2, 2, 4]],
    ["device-connectivity/network-type-overtime", [4]],
    ["device-connectivity/signal-strength", [2, 4]],
    [
      "device-connectivity/signal-strength-by-device?deviceId=phone&connectionType=WIFI",
      [7],
    ],
    ["device-connectivity/sim-change", [5, 2, 6]],
    ["device-connectivity/sim-change-by-device?deviceId=phone", [4]],
  ];
  for (const [path, panels] of cases) {
    await page.goto(base + "/analytics/" + path);
    await ids(panels);
  }
  await page.goto(
    base +
      "/analytics/device-connectivity/mobile-connectivity?panelId=6&operator=Provider",
  );
  await ids([2]);
  await expect(
    page.getByRole("button", { name: "Search Devices", exact: true }),
  ).toHaveCount(0);
  expect(
    new URL(
      (await page.locator("iframe").getAttribute("src"))!,
    ).searchParams.get("var-operator"),
  ).toBe("Provider");
  await page.goto(
    base + "/analytics/device-connectivity/wifi-connectivity?panelId=4",
  );
  await ids([4]);
  await page.goto(base + "/analytics/device-connectivity");
  await page
    .getByRole("button", { name: "Search Devices", exact: true })
    .click();
  await page
    .getByRole("combobox", { name: "Connection type", exact: true })
    .click();
  await page.getByRole("option", { name: "WIFI", exact: true }).click();
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await expect
    .poll(async () =>
      new URL(
        (await page.locator("iframe").nth(1).getAttribute("src"))!,
      ).searchParams.get("var-connectionType"),
    )
    .toBe("WIFI");
  await expect(
    page.getByRole("link", { name: "Click for more details", exact: true }),
  ).toHaveCount(3);
  await page.goto(base + "/analytics/applications/applications-usage");
  await page.getByText("Daily usage", { exact: true }).click();
  await ids([2]);
  await page
    .getByRole("button", { name: "Search Devices", exact: true })
    .click();
  await page.getByRole("combobox", { name: "Group Name", exact: true }).click();
  await page.getByRole("option", { name: "Fleet", exact: true }).click();
  await expect
    .poll(async () =>
      new URL(
        (await page.locator("iframe").getAttribute("src"))!,
      ).searchParams.get("var-groupName"),
    )
    .toBe("Fleet");
  await page.screenshot({
    path: "tests/evidence/phase-11-applications.png",
    fullPage: true,
  });
  scopes = "";
  await page.goto(base + "/analytics/security");
  await expect(
    page.getByText("Please contact system administrator.", { exact: true }),
  ).toHaveCount(6);
  await expect(page.locator("iframe")).toHaveCount(0);
  expect(errors).toEqual([]);
  await fs.writeFile(
    "tests/evidence/phase-11-browser.json",
    JSON.stringify({ status: "passed", routes: cases.length, errors }, null, 2),
  );
  console.log("Dashboard and all Analytics route checks passed.");
} finally {
  await browser.close();
}
