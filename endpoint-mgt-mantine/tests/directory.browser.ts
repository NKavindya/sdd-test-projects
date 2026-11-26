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
await page.addInitScript(() =>
  localStorage.setItem("endpoint-mgt-tour", "queued"),
);
const errors: string[] = [];
page.on("pageerror", (e) => errors.push(e.message));
const fullScopes =
  "um:users:user-details:view um:users:add um:users:update um:users:delete um:users:invite um:roles:view um:admin:users:view um:users:details:view rm:roles:view rm:roles:add rm:roles:update rm:roles:delete rm:roles:permissions:view rm:roles:details:view tm:tags:view tm:tags:create tm:tags:update tm:tags:delete dm:devices:view";
let scopes = fullScopes;
const requests: { path: string; method: string; body: unknown }[] = [];
let failCreateTag = true;
let failDeleteTag = false;
let failUsers = false;
let noTagDevices = false;
let tagPageMode = false;
const users = Array.from({ length: 12 }, (_, i) => ({
  username:
    i === 0
      ? "admin"
      : i === 1
        ? "reserved_user"
        : i === 2
          ? "LDAP/alice"
          : "user" + i,
  firstname: "First" + i,
  lastname: "Last" + i,
  emailAddress: "user" + i + "@example.com",
  isRemovable: i !== 1,
}));
const tags = [
  { id: 1, name: "Warehouse", description: "Managed devices" },
  { id: 2, name: "Office", description: "Office devices" },
];
const nodes = [
  {
    resourcePath: "/manage",
    displayName: "Manage",
    isSelected: true,
    nodeList: [
      { resourcePath: "/manage/read", displayName: "Read", isSelected: true },
      { resourcePath: "/manage/write", displayName: "Write", isSelected: true },
    ],
  },
];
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
  if (path.endsWith("/user")) return ok("admin");
  if (path.endsWith("/login-user/scopes")) return ok({ userScopes: scopes });
  if (path.endsWith("/whitelabel")) return ok({});
  if (path.endsWith("/features")) return ok([]);
  if (path.endsWith("/users/user-stores"))
    return ok({ userStores: ["PRIMARY", "LDAP"] });
  if (path.endsWith("/users/roles")) return ok({ roles: ["IT"] });
  if (path.endsWith("/users/list")) return ok({ users, count: users.length });
  if (path.endsWith("/users/search")) {
    if (failUsers)
      return route.fulfill({ status: 403, json: { message: "Forbidden" } });
    const offset = Number(url.searchParams.get("offset"));
    const limit = Number(url.searchParams.get("limit"));
    const list = url.searchParams.has("firstName")
      ? users.filter((u) =>
          u.firstname.includes(url.searchParams.get("firstName")!),
        )
      : users;
    return ok({
      users: [
        ...list.slice(offset, offset + limit),
        { username: "apim_reserved_user" },
      ],
      count: list.length,
    });
  }
  if (path.endsWith("/users/claims"))
    return ok({ "http://wso2.org/claims/devices": JSON.stringify(["aa:bb"]) });
  if (path.endsWith("/users")) return ok({}, method === "POST" ? 201 : 200);
  if (
    path.endsWith("/users/send-invitation") ||
    path.endsWith("/admin/users/credentials")
  )
    return ok({});
  if (path.endsWith("/roles")) {
    if (method === "POST") return ok({}, 201);
    return ok({ roles: ["admin", "IT", "LDAP/Support"], count: 3 });
  }
  if (path.endsWith("/permissions")) return ok({ nodeList: nodes });
  if (/\/roles\/[^/]+$/.test(path)) {
    if (method === "GET")
      return ok({ roleName: "LDAP/Support", users: ["LDAP/alice"] });
    return ok({});
  }
  if (path.endsWith("/tags/mapping"))
    return method === "DELETE" ? route.fulfill({ status: 204 }) : ok({}, 201);
  if (/\/tags\/\d+$/.test(path)) {
    if (failDeleteTag)
      return route.fulfill({
        status: 500,
        json: { message: "Server failure" },
      });
    return route.fulfill({ status: 204 });
  }
  if (path.endsWith("/tags")) {
    if (method === "GET") return ok(tags);
    if (method === "POST") {
      if (failCreateTag)
        return route.fulfill({
          status: 400,
          json: { message: "Internal duplicate detail" },
        });
      return ok({}, 201);
    }
    return ok({});
  }
  if (path.endsWith("/devices/filters"))
    return ok({
      statuses: ["ACTIVE", "REMOVED"],
      deviceTypes: ["android", "ios"],
      ownerships: ["BYOD", "COPE"],
    });
  if (path.endsWith("/devices")) {
    const second = tagPageMode && Number(url.searchParams.get("offset")) > 0;
    return ok({
      devices: noTagDevices
        ? []
        : [
            {
              id: second ? 2 : 1,
              name: second ? "Warehouse tablet" : "Warehouse phone",
              type: "android",
              deviceIdentifier: second ? "device-2" : "device-1",
              enrolmentInfo: {
                owner: "LDAP/alice",
                ownership: "COPE",
                status: "ACTIVE",
                dateOfLastUpdate: Date.now(),
              },
            },
          ],
      count: noTagDevices ? 0 : tagPageMode ? 11 : 1,
    });
  }
  return ok([]);
});
const base =
  process.env.ENDPOINT_MGT_TEST_URL ?? "http://127.0.0.1:5175/endpoint-mgt";
