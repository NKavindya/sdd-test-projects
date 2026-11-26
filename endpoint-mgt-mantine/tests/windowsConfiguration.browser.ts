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
const browser = await chromium.launch({
  headless: true,
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,
  args: ["--no-sandbox"],
});
const page = await browser.newPage({ viewport: { width: 1854, height: 1100 } });
page.setDefaultTimeout(10000);
await page.addInitScript(() =>
  localStorage.setItem("endpoint-mgt-tour", "queued"),
);
const errors: string[] = [];
page.on("pageerror", (e) => errors.push(e.message));
const base =
  process.env.ENDPOINT_MGT_TEST_URL ?? "http://127.0.0.1:5176/endpoint-mgt";
const callback =
  base + "/configurations/platform-configuration/windows/general-config";
let entries: { name: string; value: unknown }[] = [
  { name: "sibling", value: "keep" },
];
let lock: Record<string, unknown> | null = null;
let wns: Record<string, unknown> = {};
let azure: Record<string, string> = {};
const requests: { path: string; method: string; body: unknown }[] = [];
await page.route("https://google.example.test/signup", (r) =>
  r.fulfill({
    contentType: "text/html",
    body:
      '<a href="' +
      callback +
      '?enterpriseToken=enterprise-token">Return to console</a>',
  }),
);
await page.route("**/api/device-mgt-config/**", (r) =>
  r.fulfill({ json: { isSsoEnable: false } }),
);
await page.route("**/entgra-ui-request-handler/**", (r) => {
  const req = r.request();
  const path = new URL(req.url()).pathname;
  let body;
  try {
    body = req.postDataJSON();
  } catch {
    body = req.postData();
  }
  requests.push({ path, method: req.method(), body });
  const ok = (data: unknown) => r.fulfill({ json: { data } });
  if (path.endsWith("/metadata/WINDOWS_ASSIGNED_ACCESS_CONFIG"))
    return lock
      ? ok({ metaValue: JSON.stringify(lock) })
      : r.fulfill({ status: 404, json: {} });
  if (
    path.endsWith("/metadata") &&
    (body as { metaKey?: string })?.metaKey === "WINDOWS_ASSIGNED_ACCESS_CONFIG"
  ) {
    lock = JSON.parse((body as { metaValue: string }).metaValue);
    return r.fulfill({
      status: req.method() === "POST" ? 201 : 200,
      json: { data: null },
    });
  }
  if (path.endsWith("/metadata/WNS_CONFIG"))
    return ok({ metaValue: JSON.stringify(wns) });
  if (
    path.endsWith("/metadata/") &&
    req.method() === "PUT" &&
    (body as { metaKey: string }).metaKey === "WNS_CONFIG"
  ) {
    wns = JSON.parse((body as { metaValue: string }).metaValue);
    return ok(null);
  }
  if (path.endsWith("/metadata/AZURE_ENROLLMENT_CONFIG"))
    return ok({ metaValue: JSON.stringify(azure) });
  if (path.endsWith("/metadata/") && req.method() === "PUT") {
    azure = JSON.parse((body as { metaValue: string }).metaValue);
    return ok(null);
  }
  if (path.endsWith("/admx-ingestion-configs"))
    return ok({ admxIngestionList: [] });
  if (path.endsWith("/admx-ingestion-config"))
    return r.fulfill({ status: 201, json: { data: body } });
  if (path.endsWith("/user")) return ok("admin");
  if (path.endsWith("/login-user/scopes"))
    return ok({
      userScopes:
        "win:conf:view win:conf:manage dm:metadata:view dm:metadata:update dm:metadata:create",
    });
  if (path.endsWith("/whitelabel")) return ok({});
  if (path.endsWith("/features")) return ok([]);
  if (path.endsWith("/windows/v1.0/configuration")) {
    if (req.method() === "PUT")
      entries = (body as { configuration: typeof entries }).configuration;
    return ok({ configuration: entries });
  }
  if (path.endsWith("/enterprise/signup-url"))
    return ok({
      completionToken: "completion-token",
      signupURL: "https://google.example.test/signup",
    });
  if (path.endsWith("/enterprise/complete-signup"))
    return ok({ id: "enterprise-123" });
  if (path.endsWith("/enterprise/create-esa"))
    return ok({
      data: { client_email: "esa@example.test", client_id: "esa-id" },
    });
  if (path.endsWith("/enterprise/upgrade-url"))
    return ok({
      enterpriseType: "managedGooglePlayAccountsEnterprise",
      upgradeUrl: "https://upgrade.example.test",
    });
  if (path.includes("/enterprise/unenroll/")) return ok(null);
  return ok([]);
});
await page.goto(callback);
await page.getByRole("button", { name: "Save", exact: true }).click();
expect(requests.filter((r) => r.method === "PUT")).toHaveLength(0);
for (const name of [
  "Number of First Retries",
  "Interval for First Set of Retries",
  "Number of Second Retries",
  "Interval for Second Set of Retries",
  "Number of Remaining Scheduled Retries",
  "Interval for Remaining Scheduled Retries",
])
  await page
    .getByRole("textbox", { name, exact: true })
    .fill(name === "Number of First Retries" ? "0" : "5");
