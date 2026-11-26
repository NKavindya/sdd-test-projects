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
const page = await browser.newPage({ viewport: { width: 1854, height: 1000 } });
page.setDefaultTimeout(10000);
await page.addInitScript(() => {
  localStorage.setItem("endpoint-mgt-tour", "queued");
  const sources: unknown[] = [];
  class Source {
    onmessage: ((event: { data: string }) => void) | null = null;
    onerror: (() => void) | null = null;
    closed = false;
    constructor(
      public url: string,
      public options: unknown,
    ) {
      sources.push(this);
    }
    close() {
      this.closed = true;
    }
  }
  Object.assign(window, { EventSource: Source, __sseSources: sources });
});
const errors: string[] = [];
page.on("pageerror", (e) => errors.push(e.message));
const fullScopes =
  "cm:cert:view cm:cert:add cm:cert:delete dm:metadata:view dm:notifications:view dm:notif:mark-checked dm:notif:archive dm:notif:delete";
let scopes = fullScopes;
let deleteEnabled = false;
let certificatesEmpty = true;
let failList = false;
let expired = false;
let slowCreate = false;
let releaseCreate: (() => void) | undefined;
const certs = [
  {
    serialNumber: "ios-serial",
    subject:
      "CN=Profile Service (phone-1) " + "Long certificate subject ".repeat(5),
    issuer: "CN=Long issuer " + "Certificate Authority ".repeat(5),
    deviceIdentifier: "phone-1",
    username: "admin",
    certificateVersion: 3,
    notBefore: Date.UTC(2024, 0, 1),
    notAfter: Date.UTC(2030, 0, 1),
  },
  {
    serialNumber: "device-serial",
    subject: "CN=Device",
    issuer: "CN=Authority",
    deviceIdentifier: "phone-2",
    username: "admin",
    certificateVersion: 3,
  },
  {
    serialNumber: "generic-serial",
    subject: "CN=Generic",
    issuer: "CN=Authority",
    username: "admin",
    certificateVersion: 1,
  },
];
const seedNotifications = () =>
  Array.from({ length: 32 }, (_, i) => ({
    notificationId: i + 1,
    description: "Notification " + (i + 1),
    actionType: i % 2 === 0 ? "UNREAD" : "READ",
    createdTimestamp: new Date(
      Date.now() - (i < 2 ? 30000 : i < 15 ? 660000 : 86400000),
    ).toISOString(),
    type: "operation",
  }));
let items = seedNotifications();
const requests: { path: string; method: string; body: unknown }[] = [];
await page.route("**/api/device-mgt-config/**", (r) =>
  r.fulfill({ json: { isSsoEnable: false } }),
);
await page.route("**/entgra-ui-request-handler/**", async (route) => {
  const req = route.request();
  const url = new URL(req.url());
  const path = url.pathname;
  const method = req.method();
  let body: unknown;
  try {
    body = req.postDataJSON();
  } catch {
    body = req.postData();
  }
  requests.push({ path: path + url.search, method, body });
  const ok = (data: unknown, status = 200) =>
    route.fulfill({ status, json: { data } });
  if (path.endsWith("/user"))
    return expired ? route.fulfill({ status: 401 }) : ok("admin");
  if (path.endsWith("/login-user/scopes")) return ok({ userScopes: scopes });
  if (path.endsWith("/whitelabel")) return ok({});
  if (path.endsWith("/features")) return ok([]);
  if (path.endsWith("/metadata/CERTIFICATE_DELETE"))
    return ok({
      metaKey: "CERTIFICATE_DELETE",
      metaValue: JSON.stringify({ isCertificateDelete: deleteEnabled }),
    });
  if (path.endsWith("/admin/certificates")) {
    if (method === "GET")
      return failList
        ? route.fulfill({ status: 500, json: { message: "Failure" } })
        : ok({
            certificates: certificatesEmpty ? [] : certs,
            count: certificatesEmpty ? 0 : certs.length,
          });
    if (method === "POST") {
      if (slowCreate)
        await new Promise<void>((resolve) => {
          releaseCreate = resolve;
        });
      certificatesEmpty = false;
      return ok("Added successfully.", 201);
    }
    return ok("Deleted");
  }
  if (path.endsWith("/notifications/user-notifications") && method === "POST") {
    const data = body as { isRead?: boolean; offset: number; limit: number };
    const list =
      data.isRead === false
        ? items.filter((i) => i.actionType !== "READ")
        : items;
    return ok({
      notifications: list.slice(data.offset, data.offset + data.limit),
      totalCount: list.length,
    });
  }
  if (path.endsWith("/notifications/action")) {
    const data = body as { notificationIds: number[]; isRead: boolean };
    items = items.map((i) =>
      data.notificationIds.includes(i.notificationId)
        ? { ...i, actionType: data.isRead ? "READ" : "UNREAD" }
        : i,
    );
    return ok("Updated");
  }
  if (
    path.endsWith("/notifications/archive-all") ||
    path.endsWith("/notifications/user-notifications/all")
  ) {
    items = [];
    return ok("Success");
  }
  if (path.endsWith("/notifications/archive-selected"))
    return ok({
      archived: [],
      invalid: (body as { notificationIds: number[] }).notificationIds,
    });
  if (path.endsWith("/notifications/user-notifications") && method === "DELETE")
    return ok({
      deleted: [],
      invalid: (body as { notificationIds: number[] }).notificationIds,
    });
  return ok([]);
});
const base =
  process.env.ENDPOINT_MGT_TEST_URL ?? "http://127.0.0.1:5175/endpoint-mgt";
