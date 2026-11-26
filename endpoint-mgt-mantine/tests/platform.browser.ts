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
const page = await browser.newPage({ viewport: { width: 1854, height: 1050 } });
page.setDefaultTimeout(10000);
await page.addInitScript(() =>
  localStorage.setItem("endpoint-mgt-tour", "queued"),
);
const errors: string[] = [];
page.on("pageerror", (e) => errors.push(e.message));
const metadata: Record<string, string> = {};
let theme = {
  appTitle: "Tenant Console",
  footerText: "<p><b>Tenant footer</b></p>",
  faviconImage: {
    imageLocationType: "URL",
    imageLocation: "https://images.example.test/favicon.png",
  },
  logoImage: {
    imageLocationType: "URL",
    imageLocation: "https://images.example.test/logo.png",
  },
  logoIconImage: {
    imageLocationType: "URL",
    imageLocation: "https://images.example.test/icon.png",
  },
};
let statusOn = true;
let statusList = ["ACTIVE"];
let missingStatus = false;
let failStatus = false;
let scopes = "dm:conf:view dm:conf:manage";
let entries: { name: string; value: unknown }[] = [
  { name: "notifierFrequency", value: 120000 },
  { name: "isEventPublishingEnabled", value: "true" },
  { name: "sibling", value: { keep: true } },
];
const requests: { path: string; method: string; body: unknown }[] = [];
await page.route("**/api/device-mgt-config/**", (r) =>
  r.fulfill({
    json: {
      isSsoEnable: false,
      deviceInfoConfigurations: {
        deviceInfoItems: [
          { definedValue: "name", displayValue: "Name", type: "default" },
          {
            definedValue: "serial",
            displayValue: "Serial Number",
            type: "deviceDetailsMap",
          },
        ],
      },
    },
  }),
);
await page.route("**/entgra-ui-request-handler/**", (r) => {
  const q = r.request();
  const p = new URL(q.url()).pathname;
  let body;
  try {
    body = q.postDataJSON();
  } catch {
    body = q.postData();
  }
  requests.push({ path: p, method: q.method(), body });
  const ok = (data: unknown) => r.fulfill({ json: { data } });
  if (p.endsWith("/user")) return ok("admin");
  if (p.endsWith("/login-user/scopes")) return ok({ userScopes: scopes });
  if (p.endsWith("/whitelabel/reset")) {
    theme = {
      ...theme,
      appTitle: "Entgra",
      footerText: "Unified Endpoint Manager",
    };
    return ok({});
  }
  if (p.endsWith("/whitelabel")) {
    if (q.method() === "PUT") {
      const data = body as {
        appTitle: string;
        footerText: string;
        favicon: { imageType: string; image: string };
        logo: { imageType: string; image: string };
        logoIcon: { imageType: string; image: string };
      };
      theme = {
        appTitle: data.appTitle,
        footerText: data.footerText,
        faviconImage: {
          imageLocationType: data.favicon.imageType,
          imageLocation: data.favicon.image,
        },
        logoImage: {
          imageLocationType: data.logo.imageType,
          imageLocation: data.logo.image,
        },
        logoIconImage: {
          imageLocationType: data.logoIcon.imageType,
          imageLocation: data.logoIcon.image,
        },
      };
    }
    return ok(theme);
  }
  if (p.endsWith("/features")) return ok([]);
  if (p.includes("/metadata/search/")) {
    const key = p.split("/").at(-1)!;
    const query = new URL(q.url()).searchParams.get("value") ?? "";
    const tasks = JSON.parse(metadata[key] ?? "[]").filter(
      (task: { name: string }) => task.name.includes(query),
    );
    return ok({ metadataList: [{ metaValue: JSON.stringify(tasks) }] });
  }
  if (p.endsWith("/metadata/") || p.endsWith("/metadata")) {
    const data = body as { metaKey: string; metaValue: string };
    metadata[data.metaKey] = data.metaValue;
    return ok({});
  }
  if (p.includes("/metadata/")) {
    const key = decodeURIComponent(p.split("/").at(-1)!);
    return metadata[key] === undefined
      ? r.fulfill({ status: 404 })
      : ok({ metaKey: key, metaValue: metadata[key] });
  }
  if (p.includes("/device-status-filters/")) {
    if (p.endsWith("/default")) {
      missingStatus = false;
      return ok({});
    }
    if (q.method() === "GET" && missingStatus)
      return r.fulfill({ status: 404 });
    if (p.endsWith("/device-status-check")) {
      if (q.method() === "PUT")
        statusOn = new URL(q.url()).searchParams.get("isEnabled") === "true";
      return ok(statusOn);
    }
    if (q.method() === "PUT") {
      if (failStatus) return r.fulfill({ status: 500 });
      statusList = new URL(q.url()).searchParams.getAll("deviceStatus");
    }
    return ok(statusList);
  }
  if (p.endsWith("/configuration")) {
    if (q.method() === "PUT")
      entries = (body as { configuration: typeof entries }).configuration;
    return ok({ configuration: entries });
  }
  return ok([]);
});
const base =
  (process.env.ENDPOINT_MGT_TEST_URL ?? "http://127.0.0.1:5175/endpoint-mgt") +
  "/configurations/platform-configuration";