await page.getByRole("button", { name: "Save", exact: true }).click();
await expect
  .poll(
    () => entries.find((e) => e.name === "intervalForFirstSetOfRetries")?.value,
  )
  .toBe(5);
expect(entries.some((e) => e.name === "numberOfFirstRetries")).toBe(false);
expect(entries).toContainEqual({ name: "sibling", value: "keep" });
expect(
  requests.filter((r) => r.method === "PUT").at(-1)?.body,
).not.toHaveProperty("type");
await fs.mkdir("tests/evidence", { recursive: true });
await page.screenshot({
  path: "tests/evidence/phase-9-windows-general.png",
  fullPage: true,
});
await page.goto(
  base + "/configurations/platform-configuration/windows/agent-config",
);
await expect(
  page.getByRole("textbox", {
    name: "Desktop App hosted location",
    exact: true,
  }),
).toHaveCount(0);
const prior = requests.filter((r) => r.method === "PUT").length;
await page.getByRole("button", { name: "Save", exact: true }).first().click();
expect(requests.filter((r) => r.method === "PUT")).toHaveLength(prior);
await page
  .getByRole("checkbox", {
    name: "Enable Windows agent installation",
    exact: true,
  })
  .check();
for (const name of [
  "Desktop App hosted location",
  "Desktop App package family name",
  "Desktop App certificate hash",
  "Desktop App dependency package URLs",
  "Background Service hosted location",
  "Background Service product ID",
  "Background Service file hash",
])
  await page.getByRole("textbox", { name, exact: true }).fill("fixture");
await page.locator("input[type=file]").setInputFiles({
  name: "app.crt",
  mimeType: "text/plain",
  buffer: Buffer.from(
    "-----BEGIN CERTIFICATE-----ABC-----END CERTIFICATE-----",
  ),
});
await expect(page.getByText("app.crt", { exact: true })).toBeVisible();
await page.getByRole("button", { name: "Save", exact: true }).first().click();
await expect
  .poll(() => entries.find((e) => e.name === "appxCertificate")?.value)
  .toBe("ABC");
await page
  .getByRole("textbox", { name: "Polling Interval", exact: true })
  .fill("59");
await page.getByRole("button", { name: "Save", exact: true }).last().click();
await expect(
  page.getByText("Minimum polling is 60 seconds", { exact: true }),
).toBeVisible();
await page
  .getByRole("textbox", { name: "Polling Interval", exact: true })
  .fill("90");
await page.getByRole("button", { name: "Save", exact: true }).last().click();
await expect
  .poll(() => entries.find((e) => e.name === "pollingInterval")?.value)
  .toBe("90");
expect(entries).toContainEqual({ name: "appxCertificate", value: "ABC" });
await page.screenshot({
  path: "tests/evidence/phase-9-windows-agent.png",
  fullPage: true,
});
await page.goto(
  base +
    "/configurations/platform-configuration/windows/azure-enrollment-config",
);
await page.getByRole("button", { name: "Save", exact: true }).click();
await expect(
  page.getByText(
    "Directory (tenant) ID is a required field. It cannot be empty",
    { exact: true },
  ),
).toBeVisible();
for (const name of [
  "Directory (tenant) ID",
  "Directory Primary Domain",
  "Application ID URI",
  "Application (client) ID",
  "Client Secret",
])
  await page.getByLabel(name, { exact: true }).fill("fixture");
await page.getByRole("button", { name: "Save", exact: true }).click();
await expect
  .poll(() => requests.some((r) => r.path.endsWith("/sync-azure-config")))
  .toBe(true);
expect(Object.keys(azure)).toHaveLength(5);
await expect(page.getByLabel("Client Secret", { exact: true })).toHaveAttribute(
  "type",
  "password",
);
await page.screenshot({
  path: "tests/evidence/phase-9-windows-azure.png",
  fullPage: true,
});
await page.goto(
  base + "/configurations/platform-configuration/windows/admx-ingestion-config",
);
await page.getByRole("button", { name: "Import", exact: true }).click();
await page.getByRole("button", { name: "Save", exact: true }).click();
await expect(
  page.getByText("Please upload the ADMX file!", { exact: true }),
).toBeVisible();
await page.locator("input[type=file]").setInputFiles({
  name: "firefox.admx",
  mimeType: "text/xml",
  buffer: Buffer.from(
    '<policyDefinitions><policyNamespaces><target namespace="Firefox.Policies"/></policyNamespaces></policyDefinitions>',
  ),
});
await expect(page.getByText("firefox.admx", { exact: true })).toBeVisible();
await page
  .getByRole("textbox", { name: "Policy feature code", exact: true })
  .fill("Firefox");