const dialog = () => page.getByRole("dialog");
const close = () =>
  dialog().getByRole("button", { name: "Close", exact: true }).first().click();
const last = (path: string, method: string) =>
  requests.filter((r) => r.path.includes(path) && r.method === method).at(-1)!;
const frame = async (data: unknown) => {
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          (
            window as unknown as {
              __sseSources: { closed: boolean; onmessage: unknown }[];
            }
          ).__sseSources.filter((s) => !s.closed && s.onmessage).length,
      ),
    )
    .toBe(1);
  await page.evaluate((value) => {
    const state = window as unknown as {
      __sseSources: {
        closed: boolean;
        onmessage: ((event: { data: string }) => void) | null;
      }[];
    };
    state.__sseSources
      .filter((s) => !s.closed)
      .forEach((s) =>
        s.onmessage?.({
          data: typeof value === "string" ? value : JSON.stringify(value),
        }),
      );
  }, data);
};
await fs.mkdir("tests/evidence", { recursive: true });
await page.goto(base + "/configurations/certificates");
await expect(
  page.getByText("There are no Certificate to show", { exact: true }),
).toBeVisible();
await expect(
  page.getByRole("button", { name: "Create Certificate", exact: true }),
).toBeVisible();
await frame({
  message: "Connected to notification service.",
  unreadCount: 125,
});
await expect(page.getByText("99+", { exact: true })).toBeVisible();
await expect(
  page.getByText("Connected to notification service.", { exact: true }),
).toBeVisible();
await expect(dialog()).toHaveCount(0);
await page.screenshot({
  path: "tests/evidence/phase-7-certificates-empty.png",
  fullPage: true,
});
await page
  .getByRole("button", { name: "Create Certificate", exact: true })
  .click();
await expect(
  dialog().getByText("Add new Certificate", { exact: true }),
).toBeVisible();
await expect(
  dialog().getByRole("button", { name: "Save", exact: true }),
).toBeDisabled();
await dialog()
  .getByRole("textbox", {
    name: "Please input the certificate serial number",
    exact: false,
  })
  .fill("new-serial");
