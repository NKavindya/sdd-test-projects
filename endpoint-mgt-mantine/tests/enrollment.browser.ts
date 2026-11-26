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
const errors: string[] = [];
page.on("pageerror", (error) => errors.push(error.message));
let scopes =
  "dm:devices:view dm:devices:enrollment-guide:view dm:metadata:view dm:metadata:create dm:metadata:update dm:metadata:remove um:users:invite and:conf:zero-touch-sync and:conf:zero-touch-clean and:devices:enroll ios:dep:view ios:dep:add";
const requests: { url: string; method: string; body: unknown }[] = [];
let profileLoads = 0;
let deviceLoads = 0;
let filled = false;
await page.addInitScript(() =>
  localStorage.setItem("endpoint-mgt-tour", "queued"),
);
await page.route("**/api/device-mgt-config/**", (route) =>
  route.fulfill({ json: { isSsoEnable: false } }),
);
await page.route("**/entgra-ui-request-handler/**", async (route) => {
  const req = route.request();
  const url = new URL(req.url());
  let body: unknown;
  try {
    body = req.postDataJSON();
  } catch {
    body = req.postData();
  }
  requests.push({ url: url.pathname + url.search, method: req.method(), body });
  const ok = (data: unknown) => route.fulfill({ json: { data } });
  if (url.pathname.endsWith("/user")) return ok("admin@tenant.test");
  if (url.pathname.endsWith("/login-user/scopes"))
    return ok({ userScopes: scopes });
  if (url.pathname.endsWith("/whitelabel")) return ok({});
  if (url.pathname.endsWith("/dep/profiles")) {
    profileLoads++;
    return ok({
      profiles: filled
        ? [
            {
              uuid: "uuid1",
              profile_name: "Existing",
              url: "https://example.test",
              org_magic: "org",
              department: "IT",
              anchor_certs: [],
              skip_setup_items: [],
              is_supervised: true,
              is_mdm_removable: false,
              is_mandatory: true,
            },
          ]
        : [],
      count: filled ? 1 : 0,
    });
  }
  if (url.pathname.endsWith("/dep/devices")) {
    deviceLoads++;
    return ok({
      devices: [
        {
          serial_number: "serial1",
          model: "iPhone",
          username: "admin",
          profile_uuid: "uuid1",
          profile_status: "pushed",
          requireBasicAuth: true,
          requireAgentInstall: false,
        },
      ],
      count: 1,
    });
  }
  if (url.pathname.endsWith("/dep/devices/sync")) return ok({});
  if (url.pathname.includes("/dep/devices/")) return ok({});
  if (url.pathname.endsWith("/users/search/usernames"))
    return url.searchParams.get("filter") === "denied"
      ? route.fulfill({ status: 403, json: { data: { message: "Forbidden" } } })
      : ok({ users: ["operator"] });
  if (url.pathname.includes("/metadata/")) {
    if (url.pathname.endsWith("Service_Providers"))
      return ok({
        metaKey: "tenant.test_Service_Providers",
        metaValue: '[{"name":"External","description":"IDP"}]',
      });
    return ok(null);
  }
  if (url.pathname.endsWith("/metadata")) return ok(body);
  if (url.pathname.endsWith("/configuration")) return ok({ configuration: [] });
  if (url.pathname.endsWith("/enrollment/guide"))
    return ok("Invitation mails have been sent.");
  return ok([]);
});
const base =
  process.env.ENDPOINT_MGT_TEST_URL ?? "http://127.0.0.1:5175/endpoint-mgt";
await page.goto(base + "/devices/enroll");
await expect(
  page.getByRole("heading", {
    name: "Step 01 - Get Your Android Agent",
    exact: true,
  }),
).toBeVisible();
await page
  .getByRole("button", { name: "Self Enrollment Guide", exact: true })
  .click();
await page.getByRole("button", { name: "Next", exact: true }).last().click();
await expect(
  page.getByText("This field is required.", { exact: true }),
).toBeVisible();
await page.getByRole("radio", { name: "Employee", exact: true }).check();
await page.getByRole("button", { name: "Next", exact: true }).last().click();
await page.getByRole("radio", { name: "Yes", exact: true }).check();
await page.getByRole("button", { name: "Next", exact: true }).last().click();
await expect(
  page.getByText(
    "Recommended: On the device, go to Settings and add the work Google account. Android will create a work profile automatically.",
    { exact: true },
  ),
).toBeVisible();
await page.getByRole("button", { name: "Next", exact: true }).last().click();
await page
  .getByRole("textbox", { name: "Please provide your feedback", exact: true })
  .fill("<script>feedback</script>");
await page.getByRole("button", { name: "Submit", exact: true }).click();
await expect(page.getByRole("dialog")).toHaveCount(0);
const guide = requests.find((r) => r.url.endsWith("/enrollment/guide"));
expect(String(guide?.body)).toContain("&lt;script&gt;feedback&lt;/script&gt;");
await page.getByRole("button", { name: "Next", exact: true }).click();
await expect(
  page.getByRole("button", { name: "Generate QR", exact: true }),
).toBeDisabled();
await page
  .getByRole("combobox", { name: "Username", exact: true })
  .fill("operator");