await page
  .getByRole("textbox", { name: "Base OMA-URI", exact: true })
  .fill("./Device/Firefox");
await page.getByRole("button", { name: "Save", exact: true }).click();
await expect(page.getByRole("dialog")).toHaveCount(0);
await expect(
  page.getByRole("cell", { name: "Firefox.Policies", exact: true }),
).toBeVisible();
const admx = requests.find(
  (r) => r.path.endsWith("/admx-ingestion-config") && r.method === "POST",
)?.body as Record<string, unknown>;
expect(admx.language).toBe("En_US");
expect(admx.admlContent).toBeNull();
expect(admx.admxContent).toHaveProperty("name", "firefox.admx");
await page.screenshot({
  path: "tests/evidence/phase-9-windows-admx.png",
  fullPage: true,
});
await page.goto(
  base + "/configurations/platform-configuration/windows/wns-config",
);
for (const name of [
  "Package Family Name (PFN)",
  "Package SID",
  "Client secret",
])
  await page.getByLabel(name, { exact: true }).fill("fixture");
await page
  .getByRole("checkbox", {
    name: "Use different WNS credentials for Windows Agent",
    exact: true,
  })
  .check();
await page.getByRole("button", { name: "Save", exact: true }).click();
await expect(
  page.getByText("Agent Package SID is a required field. It cannot be empty", {
    exact: true,
  }),
).toBeVisible();
for (const name of [
  "Agent Package Family Name (PFN)",
  "Agent Package SID",
  "Agent Client secret",
])
  await page.getByLabel(name, { exact: true }).fill("agent-fixture");
await page.getByRole("button", { name: "Save", exact: true }).click();
await expect.poll(() => Object.keys(wns).length).toBe(7);
await page
  .getByRole("checkbox", {
    name: "Use different WNS credentials for Windows Agent",
    exact: true,
  })
  .uncheck();
await page.getByRole("button", { name: "Save", exact: true }).click();
await expect.poll(() => Object.keys(wns).length).toBe(4);
expect(wns.agentConfigEnabled).toBe(false);
await page.screenshot({
  path: "tests/evidence/phase-9-windows-wns.png",
  fullPage: true,
});
await page.goto(
  base +
    "/configurations/platform-configuration/windows/device-lock-configuration",
);
await expect(
  page.getByRole("textbox", { name: "Application Path*", exact: true }),
).toBeVisible();
await page.getByRole("button", { name: "Save", exact: true }).click();
await expect(
  page.getByText("Application Type* is a required field. It cannot be empty", {
    exact: true,
  }),
).toBeVisible();
await page
  .getByRole("combobox", { name: "Application Type*", exact: true })
  .click();
await page
  .getByRole("option", { name: "Desktop application", exact: true })
  .click();
await page
  .getByRole("textbox", { name: "Application Path*", exact: true })
  .fill("app.exe");
await page
  .getByRole("textbox", { name: "Account Name*", exact: true })
  .fill("kiosk");
await page
  .getByRole("textbox", { name: "Lock Screen Message", exact: true })
  .fill("Locked");
await page.getByRole("button", { name: "Save", exact: true }).click();
await expect.poll(() => lock?.appType).toBe("desktop");
expect(
  requests.filter((r) => r.path.endsWith("/metadata") && r.method === "POST"),
).toHaveLength(1);
await page
  .getByRole("combobox", { name: "Application Type*", exact: true })
  .click();
await page
  .getByRole("option", {
    name: "Universal Windows Platform (UWP) application",
    exact: true,
  })
  .click();
await expect(
  page.getByRole("textbox", { name: "Application Path*", exact: true }),
).toHaveCount(0);
await page
  .getByRole("textbox", {
    name: "Application AUMID (Application User Model ID)*",
    exact: true,
  })
  .fill("App!Aumid");
await page
  .getByRole("checkbox", { name: "Enable Auto Logon*", exact: true })
  .check();
await expect(
  page.getByRole("textbox", { name: "Auto Logon Display Name*", exact: true }),
).toHaveValue("kiosk");
await page.getByRole("button", { name: "Save", exact: true }).click();
await expect.poll(() => lock?.appType).toBe("uwp");
expect(lock).not.toHaveProperty("appPath");
expect(lock).not.toHaveProperty("appArgs");
await page.screenshot({
  path: "tests/evidence/phase-9-windows-lock.png",
  fullPage: true,
});
expect(errors).toEqual([]);
await browser.close();
console.log("Windows configuration browser checks passed.");