await page.locator("input[type=file]").setInputFiles({
  name: "certificate.txt",
  mimeType: "text/plain",
  buffer: Buffer.from(
    "-----BEGIN CERTIFICATE-----\nQUJD\n-----END CERTIFICATE-----",
  ),
});
await expect(
  dialog().getByRole("button", { name: "Save", exact: true }),
).toBeEnabled();
slowCreate = true;
await dialog().getByRole("button", { name: "Save", exact: true }).click();
await expect(
  dialog().getByRole("textbox", {
    name: "Please input the certificate serial number",
    exact: false,
  }),
).toBeDisabled();
await expect(
  dialog().getByRole("button", { name: "Close", exact: true }),
).toBeDisabled();
expect(last("/admin/certificates", "POST").body).toEqual([
  { serial: "new-serial", pem: "QUJD" },
]);
releaseCreate?.();
await expect(dialog()).toHaveCount(0);
slowCreate = false;
expect(page.url()).toBe(base + "/configurations/certificates");
await expect(page.getByText("2024/01/01", { exact: true })).toBeVisible();
await expect(
  page.getByRole("button", { name: "Create Certificate", exact: true }),
).toHaveCount(0);
await expect(
  page.getByRole("button", { name: "Delete Certificate", exact: true }),
).toHaveCount(0);
await page.getByRole("button", { name: "More", exact: true }).first().click();
await expect(
  dialog().getByText("Certificate Details", { exact: true }),
).toBeVisible();
await expect(dialog().getByText("Version: 3", { exact: true })).toBeVisible();
await expect(
  dialog().getByText("Serial: ios-serial", { exact: true }),
).toBeVisible();
await close();
await page.getByRole("button", { name: "Expand", exact: true }).first().click();
await expect(page.getByText(certs[0].subject, { exact: true })).toBeVisible();
deleteEnabled = true;
await page.goto(base + "/configurations/certificates");
await expect(
  page.getByRole("button", { name: "Delete Certificate", exact: true }),
).toHaveCount(3);
await page
  .getByRole("button", { name: "Delete Certificate", exact: true })
  .nth(0)
  .click();
await expect(
  dialog().getByText(
    "This is an iOS device certificate. Deleting can lead to device unenrollment",
  ),
).toBeVisible();
await dialog().getByRole("button", { name: "Cancel", exact: true }).click();
await expect(dialog()).toHaveCount(0);
await page
  .getByRole("button", { name: "Delete Certificate", exact: true })
  .nth(1)
  .click();
await expect(
  dialog().getByText(
    "Deleting this certificate will result in the device (Identifier: phone-2) no longer syncing.",
  ),
).toBeVisible();
await dialog().getByRole("button", { name: "OK", exact: true }).click();
await expect(dialog()).toHaveCount(0);
expect(last("/admin/certificates?", "DELETE").path).toContain(
  "serialNumber=device-serial",
);
await page
  .getByRole("button", { name: "Delete Certificate", exact: true })
  .nth(2)
  .click();
await expect(
  dialog().getByRole("heading", { name: "Are you sure?", exact: true }),
).toBeVisible();
await close();
await page.screenshot({
  path: "tests/evidence/phase-7-certificates-list.png",
  fullPage: true,
});
await page
  .getByRole("button", { name: "Search Certificates", exact: true })
  .click();
await page.getByRole("button", { name: "Add a tag", exact: true }).click();
await page
  .getByRole("option", { name: "Device Identifier", exact: true })
  .click();
await page
  .getByRole("textbox", { name: "Device Identifier", exact: true })
  .fill("phone-2");
await page.getByRole("button", { name: "Search", exact: true }).click();
await expect
  .poll(() => last("/admin/certificates?", "GET").path)
  .toContain("deviceIdentifier=phone-2");
await page.getByRole("button", { name: "Remove filter", exact: true }).click();
await page
  .getByRole("button", { name: "Device notifications", exact: true })
  .click();
await expect(
  page.getByRole("heading", { name: "Notifications", exact: true }),
).toBeVisible();
expect(
  await page.evaluate(
    () =>
      (
        window as unknown as { __sseSources: { closed: boolean }[] }
      ).__sseSources.filter((source) => !source.closed).length,
  ),
).toBe(1);

await expect(page.getByText("Notification 1", { exact: true })).toHaveCSS(
  "font-weight",
  "600",
);
await expect(page.getByText("Notification 2", { exact: true })).toHaveCSS(
  "font-weight",
  "400",
);
expect(last("/notifications/user-notifications", "POST").body).toEqual({
  username: "admin",
  offset: 0,
  limit: 15,
});
await expect(
  page.getByRole("button", {
    name: "Mark selected notifications as READ",
    exact: true,
  }),
).toBeDisabled();
await page
  .getByRole("checkbox", { name: "Select notification 1", exact: true })
  .check();
await page.getByText("Unread Notifications", { exact: true }).click();
await expect(
  page.getByText("1 Notification(s) Selected", { exact: true }),
).toBeVisible();
await expect(
  page.getByRole("checkbox", { name: "Select notification 1", exact: true }),
).toBeChecked();
expect(last("/notifications/user-notifications", "POST").body).toEqual({
  username: "admin",
  offset: 0,
  limit: 15,
  isRead: false,
});
await page.getByText("All Notifications", { exact: true }).click();
await page
  .getByRole("button", {
    name: "Mark selected notifications as READ",
    exact: true,
  })
  .click();