await page.getByRole("option", { name: "operator", exact: true }).click();
expect(
  requests.some((request) =>
    request.url.includes("/users/search/usernames?filter=operator&domain=all"),
  ),
).toBe(true);
await page
  .getByRole("checkbox", { name: "Enroll under logged in user" })
  .check();
await expect(
  page.getByRole("combobox", { name: "Username", exact: true }),
).toBeDisabled();
await page
  .getByRole("combobox", { name: "Enrollment Type", exact: true })
  .click();
await page.getByRole("option", { name: "BYOD", exact: true }).click();
await expect(
  page.getByRole("button", { name: "Generate QR", exact: true }),
).toBeEnabled();
await page
  .getByRole("button", { name: "Configure Network", exact: true })
  .click();
await page
  .getByRole("combobox", { name: "Provision Mode", exact: true })
  .click();
await page.getByRole("option", { name: "Mobile", exact: true }).click();
await page
  .getByRole("textbox", { name: "Token Expiration", exact: true })
  .fill("3:60");
await page.getByRole("button", { name: "Save", exact: true }).click();
await expect(
  page.getByText("Token expiry should be in hh:mm format.", { exact: true }),
).toBeVisible();
await page
  .getByRole("textbox", { name: "Token Expiration", exact: true })
  .fill("3:05");
await page.getByRole("button", { name: "Save", exact: true }).click();
await expect(page.getByRole("dialog")).toHaveCount(0);
const token = requests.find(
  (r) => r.method === "POST" && r.url.endsWith("/metadata"),
);
expect(token?.body).toMatchObject({
  metaKey: "admin_tenant.test_Token_Configuration",
  metaValue: '{"android.app.extra.TOKEN_EXPIRY":11100}',
});
await page.getByRole("button", { name: "Back", exact: true }).click();
await page
  .getByRole("combobox", { name: "Enrollment method", exact: true })
  .click();
await page
  .getByRole("option", { name: "Enroll Manually", exact: true })
  .click();
await page.getByRole("button", { name: "Next", exact: true }).click();
await expect(
  page.getByText("Organization: tenant.test", { exact: true }),
).toBeVisible();
await page.getByRole("button", { name: "Finish", exact: true }).click();
await page
  .getByRole("combobox", { name: "Enrollment method", exact: true })
  .click();
await page
  .getByRole("option", { name: "Enroll via External IDP", exact: true })
  .click();
await page.getByRole("button", { name: "Next", exact: true }).click();
await expect(
  page.getByRole("combobox", { name: "Service Provider", exact: true }),
).toBeVisible();
await page.getByRole("button", { name: "Invite Users", exact: true }).click();
await expect(
  page.getByText("Ownership Type is required", { exact: true }),
).toBeVisible();
await page.getByRole("button", { name: "Back", exact: true }).click();
await page
  .getByRole("combobox", { name: "Enrollment method", exact: true })
  .click();
await page
  .getByRole("option", { name: "Enroll via Zero Touch", exact: true })
  .click();
await page.getByRole("button", { name: "Next", exact: true }).click();
await expect(
  page.getByText("Cannot perform Zero Touch enrollment", { exact: true }),
).toBeVisible();
await expect(
  page.getByRole("button", { name: "Bulk Enrollment Sync", exact: true }),
).toBeDisabled();
await expect(
  page.getByRole("button", { name: "Clean Up", exact: true }),
).toBeDisabled();
await page.getByRole("tab", { name: "iOS", exact: true }).click();
await expect(
  page.getByRole("button", { name: "Generate Enroll QR", exact: true }),
).toBeDisabled();
await expect(
  page.getByText("Error occurred due to ABM Agent App ID not found.", {
    exact: true,
  }),
).toBeVisible();
await expect(
  page.getByText(
    "Please add ABM Agent App ID in iOS Platform Configurations to download agent.",
    { exact: true },
  ),
).toBeVisible();
await page
  .getByRole("combobox", { name: "Username", exact: true })
  .fill("denied");
await expect(
  page.getByText(
    "We are sorry, You do not have access to this page or resources for some reason.",
    { exact: true },
  ),
).toBeVisible();
await page.getByRole("tab", { name: "Windows", exact: true }).click();
await page
  .getByRole("combobox", {
    name: "Select Preferred Enrollment Type",
    exact: true,
  })
  .click();
await page
  .getByRole("option", { name: "Azure Enrollment", exact: true })
  .click();
await expect(
  page.getByRole("button", { name: "Next", exact: true }),
).toBeDisabled();
await page
  .getByRole("radio", { name: "Azure AD Registered(BYOD)", exact: true })
  .check();