await page.goto(base);
await expect(page).toHaveURL(/general-config\/general$/);
const frequency = page.getByRole("textbox", {
  name: "Monitoring Frequency",
  exact: false,
});
await expect(frequency).toHaveValue("120");
await expect(
  page.getByRole("combobox", { name: "Publish for analytics" }),
).toHaveValue("True");
await frequency.fill("59");
await page.getByRole("button", { name: "Save", exact: true }).click();
await expect(
  page.getByText("Minimum frequency is 60 seconds", { exact: true }),
).toBeVisible();
expect(requests.filter((r) => r.method === "PUT")).toHaveLength(0);
await frequency.fill("90");
await page.getByRole("button", { name: "Save", exact: true }).click();
await expect(
  page.getByText(
    "Successfully updated configuration for General Platform Configurations.",
    { exact: true },
  ),
).toBeVisible();
expect(entries).toContainEqual({ name: "notifierFrequency", value: 90000 });
expect(entries).toContainEqual({ name: "sibling", value: { keep: true } });
await fs.mkdir("tests/evidence", { recursive: true });
await page.screenshot({
  path: "tests/evidence/phase-9-general.png",
  fullPage: true,
});
scopes = "dm:conf:view";
await page.goto(base + "/general-config/general");
await expect(
  page.getByText("General Platform manage permissions are not given", {
    exact: true,
  }),
).toBeVisible();
await expect(frequency).toBeDisabled();
await expect(
  page.getByRole("button", { name: "Save", exact: true }),
).toBeDisabled();
scopes = "dm:conf:view dm:conf:manage";
entries = [];
await page.goto(base + "/general-config/general");
await expect(frequency).toHaveValue("");
await expect(
  page.getByRole("combobox", { name: "Publish for analytics" }),
).toHaveValue("False");
const configGets = requests.filter((r) =>
  r.path.endsWith("/configuration"),
).length;
await page.goto(base + "/general-config/device-statuses");
await expect(
  page.getByRole("heading", { name: "Allowed Device Status", exact: true }),
).toBeVisible();
await expect(
  page.getByRole("switch", { name: "Disable device status filter" }),
).toBeChecked();
expect(requests.filter((r) => r.path.endsWith("/configuration"))).toHaveLength(
  configGets,
);
await expect(
  page.getByRole("button", { name: "Save", exact: true }),
).toHaveCount(0);
const statuses = page.locator('input[aria-label="Allowed statuses"]');
await statuses.press("ArrowDown");
await page.getByRole("option", { name: "INACTIVE", exact: true }).click();
await page.keyboard.press("Escape");
await expect.poll(() => statusList).toEqual(["ACTIVE", "INACTIVE"]);
await page.getByRole("radio", { name: "Windows", exact: true }).check();
await expect
  .poll(
    () =>
      requests.filter(
        (r) =>
          r.path.endsWith("/device-status-filters/windows") &&
          r.method === "GET",
      ).length,
  )
  .toBeGreaterThan(0);
await page
  .getByRole("switch", { name: "Disable device status filter" })
  .press("Space");
await expect(
  page.getByRole("switch", { name: "Enable device status filter" }),
).not.toBeChecked();
await expect(statuses).toHaveCount(0);
missingStatus = true;
await page.goto(base + "/general-config/device-statuses");
await expect(page.getByRole("dialog")).toBeVisible();
await page
  .getByRole("dialog")
  .getByRole("button", { name: "OK", exact: true })
  .click();
await expect(page.getByRole("dialog")).toHaveCount(0);
await expect
  .poll(
    () =>
      requests.filter(
        (r) =>
          r.path.endsWith("/device-status-filters/default") &&
          r.method === "PUT",
      ).length,
  )
  .toBe(1);