const last = (path: string, method: string) =>
  requests.filter((r) => r.path.includes(path) && r.method === method).at(-1)!;
const dialog = () => page.getByRole("dialog");
const close = () =>
  dialog().getByRole("button", { name: "Close", exact: true }).click();
await fs.mkdir("tests/evidence", { recursive: true });
await page.goto(base + "/users");
await expect(
  page.getByRole("heading", { name: "Users", exact: true }),
).toBeVisible();
await expect(page.getByText("reserved_user", { exact: true })).toBeVisible();
await expect(page.getByText("apim_reserved_user", { exact: true })).toHaveCount(
  0,
);
await expect(
  page.getByRole("button", { name: "Invite", exact: true }),
).toBeDisabled();
await page
  .getByRole("checkbox", { name: "Select LDAP/alice", exact: true })
  .check();
// Native Mantine pager exposes numeric pages as buttons.
await page.getByRole("button", { name: "2", exact: true }).click();
await expect(page.getByText("user10", { exact: true })).toBeVisible();
await page
  .getByRole("checkbox", { name: "Select user10", exact: true })
  .check();
await page.getByRole("button", { name: "Invite", exact: true }).click();
await dialog().getByRole("button", { name: "Send", exact: true }).click();
await expect(
  dialog().getByText(
    "Please check whether you have select device type and enrollments types",
  ),
).toBeVisible();
await dialog().getByRole("checkbox", { name: "iOS", exact: true }).check();
await dialog()
  .getByRole("combobox", { name: "iOS Enrollment Types" })
  .press("ArrowDown");
await page.getByRole("option", { name: "ABM", exact: true }).click();
await dialog().getByRole("button", { name: "Send", exact: true }).click();
await expect(dialog()).toHaveCount(0);
expect(last("/users/send-invitation", "POST").body).toEqual({
  usernames: ["LDAP/alice", "user10"],
  deviceEnrollmentTypes: [{ deviceType: "ios", enrollmentType: ["ABM"] }],
});
await expect(
  page.getByRole("checkbox", { name: "Select user10", exact: true }),
).toBeChecked();
await page.goto(base + "/users?add-new-user=true");
await expect(
  dialog().getByText("Create a new user in Entgra IoT Server"),
).toBeVisible();
await dialog().getByRole("button", { name: "Add", exact: true }).click();
await expect(dialog().getByText("Please input your first name!")).toBeVisible();
await dialog()
  .getByRole("textbox", { name: "First Name", exact: false })
  .fill("Jane");
await dialog()
  .getByRole("textbox", { name: "Last Name", exact: false })
  .fill("Doe");
await dialog()
  .getByRole("textbox", { name: "Username", exact: false })
  .fill("x");
await dialog()
  .getByRole("textbox", { name: "Email", exact: false })
  .fill("jane@example.com");
await dialog()
  .getByLabel(/^Password/)
  .fill("secret");
await dialog()
  .getByLabel(/^Confirm Password/)
  .fill("wrong");
await dialog()
  .getByRole("combobox", { name: "User Roles", exact: false })
  .fill("IT");
await page.getByRole("option", { name: "IT", exact: true }).click();
await page.keyboard.press("Escape");
await dialog().getByRole("button", { name: "Add", exact: true }).click();
await expect(
  dialog().getByText("The two passwords that you entered do not match!"),
).toBeVisible();
await dialog()
  .getByLabel(/^Confirm Password/)
  .fill("secret");
await dialog().getByRole("button", { name: "Add", exact: true }).click();
await expect(dialog()).toHaveCount(0);
expect(last("/users", "POST").body).toEqual({
  username: "PRIMARY/x",
  firstname: "Jane",
  lastname: "Doe",
  emailAddress: "jane@example.com",
  password: "secret",
  roles: ["IT"],
});
expect(page.url()).toBe(base + "/users");
let row = page
  .getByRole("row")
  .filter({ has: page.getByText("LDAP/alice", { exact: true }) });