await page.getByRole("button", { name: "Mark as read", exact: true }).click();
await expect(
  page.getByText("No Notifications Selected", { exact: true }),
).toBeVisible();
expect(last("/notifications/action", "PUT").body).toEqual({
  username: "admin",
  notificationIds: [1],
  isRead: true,
});
await expect(page.getByText("Notification 1", { exact: true })).toHaveCSS(
  "font-weight",
  "400",
);
await page
  .getByRole("button", { name: "Notification 2 actions", exact: true })
  .click();
await page
  .getByRole("menuitem", { name: "Mark as unread", exact: true })
  .click();
await expect
  .poll(() => last("/notifications/action", "PUT").body)
  .toEqual({ username: "admin", notificationIds: [2], isRead: false });
await expect(
  page.getByText("Marked the notification as 'READ'", { exact: true }).first(),
).toBeVisible();
await page.screenshot({
  path: "tests/evidence/phase-7-inbox.png",
  fullPage: true,
});
const lists = requests.filter(
  (r) =>
    r.path.endsWith("/notifications/user-notifications") && r.method === "POST",
).length;
await frame({ message: "A new device notification", unreadCount: 9 });
await expect(
  dialog().getByText(
    "There are new notifications. Please refresh the page to view them.",
  ),
).toBeVisible();
expect(
  requests.filter(
    (r) =>
      r.path.endsWith("/notifications/user-notifications") &&
      r.method === "POST",
  ),
).toHaveLength(lists);
await dialog().getByRole("button", { name: "Dismiss", exact: true }).click();
await frame({ unreadCount: 4 });
await expect(
  page.getByLabel("4 unread notifications", { exact: true }),
).toHaveText("4");
await frame("malformed");
await expect(
  page.getByText("Failed to connect with real-time notification service", {
    exact: true,
  }),
).toBeVisible();
await page.getByRole("button", { name: "2", exact: true }).click();
await expect(page.getByText("Notification 16", { exact: true })).toBeVisible();
await page
  .getByRole("checkbox", { name: "Select notification 16", exact: true })
  .check();
await page
  .getByRole("button", {
    name: "Mark selected notifications as UNREAD",
    exact: true,
  })
  .click();
await page.getByRole("button", { name: "Mark as unread", exact: true }).click();
await expect
  .poll(() => last("/notifications/user-notifications", "POST").body)
  .toEqual({ username: "admin", offset: 15, limit: 15 });
await page
  .getByRole("checkbox", { name: "Select notification 16", exact: true })
  .check();
await page
  .getByRole("button", {
    name: "Delete selected the notifications",
    exact: true,
  })
  .click();
await page.getByRole("button", { name: "Continue", exact: true }).click();
await expect(
  dialog().getByRole("button", { name: "Delete", exact: true }),
).toBeDisabled();
await dialog()
  .getByRole("textbox", { name: "Enter your username:", exact: true })
  .fill("admin");
await dialog().getByRole("button", { name: "Delete", exact: true }).click();
await expect(dialog()).toHaveCount(0);
expect(last("/notifications/user-notifications", "DELETE").body).toEqual({
  username: "admin",
  notificationIds: [16],
});
await expect(
  page.getByText("No Notifications Selected", { exact: true }),
).toBeVisible();
await expect(page.getByText("Notification 1", { exact: true })).toBeVisible();
await page.getByText("Unread Notifications", { exact: true }).click();
await page
  .getByRole("button", { name: "Archive all the notifications", exact: true })
  .click();
await page.getByRole("button", { name: "Continue", exact: true }).click();
await dialog()
  .getByRole("textbox", { name: "Enter your username:", exact: true })
  .fill("wrong");
await expect(
  dialog().getByRole("button", { name: "Archive", exact: true }),
).toBeDisabled();
await dialog()
  .getByRole("textbox", { name: "Enter your username:", exact: true })
  .fill("admin");
await dialog().getByRole("button", { name: "Archive", exact: true }).click();
await expect(
  page.getByText("There are no Notification to show", { exact: true }),
).toBeVisible();
expect(last("/notifications/archive-all", "POST").body).toEqual({
  username: "admin",
});
expect(last("/notifications/archive-all", "POST").path).not.toContain("?");
items = seedNotifications();
await page.goto(base + "/notifications");
await page.getByText("Unread Notifications", { exact: true }).click();
await page
  .getByRole("button", { name: "Delete all the notifications", exact: true })
  .click();