statusOn = true;
await page.goto(base + "/general-config/device-statuses");
await expect(statuses).toBeVisible();
failStatus = true;
await statuses.press("ArrowDown");
await page.getByRole("option", { name: "BLOCKED", exact: true }).click();
await page.keyboard.press("Escape");
await expect(
  page.getByText(
    "Error occurred while trying to update device status filters.",
    { exact: true },
  ),
).toBeVisible();
await expect(
  page.locator(".mantine-Pill-label").filter({ hasText: /^BLOCKED$/ }),
).toBeVisible();
await page.screenshot({
  path: "tests/evidence/phase-9-device-statuses.png",
  fullPage: true,
});
scopes = "dm:conf:view dm:whitelable:view";
await page.goto(base + "/general-config/theme");
await expect(
  page.getByText("You don't have permission to confgiure theme", {
    exact: true,
  }),
).toBeVisible();
scopes = "dm:conf:view dm:whitelable:view dm:whitelable:update";
await page.goto(base + "/general-config/theme");
const appTitle = page.getByRole("textbox", { name: "App Title", exact: false });
await expect(appTitle).toHaveValue("Tenant Console");
await expect(appTitle).toBeEnabled();
await expect(
  page.getByRole("textbox", { name: "Favicon URL", exact: true }),
).toHaveValue("https://images.example.test/favicon.png");
await expect(
  page.getByRole("textbox", { name: "Footer Text", exact: true }),
).toHaveText("Tenant footer");
await page
  .getByRole("textbox", { name: "Favicon URL", exact: true })
  .fill("ftp://images.test/favicon.png");
await page.getByRole("button", { name: "Save", exact: true }).click();
await expect(
  page.getByText("Provided url protocol is invalid", { exact: true }),
).toBeVisible();
await page
  .getByRole("textbox", { name: "Favicon URL", exact: true })
  .fill("broken");
await page.getByRole("button", { name: "Save", exact: true }).click();
await expect(
  page.getByText("Provided url is invalid", { exact: true }),
).toBeVisible();
await page
  .getByRole("textbox", { name: "Favicon URL", exact: true })
  .fill("https://images.example.test/new.png");
await appTitle.fill("Managed Console");
await page
  .getByRole("textbox", { name: "Footer Text", exact: true })
  .fill("New footer");
await page.getByRole("button", { name: "Save", exact: true }).click();
await expect(
  page.getByText("Theme successfully updated", { exact: true }),
).toBeVisible();
await expect(page).toHaveTitle("Managed Console");
expect(
  requests
    .filter((r) => r.path.endsWith("/whitelabel") && r.method === "PUT")
    .at(-1)?.body,
).toEqual({
  appTitle: "Managed Console",
  footerText: "<p><b>New footer</b></p>",
  favicon: { imageType: "URL", image: "https://images.example.test/new.png" },
  logo: { imageType: "URL", image: "https://images.example.test/logo.png" },
  logoIcon: { imageType: "URL", image: "https://images.example.test/icon.png" },
});
await page
  .getByRole("button", { name: "Reset to defaults", exact: true })
  .click();
await expect(
  page.getByText("Are you sure, you want to reset the theme?", { exact: true }),
).toBeVisible();
await page.getByRole("button", { name: "No", exact: true }).click();
await page
  .getByRole("button", { name: "Reset to defaults", exact: true })
  .click();
await page.getByRole("button", { name: "Yes", exact: true }).click();
await expect(
  page.getByText("Theme successfully resetted to default", { exact: true }),
).toBeVisible();
await expect(appTitle).toHaveValue("Entgra");
await page.screenshot({
  path: "tests/evidence/phase-9-theme.png",
  fullPage: true,
});

scopes = "dm:conf:view dm:conf:manage";
await page.goto(base + "/general-config/enrollment");
await expect(
  page.getByRole("heading", { name: "Enrollment Configurations", exact: true }),
).toBeVisible();
await page.locator("input[type=file]").setInputFiles({
  name: "enrollment.csv",
  mimeType: "text/csv",
  buffer: Buffer.from("alice:HQ(a|b),c\n:d"),
});
await expect(page.getByText("enrollment.csv", { exact: true })).toBeVisible();
await page.getByRole("button", { name: "Save", exact: true }).click();
await expect
  .poll(() => entries.find((e) => e.name === "enrollmentConfigFileName")?.value)
  .toBe("enrollment.csv");