await page.getByRole("button", { name: "Next", exact: true }).click();
await expect(page.getByText("Required Steps:", { exact: true })).toBeVisible();
await page.getByRole("button", { name: "Next", exact: true }).click();
await expect(
  page.getByRole("heading", { name: "End Of Enrollment Process" }),
).toBeVisible();
await expect(
  page.getByRole("button", { name: "Next", exact: true }),
).toHaveCount(0);
await page.goto(base + "/devices/dep-profiles?add-dep-profile=true");
await expect(
  page.getByRole("dialog", { name: "Add New ABM Profile" }),
).toBeVisible();
await page.getByRole("button", { name: "Save", exact: true }).click();
await expect(
  page.getByText(
    "Profile name should be included, hence, it cannot be empty.",
    { exact: true },
  ),
).toBeVisible();
await page
  .getByRole("textbox", { name: "Enter Profile Name", exact: true })
  .fill("New Profile");
await page
  .getByRole("textbox", { name: "Enter Profile URL", exact: true })
  .fill("https://example.test/profile");
await page
  .getByRole("textbox", { name: "Enter Organization Identifier", exact: true })
  .fill("org");
await page
  .getByRole("textbox", { name: "Anchor Certificates", exact: true })
  .fill(" a, b , , c ");
await page.getByRole("button", { name: "Save", exact: true }).click();
await expect(page.getByRole("dialog")).toHaveCount(0);
expect(page.url()).not.toContain("add-dep-profile");
const created = requests.find(
  (r) => r.method === "POST" && r.url.endsWith("/dep/devices/profile"),
);
expect(created?.body).toMatchObject({
  profile_name: "New Profile",
  anchor_certs: ["a", "b", "c"],
  is_supervised: false,
  is_mdm_removable: true,
});
expect(profileLoads).toBe(1);
filled = true;
await page.reload();
await page
  .getByRole("button", { name: "Edit Enrollment", exact: true })
  .click();
await expect(
  page.getByRole("textbox", { name: "Enter Profile Name", exact: true }),
).toHaveValue("Existing");
await expect(
  page.getByRole("checkbox", { name: "Supervision Required", exact: true }),
).toBeChecked();
await page.getByRole("button", { name: "Save", exact: true }).click();
await expect(page.getByRole("dialog")).toHaveCount(0);
expect(profileLoads).toBe(2);
expect(
  requests.some(
    (r) => r.method === "PUT" && r.url.endsWith("/dep/devices/profile/uuid1"),
  ),
).toBe(true);
await page.goto(base + "/devices/dep-devices");
await expect(page.getByText("serial1", { exact: true })).toBeVisible();
await page
  .getByRole("button", { name: "Edit Enrollment", exact: true })
  .click();
await page
  .getByRole("textbox", { name: "Assigned User’s Username", exact: true })
  .fill("operator");
await page.getByRole("button", { name: "Save", exact: true }).click();
await expect(page.getByRole("dialog")).toHaveCount(0);
expect(deviceLoads).toBe(1);
expect(
  requests.find((r) => r.url.endsWith("/assign-user"))?.body,
).toMatchObject({
  serial: ["serial1"],
  username: "operator",
  requireBasicAuth: true,
  requireAgentInstall: false,
});
await page.getByRole("button", { name: "Sync Devices", exact: true }).click();
await expect.poll(() => deviceLoads).toBe(2);
await page.screenshot({
  path: "tests/evidence/phase-3-abm.png",
  fullPage: true,
});
scopes = "dm:devices:view";
await page.reload();
await expect(
  page.getByText(
    "We are sorry, You do not have access to this page or resources for some reason.",
    { exact: true },
  ),
).toBeVisible();
await page.goto(base + "/devices/enroll");
await expect(
  page.getByRole("heading", { name: "Step 01 - Get Your Android Agent" }),
).toBeVisible();
await expect(
  page.getByRole("button", { name: "Self Enrollment Guide", exact: true }),
).toHaveCount(0);
await page
  .getByRole("combobox", { name: "Enrollment method", exact: true })
  .click();
await expect(
  page.getByRole("option", { name: "Enroll via Zero Touch", exact: true }),
).toHaveCount(0);
await page.keyboard.press("Escape");
await page.screenshot({
  path: "tests/evidence/phase-3-enrollment.png",
  fullPage: true,
});
expect(errors).toEqual([]);
await fs.writeFile(
  "tests/evidence/phase-3-browser.json",
  JSON.stringify(
    {
      passed: true,
      flows: [
        "remote username search query",
        "username search 403 permission state",

        "required guide branch and escaped transcript",
        "logged-in provisioning lock",
        "token validation and seconds DTO",
        "manual tenant autofill",
        "Windows subtype and three steps",
        "ABM required fields and removable rule",
        "ABM add/edit no auto refresh",
        "ABM user assignment and sync refresh",
        "permission and option hides",
      ],
      requests: requests.length,
    },
    null,
    2,
  ),
);
await browser.close();
console.log("Phase 3 enrollment and ABM browser checks passed");