await row.getByRole("button", { name: "Edit User", exact: true }).click();
await expect(
  dialog().getByRole("textbox", { name: "Username", exact: false }),
).toHaveValue("LDAP/alice");
await expect(
  dialog().getByRole("textbox", { name: "Username", exact: false }),
).toBeDisabled();
await dialog()
  .getByRole("textbox", { name: "First Name", exact: false })
  .fill("Changed");
await dialog().getByRole("button", { name: "Update", exact: true }).click();
await expect(dialog()).toHaveCount(0);
expect(last("/users?", "PUT").body).toEqual({
  firstname: "Changed",
  lastname: "Last2",
  emailAddress: "user2@example.com",
  roles: ["IT"],
});
expect(last("/users?", "PUT").path).toContain("domain=LDAP");
await row.getByRole("button", { name: "Edit User", exact: true }).click();
await dialog()
  .getByLabel(/^New Password/)
  .fill("newsecret");
await dialog()
  .getByLabel(/^Re-type New Password/)
  .fill("newsecret");
await dialog()
  .getByRole("button", { name: "Reset Password", exact: true })
  .click();
await expect(dialog().getByLabel(/^New Password/)).toHaveValue("");
expect(last("/admin/users/credentials", "POST").body).toEqual({
  newPassword: "newsecret",
});
await close();
await row.getByRole("button", { name: "User Attributes", exact: true }).click();
await expect(dialog().getByText(/GAP-\d+/)).toHaveCount(0);
await expect(
  dialog().getByRole("button", { name: "Submit", exact: true }),
).toBeDisabled();
await dialog()
  .getByRole("combobox", { name: "Select Device Attribute" })
  .click();
await page
  .getByRole("option", { name: "Device Properties", exact: true })
  .click();
await expect(dialog().getByRole("textbox", { name: "Device MAC" })).toHaveValue(
  "aa:bb",
);
await dialog().getByRole("textbox", { name: "Device MAC" }).fill("cc:dd");
await dialog().getByRole("button", { name: "Submit", exact: true }).click();
await expect(dialog()).toHaveCount(0);
expect(last("/users/claims", "PUT").body).toEqual(["cc:dd"]);
await row.getByRole("button", { name: "Devices", exact: true }).click();
await expect(
  dialog().getByText("Warehouse phone", { exact: true }),
).toBeVisible();
expect(last("/devices?", "GET").path).toContain("user=LDAP%2Falice");
await close();
await page.getByRole("button", { name: "Search Users", exact: true }).click();
await page.getByRole("button", { name: "Add a tag", exact: true }).click();
await page.getByRole("option", { name: "First Name", exact: true }).click();
await page.getByPlaceholder("Input First Name", { exact: true }).fill("First2");
await page.getByRole("button", { name: "Search", exact: true }).click();
await expect(page.getByText("LDAP/alice", { exact: true })).toBeVisible();
expect(last("/users/search?", "GET").path).toContain("firstName=First2");
await expect(page.getByText("reserved_user", { exact: true })).toHaveCount(0);
await page.getByRole("button", { name: "Remove filter", exact: true }).click();
await expect(page.getByText("reserved_user", { exact: true })).toBeVisible();
await page.screenshot({
  path: "tests/evidence/phase-5-users.png",
  fullPage: true,
});
await page.goto(base + "/roles?add-new-role=true");
await dialog().getByRole("button", { name: "Add", exact: true }).click();
await expect(dialog().getByText("This field is required.")).toBeVisible();
await dialog()
  .getByRole("textbox", { name: "Role Name", exact: false })
  .fill("bad/name");
await dialog().getByRole("button", { name: "Add", exact: true }).click();
await expect(
  dialog().getByText(
    "Role name should be in minimum 3 characters long and not include any whitespaces or @ or /",
  ),
).toBeVisible();
await dialog()
  .getByRole("textbox", { name: "Role Name", exact: false })
  .fill("Operators");
await dialog().getByRole("button", { name: "Add", exact: true }).click();
await expect(
  dialog().getByRole("checkbox", { name: "Manage", exact: true }),
).toBeVisible();
await expect(
  dialog().getByRole("checkbox", { name: "Manage", exact: true }),
).not.toBeChecked();
expect(last("/roles", "POST").body).toEqual({ roleName: "PRIMARY/Operators" });
const switcher = dialog().getByRole("button", { name: /Collapse menu Manage/ });
await switcher.click();
await expect(
  dialog().getByRole("checkbox", { name: "Write", exact: true }),
).toHaveCount(0);
await dialog()
  .getByRole("button", { name: /Expand menu Manage/ })
  .click();