expect(
  JSON.parse(
    String(entries.find((e) => e.name === "enrollmentConfiguration")?.value),
  ),
).toEqual({
  serialNumbers: ["d"],
  userConfigurations: [{ username: "alice", serialNumbers: ["a", "b", "c"] }],
  groupConfigurations: [{ groupName: "HQ", serialNumbers: ["a", "b"] }],
});
await page
  .getByRole("button", { name: "Download Enrollment Config File", exact: true })
  .click();
const download = page.waitForEvent("download");
await page.getByRole("menuitem", { name: "json", exact: true }).click();
expect((await download).suggestedFilename()).toBe("enrollment.json");
await page.screenshot({
  path: "tests/evidence/phase-9-enrollment.png",
  fullPage: true,
});
await page.getByRole("button", { name: "Remove", exact: true }).click();
await page.getByRole("button", { name: "Save", exact: true }).click();
await expect
  .poll(() => entries.filter((e) => e.name.startsWith("enrollment")).length)
  .toBe(0);

scopes = "dm:conf:view dm:metadata:view dm:metadata:search dm:metadata:update";
await page.goto(base + "/general-config/device-tasks");
await expect(
  page.getByRole("button", { name: "Create Task", exact: false }),
).toBeVisible();
await page.getByRole("button", { name: "Create Task", exact: false }).click();
let taskDialog = page.getByRole("dialog");
await taskDialog.getByRole("button", { name: "Add", exact: true }).click();
await expect(
  taskDialog.getByText("Please enter task name", { exact: true }),
).toBeVisible();
await taskDialog
  .getByRole("textbox", { name: "Name", exact: false })
  .fill("Reboot");
await taskDialog
  .getByRole("textbox", { name: "Description", exact: false })
  .fill("Restart a managed device");
await taskDialog
  .getByRole("textbox", { name: "Task Script", exact: false })
  .fill("{bad");
await taskDialog.getByRole("button", { name: "Add", exact: true }).click();
await expect(
  taskDialog.getByText("Task script must be valid JSON", { exact: true }),
).toBeVisible();
await taskDialog
  .getByRole("textbox", { name: "Task Script", exact: false })
  .fill('{"steps":[]}');
await taskDialog.getByRole("button", { name: "Add", exact: true }).click();
await expect(taskDialog).toHaveCount(0);
await expect(
  page.getByRole("cell", { name: "Reboot", exact: true }),
).toBeVisible();
const task = JSON.parse(metadata.ANDROID_EXEC_SCRIPT)[0];
expect(metadata[task.scriptRef]).toBe('{"steps":[]}');
await page
  .getByRole("button", { name: "View Task Script", exact: true })
  .click();
await expect(
  page.getByRole("dialog").getByText("Name: Reboot", { exact: true }),
).toBeVisible();
await page
  .getByRole("dialog")
  .getByRole("button", { name: "Close", exact: true })
  .click();
await expect(page.getByRole("dialog")).toHaveCount(0);
await page
  .getByRole("button", { name: "Edit Task Details", exact: true })
  .click();
taskDialog = page.getByRole("dialog");
await expect(
  taskDialog.getByRole("textbox", { name: "Task Script", exact: false }),
).toHaveValue('{"steps":[]}');
await taskDialog
  .getByRole("textbox", { name: "Name", exact: false })
  .fill("Reboot updated");
await taskDialog.getByRole("button", { name: "Save", exact: true }).click();
await expect(taskDialog).toHaveCount(0);
expect(JSON.parse(metadata.ANDROID_EXEC_SCRIPT)[0].scriptRef).toBe(
  task.scriptRef,
);
await page.screenshot({
  path: "tests/evidence/phase-9-device-tasks.png",
  fullPage: true,
});
await page.getByRole("button", { name: "Delete", exact: true }).click();
await page.getByRole("button", { name: "Yes", exact: true }).click();
await expect.poll(() => metadata.ANDROID_EXEC_SCRIPT).toBe("[]");
expect(metadata[task.scriptRef]).toBe('{"steps":[]}');