await page.getByRole("button", { name: "Continue", exact: true }).click();
await dialog()
  .getByRole("textbox", { name: "Enter your username:", exact: true })
  .fill("admin");
await dialog().getByRole("button", { name: "Delete", exact: true }).click();
await expect(
  page.getByText("There are no Notification to show", { exact: true }),
).toBeVisible();
expect(last("/notifications/user-notifications/all", "DELETE").body).toEqual({
  username: "admin",
});
expect(
  last("/notifications/user-notifications/all", "DELETE").path,
).not.toContain("?");
await frame({ unreadCount: 0 });
await expect(page.getByText("99+", { exact: true })).toHaveCount(0);
await page.screenshot({
  path: "tests/evidence/phase-7-inbox-empty.png",
  fullPage: true,
});
scopes = "cm:cert:view cm:cert:delete";
const metaRequests = requests.filter((r) =>
  r.path.endsWith("/metadata/CERTIFICATE_DELETE"),
).length;
await page.goto(base + "/configurations/certificates?add-new-certificate=true");
await expect(page.getByText("ios-serial", { exact: true })).toBeVisible();
await expect(dialog()).toHaveCount(0);
await expect(
  page.getByRole("button", { name: "Delete Certificate", exact: true }),
).toHaveCount(0);
await expect(
  page.getByRole("button", { name: "More", exact: true }),
).toHaveCount(3);
expect(
  requests.filter((r) => r.path.endsWith("/metadata/CERTIFICATE_DELETE")),
).toHaveLength(metaRequests);
await expect(
  page.getByRole("button", { name: "Device notifications", exact: true }),
).toHaveCount(0);
scopes = "cm:cert:view";
await page.goto(base + "/configurations/certificates");
await expect(
  page.getByRole("columnheader", { name: "Actions", exact: true }),
).toHaveCount(0);
scopes = "";
await page.goto(base + "/notifications");
await expect(
  page.getByText(
    "We are sorry, You do not have access to this page or resources for some reason.",
    { exact: true },
  ),
).toBeVisible();
scopes = fullScopes;
failList = true;
await page.goto(base + "/configurations/certificates");
await expect(
  page.getByText("Error occurred while trying to load certificates.", {
    exact: true,
  }),
).toBeVisible();
await expect(
  page.getByText("There are no Certificate to show", { exact: true }),
).toHaveCount(0);
failList = false;
await page.goto(base + "/notifications");
await frame({ message: "Connected to notification service.", unreadCount: 0 });
await expect(dialog()).toHaveCount(0);
await frame({ message: "Refresh to see the new notification", unreadCount: 1 });
await expect(dialog()).toBeVisible();
await dialog().getByRole("button", { name: "Refresh", exact: true }).click();
await expect(dialog()).toHaveCount(0);
await expect(
  page.getByRole("heading", { name: "Notifications", exact: true }),
).toBeVisible();
expired = true;
await page.evaluate(() => {
  const state = window as unknown as {
    __sseSources: { closed: boolean; onerror: (() => void) | null }[];
  };
  state.__sseSources.filter((s) => !s.closed).forEach((s) => s.onerror?.());
});
await expect(page).toHaveURL(/\/endpoint-mgt\/login/);
await expect(page.getByText("Unauthorized", { exact: true })).toHaveCount(0);
expect(errors).toEqual([]);
await fs.writeFile(
  "tests/evidence/phase-7-browser.json",
  JSON.stringify(
    {
      status: "passed",
      requests: requests.length,
      errors,
      flows: [
        "certificate unknown/empty/populated and query add",
        "any-file PEM upload stripped payload and busy controls",
        "metadata/scope actions matrix, details and three confirmation messages",
        "certificate filter and load-error blank content",
        "inbox string read-state, fixed pagination and selection retention",
        "mark selected and row read/unread with identical success copy",
        "partial invalid-ID 200 treated as success",
        "typed selected deletion and unfiltered archive/delete all from Unread",
        "live badge, connect toast, publish prompt without automatic refresh",
        "malformed SSE, explicit refresh, zero badge and session-expiry redirect",
        "permission gates and missing metadata access",
      ],
    },
    null,
    2,
  ),
);
await browser.close();
console.log("Phase 7 browser checks passed.");
