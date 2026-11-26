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
import type { Device } from "../src/services/api/devices";
const username = process.env.UEM_TEST_USERNAME;
const password = process.env.UEM_TEST_PASSWORD;
if (!username || !password) throw new Error("Set live test credentials.");
const base =
  process.env.ENDPOINT_MGT_TEST_URL ?? "http://localhost:5180/endpoint-mgt";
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
await page.addInitScript(() =>
  localStorage.setItem("endpoint-mgt-tour", "queued"),
);
const invoke = new URL(
  "/entgra-ui-request-handler/invoke/device-mgt/v1.0",
  base,
).href;
const errors: string[] = [];
page.on("pageerror", (error) => errors.push(error.message));
let groupId: number | undefined;
let first: Device | undefined;
const originalGroups: number[] = [];
let assigned = false;
let status = "failed";
const evidence: Record<string, unknown> = {};
const groupName = "codex-bulk-smoke-" + Date.now();
async function hierarchy() {
  const response = await context.request.get(
    invoke + "/admin/groups/hierarchy?depth=99&offset=0&limit=99",
  );
  expect(response.status()).toBe(200);
  const body = await response.json();
  const flat: { id: number; name: string }[] = [];
  type GroupNode = { id: number; name: string; children?: GroupNode[] };
  const walk = (rows: GroupNode[]) => {
    for (const row of rows) {
      flat.push(row);
      walk(row.children ?? []);
    }
  };
  walk(body.data.deviceGroups);
  return flat;
}
async function dismissToasts() {
  for (const alert of await page.getByRole("alert").all()) {
    const close = alert.getByRole("button");
    if ((await close.count()) === 1) await close.click();
  }
}
try {
  await page.goto(base + "/login");
  await page.getByPlaceholder("Username", { exact: true }).fill(username);
  await page.getByPlaceholder("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: /^(Log in|Continue)$/ }).click();
  await expect(
    page.getByRole("button", { name: "Create", exact: true }),
  ).toBeVisible({ timeout: 30000 });
  const list = await context.request.get(
    invoke +
      "/devices?type=android&offset=0&limit=100&status=ACTIVE&status=INACTIVE&status=CREATED&status=UNREACHABLE",
  );
  expect(list.status()).toBe(200);
  const dummy = ((await list.json()).data.devices as Device[]).filter((d) =>
    /^DUMMY-/i.test(d.deviceIdentifier),
  );
  expect(
    dummy.length,
    "Need two existing Android dummy devices for non-destructive smoke",
  ).toBeGreaterThanOrEqual(2);
  first = dummy[0];
  const second = dummy[1];
  // Snapshot existing memberships so the one-device replacement can be restored.
  for (const group of await hierarchy()) {
    for (let offset = 0; ; offset += 100) {
      const response = await context.request.get(
        invoke + `/groups/id/${group.id}/devices?offset=${offset}&limit=100`,
      );
      expect(response.status()).toBe(200);
      const data = (await response.json()).data;
      if (
        (data.devices as Device[]).some(
          (d) =>
            d.deviceIdentifier === first!.deviceIdentifier &&
            d.type === first!.type,
        )
      )
        originalGroups.push(group.id);
      if (offset + 100 >= data.count || !data.devices.length) break;
    }
  }
  const created = await context.request.post(invoke + "/groups", {
    data: { name: groupName, description: "Temporary bulk smoke verification" },
  });
  expect(created.status()).toBe(201);
  groupId = (await hierarchy()).find((g) => g.name === groupName)!.id;
  expect(groupId).toBeTruthy();
  evidence.temporaryGroup = { id: groupId, name: groupName };
  await page.goto(base + "/devices");
  await page
    .getByRole("button", { name: "Search Devices", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Add criterion", exact: true })
    .click();
  const criterion = page.getByRole("combobox", {
    name: "Criterion",
    exact: true,
  });
  if (
    !(await page.getByRole("option", { name: "Type", exact: true }).isVisible())
  )
    await criterion.click();
  await page.getByRole("option", { name: "Type", exact: true }).click();
  await page.getByRole("combobox", { name: "Type", exact: true }).click();
  await page.getByRole("option", { name: "android", exact: true }).click();
  const filtered = page.waitForResponse(
    (r) =>
      new URL(r.url()).pathname.endsWith("/devices") &&
      new URL(r.url()).searchParams.get("type") === "android",
  );
  await page.getByRole("button", { name: "Search", exact: true }).click();
  expect((await filtered).status()).toBe(200);
  const row = (d: Device) =>
    page.getByRole("checkbox", { name: "Select " + d.name, exact: true });
  await row(first).check();
  async function assign(count: number) {
    await page
      .getByRole("button", { name: "Assign to groups", exact: true })
      .click();
    const modal = page.getByRole("dialog", {
      name: "Grouping Devices",
      exact: true,
    });
    await modal.getByRole("checkbox", { name: groupName, exact: true }).check();
    const path =
      count === 1
        ? "/groups/device/assign"
        : `/groups/id/${groupId}/devices/add`;
    const response = page.waitForResponse(
      (r) =>
        new URL(r.url()).pathname.endsWith(path) &&
        r.request().method() === "POST",
    );
    if (count === 1) assigned = true;
    await modal.getByRole("button", { name: "OK", exact: true }).click();
    const result = await response;
    expect(result.status()).toBe(200);
    evidence[count === 1 ? "oneDeviceAssign" : "twoDeviceAssign"] = {
      status: result.status(),
      body: result.request().postDataJSON(),
    };
    await expect(modal).toHaveCount(0);
    await expect(
      page.getByText("Successfully added to the device group.", {
        exact: true,
      }),
    ).toBeVisible();
    await dismissToasts();
  }
  await assign(1);
  await row(first).check();
  await row(second).check();
  await assign(2);
  await row(first).check();
  const catalogue = page.waitForResponse((r) =>
    new URL(r.url()).pathname.endsWith("/devices/device-type/android/features"),
  );
  await page.getByRole("button", { name: "Operations", exact: true }).click();
  expect((await catalogue).status()).toBe(200);
  const ringResponse = page.waitForResponse(
    (r) =>
      new URL(r.url()).pathname.endsWith("/admin/devices/ring") &&
      r.request().method() === "POST",
  );
  await page
    .getByRole("dialog", { name: "Operations", exact: true })
    .getByRole("button", { name: "Ring", exact: true })
    .click();
  const ring = await ringResponse;
  expect(ring.status()).toBe(201);
  evidence.androidRing = {
    status: ring.status(),
    body: ring.request().postDataJSON(),
  };
  await expect(
    page.getByText("Operation Triggered!", { exact: true }),
  ).toBeVisible();
  await page.goto(base + "/policy/add");
  await page.getByText("Android", { exact: true }).first().click();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  const navigation = page.locator(".profile-navigation");
  const tabs = navigation.getByRole("tab");
  await expect(tabs.first()).toBeVisible();
  const panelCount = await tabs.count();
  expect(panelCount).toBeGreaterThan(20);
  for (let i = 0; i < panelCount; i++) {
    await tabs.nth(i).click();
    await expect(tabs.nth(i)).toHaveAttribute("aria-selected", "true");
    if (i > 0) {
      const previous = await tabs.nth(i - 1).boundingBox();
      const current = await tabs.nth(i).boundingBox();
      expect(previous!.y + previous!.height).toBeLessThanOrEqual(
        current!.y + 1,
      );
    }
  }
  await page.screenshot({
    path: "tests/evidence/policy-scroll-page-live.png",
    fullPage: true,
  });
  await page
    .getByRole("button", {
      name: "View this policy in full screen",
      exact: true,
    })
    .click();
  await expect(page.locator("body")).toHaveCSS("overflow", "hidden");
  await expect(navigation).toHaveCSS("overflow-y", "auto");
  for (let i = 0; i < panelCount; i++) {
    await tabs.nth(i).click();
    await expect(tabs.nth(i)).toHaveAttribute("aria-selected", "true");
  }
  const geometry = await navigation.evaluate((element) => ({
    height: element.clientHeight,
    scrollHeight: element.scrollHeight,
    scrollTop: element.scrollTop,
  }));
  expect(geometry.height).toBeGreaterThan(200);
  expect(geometry.scrollHeight).toBeGreaterThan(geometry.height);
  expect(geometry.scrollTop).toBeGreaterThan(0);
  await expect(page.locator(".profile-content")).toHaveCSS(
    "overflow-y",
    "auto",
  );
  await page.screenshot({
    path: "tests/evidence/policy-scroll-fullscreen-live.png",
    fullPage: true,
  });
  await page.keyboard.press("Escape");
  await expect(page.locator("body")).not.toHaveCSS("overflow", "hidden");
  evidence.policyScroll = {
    panelCount,
    allPanelsSelectedInBothModes: true,
    fullscreen: geometry,
  };
  expect(errors).toEqual([]);
  status = "passed";
} finally {
  if (assigned && first) {
    const restored = await context.request.post(
      invoke + "/groups/device/assign",
      {
        data: {
          deviceIdentifier: { id: first.deviceIdentifier, type: first.type },
          deviceGroupIds: originalGroups,
        },
      },
    );
    evidence.membershipsRestored = restored.status();
  }
  if (groupId) {
    const deleted = await context.request.delete(
      invoke + "/groups/id/" + groupId,
    );
    evidence.temporaryGroupDeleted = deleted.status();
  }
  await fs.writeFile(
    "tests/evidence/live-bulk-scroll.json",
    JSON.stringify({ status, ...evidence, errors }, null, 2),
  );
  await browser.close();
}
console.log(
  "Live group assignment, Android Ring and policy navigation smoke passed.",
);