scopes = "dm:conf:view dm:conf:manage";
entries = [
  { name: "sibling", value: "plain" },
  {
    name: "stored",
    value: JSON.stringify({
      serverurl: "ftp://old",
      username: "u",
      password: "p",
    }),
  },
];
await page.goto(base + "/general-config/add-server");
await expect(
  page.getByRole("heading", { name: "Add New FTP Server", exact: true }),
).toBeVisible();
await expect(
  page.getByRole("textbox", { name: "Server Url", exact: true }),
).toHaveValue("ftp://old");
await page
  .getByRole("textbox", { name: "Server Url", exact: true })
  .fill("ftp://edited");
await expect(
  page.getByRole("button", { name: "Update", exact: true }),
).toBeVisible();
await page.getByRole("button", { name: "Add field", exact: false }).click();
await page.getByRole("button", { name: "Update", exact: true }).click();
await expect(
  page.getByText("Missing server url", { exact: true }),
).toBeVisible();
await page
  .getByRole("textbox", { name: "Server Url", exact: true })
  .nth(1)
  .fill("ftp://new");
await page
  .getByRole("checkbox", { name: "Authorization Required", exact: true })
  .click();
await page.getByRole("button", { name: "Update", exact: true }).click();
await expect(page.getByText("Missing username", { exact: true })).toBeVisible();
await page
  .getByRole("textbox", { name: "Username", exact: true })
  .nth(1)
  .fill("user");
await page.getByLabel("Password", { exact: true }).nth(1).fill("pass");
await page.getByRole("button", { name: "Update", exact: true }).click();
await expect(
  page.getByText(
    "Successfully updated configuration for General platform configurations.",
    { exact: true },
  ),
).toBeVisible();
expect(entries).toContainEqual({
  name: "0",
  value: JSON.stringify({
    serverurl: "ftp://edited",
    username: "u",
    password: "p",
  }),
});
expect(entries).toContainEqual({
  name: "1",
  value: JSON.stringify({
    serverurl: "ftp://new",
    username: "user",
    password: "pass",
  }),
});
expect(entries).toContainEqual({ name: "sibling", value: "plain" });
await page.screenshot({
  path: "tests/evidence/phase-9-ftp.png",
  fullPage: true,
});

scopes = "dm:conf:view dm:conf:manage";
entries = [
  { name: "sibling", value: "keep" },
  {
    name: "locationPublishing",
    value: JSON.stringify({
      isTrackerEnabled: true,
      isLocationPublishingEnabled: "true",
      traccarServer: "https://tracker.test",
      traccarLocationPublishUri: "https://publish.test",
      traccarUsername: "admin",
      traccarPassword: "placeholder",
    }),
  },
];
await page.goto(base + "/general-config/location-update");
await expect(
  page.getByRole("checkbox", { name: "Enable Location Tracker", exact: true }),
).toBeChecked();
await expect(
  page.getByRole("textbox", { name: "Traccar Server URL", exact: false }),
).toHaveValue("https://tracker.test");
await expect(page.getByLabel("Traccar password", { exact: false })).toHaveValue(
  "placeholder",
);
await expect(
  page.getByRole("button", { name: "Resync devices", exact: true }),
).toBeDisabled();
await page
  .getByRole("textbox", { name: "Traccar Server URL", exact: false })
  .fill("https://updated.test");
await page.getByRole("button", { name: "Save", exact: true }).click();
await expect
  .poll(
    () =>
      JSON.parse(
        String(entries.find((e) => e.name === "locationPublishing")?.value),
      ).traccarServer,
  )
  .toBe("https://updated.test");
expect(entries).toContainEqual({ name: "sibling", value: "keep" });
await page.screenshot({
  path: "tests/evidence/phase-9-location-update.png",
  fullPage: true,
});
await page
  .getByRole("checkbox", { name: "Enable Location Tracker", exact: true })
  .uncheck();
await expect(
  page.getByRole("textbox", { name: "Traccar Server URL", exact: false }),
).toHaveCount(0);

scopes = "dm:conf:view dm:metadata:view dm:metadata:update";
metadata.SHOW_ALL_ROLES = JSON.stringify({ isUserAbleToViewAllRoles: true });
await page.goto(base + "/general-config/view-roles");
const allRoles = page.getByRole("checkbox", {
  name: "Is publisher able to view all roles?",
  exact: true,
});
await expect(allRoles).toBeChecked();
await allRoles.uncheck();
await page.getByRole("button", { name: "Save", exact: true }).click();
await expect
  .poll(() => metadata.SHOW_ALL_ROLES)
  .toBe('{"isUserAbleToViewAllRoles":false}');
await page.screenshot({
  path: "tests/evidence/phase-9-view-roles.png",
  fullPage: true,
});