await expect(
  dialog().getByRole("checkbox", { name: "Write", exact: true }),
).toBeVisible();
await dialog().getByRole("checkbox", { name: "Manage", exact: true }).check();
await dialog().getByRole("checkbox", { name: "Write", exact: true }).uncheck();
await expect(
  dialog().getByRole("checkbox", { name: "Manage", exact: true }),
).toHaveJSProperty("indeterminate", true);
await page.screenshot({
  path: "tests/evidence/phase-5-add-role-permissions.png",
  fullPage: true,
});
await dialog().getByRole("button", { name: "Assign", exact: true }).click();
await expect(dialog()).toHaveCount(0);
expect(last("/roles/Operators", "PUT").body).toEqual({
  roleName: "PRIMARY/Operators",
  permissions: ["/manage/read"],
  removedPermissions: [],
});
row = page
  .getByRole("row")
  .filter({ has: page.getByText("LDAP/Support", { exact: true }) });
await row
  .getByRole("button", { name: "Edit Permissions", exact: true })
  .click();
await expect(
  dialog().getByRole("checkbox", { name: "Write", exact: true }),
).toBeChecked();
await dialog().getByRole("checkbox", { name: "Write", exact: true }).uncheck();
await dialog().getByRole("button", { name: "Cancel", exact: true }).click();
await row
  .getByRole("button", { name: "Edit Permissions", exact: true })
  .click();
await expect(
  dialog().getByRole("checkbox", { name: "Write", exact: true }),
).toBeChecked();
await dialog().getByRole("button", { name: "Assign", exact: true }).click();
await expect(dialog()).toHaveCount(0);
expect(last("/roles/Support", "PUT").body).toEqual({
  roleName: "LDAP/Support",
  permissions: ["/manage", "/manage/read", "/manage/write"],
  removedPermissions: ["/manage", "/manage/write"],
});
await row.getByRole("button", { name: "Edit Role", exact: true }).click();
await expect(
  dialog().getByRole("textbox", { name: "Role Name", exact: false }),
).toHaveValue("Support");
await dialog()
  .getByRole("textbox", { name: "Role Name", exact: false })
  .fill("SupportTeam");
await dialog().getByRole("button", { name: "Update", exact: true }).click();
await expect(dialog()).toHaveCount(0);
expect(last("/roles/Support", "PUT").body).toEqual({
  roleName: "LDAP/SupportTeam",
  users: ["LDAP/alice"],
});
await page.screenshot({
  path: "tests/evidence/phase-5-roles.png",
  fullPage: true,
});
await page.goto(base + "/tags?add-new-tag=true");
await dialog().getByRole("textbox", { name: "Name", exact: false }).fill("   ");
await dialog().getByRole("button", { name: "Add", exact: true }).click();
await expect(
  page.getByText(
    "A tag with this name already exists. Please use a different tag name.",
  ),
).toBeVisible();
await expect(dialog()).toBeVisible();
expect(last("/tags", "POST").body).toEqual([{ name: "   ", description: "" }]);
failCreateTag = false;
await dialog()
  .getByRole("textbox", { name: "Name", exact: false })
  .fill("NewTag");
await dialog().getByRole("button", { name: "Add", exact: true }).click();
await expect(dialog()).toHaveCount(0);
row = page
  .getByRole("row")
  .filter({ has: page.getByText("Warehouse", { exact: true }) });
await row.getByRole("button", { name: "Edit Tags", exact: true }).click();
await dialog()
  .getByRole("textbox", { name: "Description", exact: false })
  .fill("Updated");
await dialog().getByRole("button", { name: "Update", exact: true }).click();
await expect(dialog()).toHaveCount(0);
expect(last("/tags?", "PUT").body).toEqual({
  name: "Warehouse",
  description: "Updated",
});
await row.getByRole("button", { name: "Devices", exact: true }).click();
await expect(
  dialog().getByText("Warehouse phone", { exact: true }),
).toBeVisible();
await dialog()
  .getByRole("checkbox", { name: "Select Warehouse phone", exact: true })
  .check();
await dialog()
  .getByRole("button", { name: "Remove Device", exact: true })
  .click();
await page
  .getByText("Are you sure?", { exact: true })
  .locator("..")
  .getByRole("button", { name: "OK", exact: true })
  .click();
await expect
  .poll(
    () =>
      requests.filter(
        (r) => r.path.endsWith("/tags/mapping") && r.method === "DELETE",
      ).length,
  )
  .toBe(1);
