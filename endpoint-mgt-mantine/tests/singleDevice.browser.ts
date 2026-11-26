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
const page = await browser.newPage({
  viewport: { width: 1854, height: 1000 },
  timezoneId: "Asia/Colombo",
});
page.setDefaultTimeout(10000);
const errors: string[] = [];
page.on("pageerror", (error) => errors.push(error.message));
let scopes =
  "dm:devices:details dm:devices:view dm:devices:ops:view dm:devices:ops:status:update dm:devices:status:change dm:devices:compliance:view dm:devices:policy:view and:ops:app-list and:ops:authenticate-acc dm:remote:connect gm:groups:device:view";
const requests: { url: string; method: string; body: unknown }[] = [];
const frames: { code: string; payload?: unknown }[] = [];
const device = {
  name: "Pixel 8",
  type: "android",
  deviceIdentifier: "test-id",
  enrolmentInfo: {
    owner: "admin",
    ownership: "BYOD",
    status: "INACTIVE",
    dateOfEnrolment: 1709605800000,
    dateOfLastUpdate: Date.now() - 86400000,
    tags: ["Office"],
  },
  deviceInfo: {
    batteryLevel: 70,
    vendor: "Google",
    deviceModel: "Pixel 8",
    internalTotalMemory: 0,
    internalAvailableMemory: 0,
    externalTotalMemory: 0,
    externalAvailableMemory: 0,
    totalRAMMemory: 0,
    availableRAMMemory: 0,
    osVersion: "14",
    agentVersion: "4050003",
    accounts: [{ name: "user@example.test", type: "com.google" }],
    deviceDetailsMap: {},
  },
  applications: [
    { name: "Agent", packageName: "io.entgra.iot.agent", version: "4.5" },
    {
      name: "Browser",
      packageName: "test.browser",
      version: "1.0",
      isSystemApp: false,
    },
  ],
};
const operations = [
  {
    id: 1,
    code: "DEVICE_RING",
    status: "PENDING",
    createdTimeStamp: Date.now() - 1000,
  },
  {
    id: 2,
    code: "DEVICE_INFO",
    status: "COMPLETED",
    createdTimeStamp: Date.now() - 2000,
  },
];
await page.addInitScript(() =>
  localStorage.setItem("endpoint-mgt-tour", "queued"),
);
await page.route("**/api/device-mgt-config/**", (route) =>
  route.fulfill({ json: { isSsoEnable: false } }),
);
await page.route("**/tile.openstreetmap.org/**", (route) =>
  route.fulfill({ status: 204, body: "" }),
);
await page.route("**/entgra-ui-request-handler/**", async (route) => {
  const request = route.request();
  const url = new URL(request.url());
  let body: unknown;
  try {
    body = request.postDataJSON();
  } catch {
    body = request.postData();
  }
  requests.push({
    url: url.pathname + url.search,
    method: request.method(),
    body,
  });
  if (url.pathname.endsWith("/user"))
    return route.fulfill({ json: { data: "admin" } });
  if (url.pathname.endsWith("/login-user/scopes"))
    return route.fulfill({ json: { data: { userScopes: scopes } } });
  if (url.pathname.endsWith("/whitelabel"))
    return route.fulfill({ json: { data: {} } });
  if (url.pathname.endsWith("/default-credentials"))
    return route.fulfill({
      json: {
        data: {
          "default-access-token": "<one-time-token>",
          "remote-session-base-url":
            "wss://remote.example.test/remote/session/clients",
        },
      },
    });
  if (url.pathname.endsWith("/configuration"))
    return route.fulfill({
      json: {
        data: {
          configuration: [
            {
              name: "files.example.test",
              value: JSON.stringify({
                serverurl: "ftp://files.example.test",
                username: "<user>",
                password: "<password>",
              }),
            },
          ],
        },
      },
    });
  if (
    url.pathname.includes("/devices/device-type/") ||
    url.pathname.includes("/device-types/") ||
    url.pathname.endsWith("/device-operations")
  )
    return route.fulfill({
      json: {
        data: [
          { code: "DEVICE_RING", name: "Ring", description: "Ring the device" },
        ],
      },
    });
  if (url.pathname.endsWith("/info"))
    return route.fulfill({ json: { data: device.deviceInfo } });
  if (url.pathname.endsWith("/location"))
    return route.fulfill({
      json: {
        data: { latitude: 6.9271, longitude: 79.8612, updatedTime: Date.now() },
      },
    });
  if (url.pathname.endsWith("/location-history"))
    return route.fulfill({
      json: {
        data: {
          pathSnapshot: [
            [6.9271, 79.8612, Date.now() - 1000],
            [6.928, 79.862, Date.now()],
          ],
        },
      },
    });
  if (url.pathname.endsWith("/changestatus")) {
    device.enrolmentInfo.status = url.searchParams.get("newStatus")!;
    return route.fulfill({ json: { data: {} } });
  }
  if (url.pathname.endsWith("/operations") && request.method() === "GET")
    return route.fulfill({
      json: {
        data: {
          operations: operations.filter(
            (operation) =>
              !url.searchParams.has("operationStatus") ||
              operation.status === url.searchParams.get("operationStatus"),
          ),
          count: operations.length,
        },
      },
    });
  if (url.pathname.endsWith("/operation")) {
    operations[0].status = "ERROR";
    return route.fulfill({ json: { data: {} } });
  }
  if (url.pathname.endsWith("/compliance-data"))
    return route.fulfill({
      json: {
        data: {
          status: false,
          nonComplianceFeatures: [
            { featureCode: "PASSCODE_POLICY", compliance: false },
          ],
        },
      },
    });
  if (url.pathname.endsWith("/effective-policy"))
    return route.fulfill({
      json: {
        data: {
          id: 1,
          profileId: 22,
          name: "Corporate policy",
          compliance: "enforce",
          policyType: "GENERAL",
          roles: ["staff"],
          users: ["admin"],
          groups: [{ name: "Office" }],
        },
      },
    });
  if (url.pathname.endsWith("/groups/id/12"))
    return route.fulfill({ json: { data: { name: "Office" } } });
  if (url.pathname.includes("/devices/windows/"))
    return route.fulfill({
      json: {
        data: {
          ...device,
          type: "windows",
          deviceIdentifier: "windows-id",
          deviceInfo: { deviceDetailsMap: { IS_AGENT_INSTALLED: "false" } },
        },
      },
    });
  if (url.pathname.endsWith("/devices/android/test-id"))
    return route.fulfill({ json: { data: device } });
  return route.fulfill({ json: { data: {} } });
});
await page.routeWebSocket("wss://remote.example.test/**", (socket) => {
  socket.send(
    JSON.stringify({ code: "REMOTE_CONNECT", operationResponse: "ready" }),
  );
  socket.onMessage((message) => {
    const frame = JSON.parse(String(message)) as {
      code: string;
      payload?: unknown;
    };
    frames.push(frame);
    if (frame.code === "REMOTE_SHELL")
      socket.send(
        JSON.stringify({
          code: "REMOTE_SHELL",
          operationResponse: "shell output",
          status: "COMPLETED",
        }),
      );
    if (frame.code === "GET_FILE_SYSTEM")
      socket.send(
        JSON.stringify({
          code: "GET_FILE_SYSTEM",
          operationResponse: JSON.stringify([
            {
              name: "notes.txt",
              path: "/device/notes.txt",
              size: 10,
              lastModified: "2026-11-25",
            },
          ]),
        }),
      );
  });
});
try {
  await page.goto(base + "/devices/android/test-id");
  await expect(
    page.getByRole("heading", { name: "admin's Pixel 8", exact: true }),
  ).toBeVisible();
  await expect(page.getByText("Google", { exact: true })).toBeVisible();
  await expect(page.getByText("70%", { exact: true })).toBeVisible();
  await expect(
    page.getByText("0 GB used of 0 GB", { exact: true }),
  ).toHaveCount(3);
  await page.screenshot({
    path: "tests/evidence/phase-2-device-info.png",
    fullPage: true,
  });
  await page.getByRole("button", { name: "Tags", exact: true }).click();
  await expect(
    page.getByRole("dialog", { name: "Related tags of the device" }),
  ).toBeVisible();
  await expect(page.getByText("Office", { exact: true })).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "View All", exact: true }).click();
  await page.getByText("Raw", { exact: true }).click();
  await expect(
    page.getByRole("dialog").getByText(/batteryLevel/),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await page
    .getByRole("button", { name: "Change device status", exact: true })
    .click();
  await page
    .getByRole("menuitem", {
      name: "Change device status to Suspended",
      exact: true,
    })
    .click();
  await page
    .getByRole("dialog", {
      name: "Confirm the Device Status Change",
      exact: true,
    })
    .getByRole("button", { name: "OK", exact: true })
    .click();
  await expect(
    page.getByText("Device status updated to SUSPENDED", { exact: true }),
  ).toBeVisible();
  await page.getByRole("tab", { name: "Operations Log", exact: true }).click();
  await expect(
    page.getByRole("cell", { name: "DEVICE_RING", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Pending", exact: true }).click();
  await page.getByRole("menuitem", { name: "ERROR", exact: true }).click();
  await page
    .getByRole("dialog", { name: "Confirm", exact: true })
    .getByRole("button", { name: "Yes", exact: true })
    .click();
  await expect(
    page.getByText("Operation updated successfully", { exact: true }),
  ).toBeVisible();
  expect(
    requests.find((item) => item.url.endsWith("/operation"))?.body,
  ).toEqual({ operationId: 1, status: "ERROR", operationCode: "DEVICE_RING" });
  await page
    .getByRole("tab", { name: "Policy Compliance", exact: true })
    .click();
  await expect(
    page.getByText("Corporate policy", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("PASSCODE_POLICY", { exact: true }),
  ).toBeVisible();
  await page.getByRole("tab", { name: "Apps", exact: true }).click();
  await expect(page.getByText("Browser", { exact: true })).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Clear", exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Disable", exact: true }),
  ).toHaveCount(0);
  await page.getByRole("tab", { name: "Accounts", exact: true }).click();
  await expect(
    page.getByText("user@example.test", { exact: true }),
  ).toBeVisible();
  await page.getByRole("tab", { name: "Remote Session", exact: true }).click();
  await page
    .getByRole("button", { name: "Connect to Device", exact: true })
    .click();
  await expect(
    page.getByRole("tab", { name: "Screen Share", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Start Screen Share", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Start Remote Keyboard", exact: true })
    .click();
  await page.getByRole("tab", { name: "Remote Shell", exact: true }).click();
  await page
    .getByRole("textbox", { name: "Remote Shell", exact: true })
    .fill("ls -la");
  await page
    .getByRole("textbox", { name: "Remote Shell", exact: true })
    .press("Enter");
  await expect(page.getByText("shell output", { exact: true })).toBeVisible();
  await page.getByRole("tab", { name: "File System", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Device Operations", exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("cell", { name: "notes.txt", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Rename", exact: true }).click();
  await page
    .getByRole("dialog", { name: "Rename", exact: true })
    .getByRole("textbox", { name: "Name", exact: true })
    .fill("renamed.txt");
  await page
    .getByRole("dialog", { name: "Rename", exact: true })
    .getByRole("button", { name: "OK", exact: true })
    .click();
  expect(frames.find((frame) => frame.code === "RENAME_FILE")?.payload).toEqual(
    { filePath: "/device/notes.txt", rename: "renamed.txt" },
  );
  expect(frames.find((frame) => frame.code === "REMOTE_SCREEN")?.payload).toBe(
    JSON.stringify({ action: "start", height: 768, width: 1024 }),
  );
  expect(frames.some((frame) => frame.code === "REMOTE_INPUT")).toBe(true);
  await page
    .getByRole("button", { name: "Close Session", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Connect to Device", exact: true }),
  ).toBeVisible();
  await page.goto(base + "/geo/history/android/test-id");
  await expect(
    page.getByRole("heading", {
      name: "Location History - Pixel 8",
      exact: true,
    }),
  ).toBeVisible();
  await expect(page.getByLabel("Map", { exact: true })).toBeVisible();
  await page.getByRole("combobox", { name: "View mode", exact: true }).click();
  await page.getByRole("option", { name: "Animated", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Play", exact: true }),
  ).toBeEnabled();
  scopes = "dm:devices:details win:updates:read";
  await page.goto(base + "/devices/windows/windows-id/windows-updates");
  await expect(
    page.getByText(
      "Windows OS Updates functionalities requires the Entgra Background Service and Desktop App to be installed on the device. Please make sure both apps are installed or contact support.",
      { exact: true },
    ),
  ).toBeVisible();
  scopes = "dm:devices:details dm:hide:unauthorized:functions";
  await page.goto(base + "/devices/android/test-id/info");
  await expect(
    page.getByRole("tab", { name: "Operations Log", exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("tab", { name: "Remote Session", exact: true }),
  ).toHaveCount(0);
  expect(errors).toEqual([]);
  await fs.writeFile(
    "tests/evidence/phase-2-browser.json",
    JSON.stringify(
      {
        status: "passed",
        checks: [
          "default info route",
          "header and reported fields",
          "tags modal",
          "raw details",
          "status mutation",
          "single operation status DTO",
          "compliance card",
          "BYOD app gates",
          "accounts",
          "remote handshake and outbound controls",
          "file-system hides operations",
          "rename file outbound payload",
          "history map and playback controls",
          "Windows agent gate",
          "hide-scope tab pruning",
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