scopes = "dm:conf:view dm:conf:manage dm:admin:metadata:view";
entries = [{ name: "sibling", value: "keep" }];
await page.goto(base + "/general-config/device-table-info");
await expect(
  page.getByRole("columnheader", {
    name: "Selected Device Info Field",
    exact: true,
  }),
).toBeVisible();
await expect(
  page.getByRole("switch", { name: "Name", exact: true }),
).toBeChecked();
await page
  .getByRole("switch", { name: "Serial Number", exact: true })
  .press("Space");
await page.getByRole("button", { name: "Save", exact: true }).click();
await expect
  .poll(
    () =>
      JSON.parse(
        String(entries.find((e) => e.name === "deviceInfoItems")?.value),
      ).length,
  )
  .toBe(2);
expect(entries).toContainEqual({ name: "sibling", value: "keep" });
await page.screenshot({
  path: "tests/evidence/phase-9-device-list.png",
  fullPage: true,
});
await page
  .getByRole("button", { name: "Reset to defaults", exact: true })
  .click();
await page.getByRole("button", { name: "Yes", exact: true }).click();
await expect
  .poll(() => entries.some((e) => e.name === "deviceInfoItems"))
  .toBe(false);
await expect(
  page.getByRole("switch", { name: "Serial Number", exact: true }),
).toBeChecked();

scopes = "dm:conf:view dm:metadata:view dm:metadata:update";
metadata.CERTIFICATE_DELETE = '{"isCertificateDelete":true}';
await page.goto(base + "/general-config/delete-certificates");
const deleteOption = page.getByRole("checkbox", {
  name: "Is user able to view certificates delete option ?",
  exact: true,
});
await expect(deleteOption).toBeChecked();
await deleteOption.uncheck();
await page.getByRole("button", { name: "Save", exact: true }).click();
await expect
  .poll(() => metadata.CERTIFICATE_DELETE)
  .toBe('{"isCertificateDelete":false}');
await page.screenshot({
  path: "tests/evidence/phase-9-delete-certificates.png",
  fullPage: true,
});

scopes = "dm:conf:view dm:metadata:view dm:metadata:update";
metadata["carbon.super_Service_Providers"] = JSON.stringify([
  { name: "A", description: "Shared" },
  { name: "B", description: "Shared" },
]);
await page.goto(base + "/general-config/service-providers");
await expect(page.getByRole("cell", { name: "A", exact: true })).toBeVisible();
await page
  .getByRole("button", { name: "Add a Service Provider", exact: true })
  .click();
const providerDialog = page.getByRole("dialog");
await providerDialog.getByRole("button", { name: "Add", exact: true }).click();
await expect(
  providerDialog.getByText("Required field!", { exact: true }),
).toHaveCount(2);
await providerDialog
  .getByRole("textbox", { name: "Name", exact: false })
  .fill("C");
await providerDialog
  .getByRole("textbox", { name: "Description", exact: false })
  .fill("Other");
await providerDialog.getByRole("button", { name: "Add", exact: true }).click();
await expect(providerDialog).toHaveCount(0);
await expect
  .poll(() => JSON.parse(metadata["carbon.super_Service_Providers"]).length)
  .toBe(3);
await page
  .getByRole("row")
  .filter({ has: page.getByRole("cell", { name: "A", exact: true }) })
  .getByRole("button", { name: "Remove Service Provider", exact: true })
  .click();
await page.getByRole("button", { name: "OK", exact: true }).click();
await expect
  .poll(() =>
    JSON.parse(metadata["carbon.super_Service_Providers"]).map(
      (v: { name: string }) => v.name,
    ),
  )
  .toEqual(["B", "C"]);
await page.screenshot({
  path: "tests/evidence/phase-9-service-providers.png",
  fullPage: true,
});
scopes = "dm:conf:view dm:metadata:view";
await page.goto(base + "/general-config/service-providers");
await expect(
  page.getByText("You don't have permission to perform the operation", {
    exact: true,
  }),
).toBeVisible();
await expect(
  page.getByRole("button", { name: "Add a Service Provider", exact: true }),
).toBeDisabled();
expect(errors).toEqual([]);
await fs.writeFile(
  "tests/evidence/phase-9-general-browser.json",
  JSON.stringify(
    { status: "passed", requests: requests.length, errors },
    null,
    2,
  ),
);
await browser.close();
console.log("Platform General, Device Statuses and Theme leaf checks passed.");