expect(last("/tags/mapping", "DELETE").body).toEqual({
  deviceIdentifiers: ["device-1"],
  deviceType: "android",
  tags: ["Warehouse"],
});
tagPageMode = true;
await dialog()
  .getByRole("tab", { name: "Assign New Devices", exact: true })
  .click();
await expect(
  dialog().getByText("Warehouse phone", { exact: true }),
).toBeVisible();
await dialog()
  .getByRole("button", { name: "Assign Devices", exact: true })
  .click();
await expect(
  page.getByText("Please select one or more devices to assign", {
    exact: true,
  }),
).toBeVisible();
await dialog()
  .getByRole("checkbox", { name: "Select Warehouse phone", exact: true })
  .check();
await dialog().getByRole("button", { name: "2", exact: true }).click();
await expect(
  dialog().getByText("Warehouse tablet", { exact: true }),
).toBeVisible();
await dialog()
  .getByRole("checkbox", { name: "Select Warehouse tablet", exact: true })
  .check();
await dialog()
  .getByRole("button", { name: "Assign Devices", exact: true })
  .click();
await expect(dialog()).toHaveCount(0);
expect(last("/tags/mapping", "POST").body).toEqual({
  deviceIdentifiers: ["device-1", "device-2"],
  deviceType: "android",
  tags: ["Warehouse"],
});
noTagDevices = true;
await row.getByRole("button", { name: "Devices", exact: true }).click();
await expect(
  dialog().getByText("There are no devices assigned to this tag."),
).toBeVisible();
await dialog()
  .getByRole("button", { name: "Assign Devices to the Tag", exact: true })
  .click();
await expect(
  dialog().getByText("There are no available devices to assign to this group"),
).toBeVisible();
await close();
await page.screenshot({
  path: "tests/evidence/phase-5-tags.png",
  fullPage: true,
});
const tagGets = requests.filter(
  (r) => r.path.endsWith("/tags") && r.method === "GET",
).length;
failDeleteTag = true;
await row.getByRole("button", { name: "Remove Tag", exact: true }).click();
await page.getByRole("button", { name: "OK", exact: true }).click();
await expect
  .poll(
    () =>
      requests.filter((r) => r.path.endsWith("/tags") && r.method === "GET")
        .length,
  )
  .toBeGreaterThan(tagGets);
scopes = "tm:tags:view tm:tags:delete";
await page.goto(base + "/tags");
await expect(
  page.getByText("Permissions are not given for manage tags"),
).toBeVisible();
await expect(
  page.getByRole("button", { name: "Remove Tag", exact: true }),
).toHaveCount(0);
await expect(
  page.getByRole("columnheader", { name: "Actions", exact: true }),
).toHaveCount(0);
scopes = "rm:roles:view rm:roles:update";
await page.goto(base + "/roles?add-new-role=true");
await expect(
  dialog().getByText("Some fields are disabled due to not having permissions"),
).toBeVisible();
await expect(
  dialog().getByRole("combobox", { name: "User Store Domain" }),
).toBeDisabled();
await expect(
  dialog().getByRole("button", { name: "Add", exact: true }),
).toBeEnabled();
await close();
scopes = "um:users:user-details:view um:users:update";
await page.goto(base + "/users?add-new-user=true");
await expect(
  dialog().getByRole("combobox", { name: "User Roles", exact: false }),
).toBeDisabled();
await expect(
  dialog().getByRole("button", { name: "Add", exact: true }),
).toBeDisabled();
await close();
await expect(
  page.getByText("Permission is not given for manage Users"),
).toBeVisible();
scopes = fullScopes;
failUsers = true;
await page.goto(base + "/users");
await expect(
  page.getByText(
    "We are sorry, You do not have access to this page or resources for some reason.",
    { exact: true },
  ),
).toBeVisible();
expect(errors).toEqual([]);
await fs.writeFile(
  "tests/evidence/phase-5-browser.json",
  JSON.stringify(
    {
      status: "passed",
      requests: requests.length,
      flows: [
        "persistent user selection across pages and exact invitation body",
        "create user server-owned short username and canonical fields",
        "edit user domain splitting and admin password reset",
        "GAP-19 VPP and raw-array external device claims",
        "scoped shared user device table",
        "two-step role creation and parent/half checkbox payloads",
        "permission removal retention across Cancel",
        "role rename at original address",
        "tag whitespace and friendly duplicate 400",
        "tag edit and shared device membership assign/remove",
        "tag empty transitions and refresh after failed delete",
        "scope-specific fields/actions and 403 Result",
      ],
      errors,
    },
    null,
    2,
  ),
);
await browser.close();
console.log("Phase 5 browser checks passed.");
