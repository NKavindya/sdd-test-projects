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
page.setDefaultTimeout(12000);
const errors: string[] = [];
page.on("pageerror", (error) => errors.push(error.message));
let scopes =
  "dm:policies:view pm:policies:add pm:policies:update pm:policies:details:view pm:policies:activate pm:policies:deactivate pm:policies:remove pm:policies:change pm:policies:priorities:update and:conf:view ios:conf:view win:conf:view rm:roles:view um:users:search gm:admin:groups:view gm:groups:view dm:metadata:view am:store:app:view";
const requests: { url: string; method: string; body: unknown }[] = [];
let failFirstCreate = true;
const items = [
  {
    key: "retry",
    label: "Retry count",
    tooltip: "Retry count",
    input: { type: "int" },
    isRequired: true,
    value: "",
  },
  {
    key: "enabled",
    label: "Enable restriction",
    tooltip: "Enable restriction",
    checkbox: {},
    value: false,
  },
  {
    key: "secret",
    label: "Conditional value",
    tooltip: "Conditional value",
    input: {},
    isRequired: true,
    value: "",
    conditions: [{ key: "enabled", values: ["true"] }],
  },
  {
    key: "network",
    label: "Network",
    tooltip: "Network",
    select: {
      options: [
        { definedValue: "NONE", displayingValue: "None" },
        { definedValue: "WIFI", displayingValue: "Wi-Fi" },
      ],
    },
    nullableValue: "NONE",
    value: "NONE",
  },
  {
    key: "message",
    label: "Message content",
    tooltip: "Message content",
    TextArea: {},
    value: "",
  },
  {
    key: "mode",
    label: "Mode",
    tooltip: "Mode",
    radioGroup: {
      options: [
        { definedValue: "PERSONAL", displayingValue: "Personal" },
        { definedValue: "WORK", displayingValue: "Work" },
      ],
    },
    value: "PERSONAL",
  },
  {
    key: "time",
    label: "Schedule",
    tooltip: "Schedule",
    timeSelector: {
      startOptionValue: 540,
      lastOptionValue: 600,
      valueDifference: 30,
    },
    value: "540",
  },
  {
    key: "allowed",
    label: "Allowed users",
    tooltip: "Allowed users",
    inputList: {},
    value: ["seed"],
  },
  {
    key: "certificate",
    label: "Certificate content",
    tooltip: "Certificate content",
    upload: { fileTypes: ".txt", showContent: true, setFileName: true },
    value: "",
  },
  {
    key: "fileName",
    label: "File name",
    tooltip: "File name",
    input: {},
    value: "",
  },
  {
    key: "autofill",
    label: "Auto value",
    tooltip: "Auto value",
    input: {
      apiUrl: "/device-mgt/v1.0/metadata/autofill",
      dataKey: "metaValue",
    },
    value: "",
  },
  {
    key: "group",
    label: "Group option",
    tooltip: "Group option",
    select: {
      apiUrl: "/device-mgt/v1.0/groups",
      arrayPath: "deviceGroups",
      defineValueKey: "id",
      displayValueKey: "name",
      valueType: "Integer",
    },
    value: null,
  },
  {
    key: "application",
    label: "Search application",
    tooltip: "Search application",
    searchInput: {
      apiUrl: "/device-mgt/v1.0/devices/android/example/applications",
      iteratorKeyValue: "applications",
      defineValueKey: "packageName",
      displayValueKey: "appName",
    },
    value: null,
  },
  {
    key: "apps",
    label: "Applications",
    tooltip: "Applications",
    apiTable: {
      url: "/application-mgt-store/v1.0/applications/apps",
      payload: '{"appTypes":["ENTERPRISE"]}',
      mainAttribute: "applications",
    },
    value: [],
  },
  {
    key: "rules",
    label: "Rules",
    table: {
      columns: [
        { key: "value", name: "Rule value", input: {}, isRequired: true },
      ],
    },
    isNoneEmptyTable: true,
    value: [],
  },
  {
    key: "note",
    label: "Read-only note",
    text: {},
    value: "Schema supplied content",
  },
];
const schema = {
  policies: [
    {
      key: "settings",
      name: "Policy settings",
      description: "Runtime schema form",
      isActivePolicy: false,
      features: [
        { featureCode: "TEST", content: { items } },
        {
          featureCode: "APP-RESTRICTION",
          content: {
            items: [
              {
                key: "suspendedApps",
                label: "Suspended packages",
                table: {
                  columns: [
                    {
                      key: "packageName",
                      name: "Package value",
                      input: {},
                      isRequired: true,
                    },
                  ],
                },
                value: [],
              },
              {
                key: "forceAppUninstall",
                label: "Force uninstall",
                tooltip: "Force uninstall",
                select: {
                  options: [
                    { definedValue: "true", displayingValue: "Yes" },
                    { definedValue: "false", displayingValue: "No" },
                  ],
                },
                value: "false",
              },
            ],
          },
        },
      ],
    },
  ],
  admxPolicies: [],
};
const storedContent = {
  retry: 3,
  enabled: false,
  network: "NONE",
  message: "Saved message",
  mode: "WORK",
  time: "570",
  allowed: ["saved-user"],
  certificate: "Saved certificate",
  fileName: "saved.txt",
  autofill: "saved-auto",
  group: 10,
  application: { appName: "Browser", packageName: "test.browser" },
  apps: [{ id: 999, name: "Unavailable", enrollmentAppInstall: true }],
  rules: [{ value: "saved rule" }],
};
const policies = [1, 2, 3].map((id, index) => ({
  id,
  profileId: id,
  policyName: "Policy " + id,
  description: "Managed devices",
  active: id === 1,
  updated: id === 1,
  priority: index + 1,
  compliance: "enforce",
  policyType: "GENERAL",
  roles: ["IT"],
  users: [],
  deviceGroups: [],
  created: Date.now() - 86400000,
  updatedTimeStamp: Date.now() - 604800000,
  payloadVersion: "2",
  policyPayloadVersion: "2",
  profile: {
    deviceType: "android",
    profileFeaturesList: [
      {
        featureCode: "TEST",
        deviceType: "android",
        content: JSON.stringify(storedContent),
      },
      {
        featureCode: "APP-RESTRICTION",
        deviceType: "android",
        content: JSON.stringify({
          suspendedApps: ["test.old"],
          forceAppUninstall: true,
        }),
      },
    ],
  },
}));
const appList = Array.from({ length: 11 }, (_, i) => ({
  id: i + 1,
  name: "App " + (i + 1),
  enrollmentAppInstall: false,
}));
await page.addInitScript(() =>
  localStorage.setItem("endpoint-mgt-tour", "queued"),
);
await page.route("**/api/device-mgt-config/**", (route) =>
  route.fulfill({ json: { isSsoEnable: false } }),
);
await page.route("**/endpoint-mgt/public/conf/config.json", async (route) => {
  const response = await route.fetch();
  const data = await response.json();
  data.correctiveFeatureCodes = ["APP-RESTRICTION"];
  await route.fulfill({ json: data });
});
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
  const ok = (data: unknown, status = 200) =>
    route.fulfill({ status, json: { data } });
  if (url.pathname.endsWith("/user")) return ok("admin");
  if (url.pathname.endsWith("/login-user/scopes"))
    return ok({ userScopes: scopes });
  if (url.pathname.endsWith("/whitelabel"))
    return ok({ docUrl: "https://docs.example.test" });
  if (url.pathname.endsWith("/policy-ui"))
    return ok(
      url.pathname.includes("/windows/")
        ? {
            ...schema,
            admxPolicies: [
              {
                policyArea: "ADMX_DEMO",
                label: "Demo namespace",
                policies: [
                  {
                    name: "Demo policy",
                    supportedOn: "Windows",
                    elements: [
                      {
                        id: "text",
                        name: "Required text",
                        type: "TEXT",
                        required: true,
                      },
                    ],
                  },
                ],
              },
            ],
          }
        : schema,
    );
  if (url.pathname.endsWith("/policies/list"))
    return ok({ policies, count: 3 });
  if (url.pathname.endsWith("/policies") && request.method() === "GET")
    return ok({
      policies: [
        ...policies,
        {
          id: 77,
          profileId: 77,
          policyName: "Repair",
          policyType: "CORRECTIVE",
          priority: 4,
          compliance: "enforce",
          profile: { deviceType: "android" },
        },
      ],
      count: 4,
    });
  if (/\/policies\/[123]$/.test(url.pathname) && request.method() === "GET")
    return ok(policies[Number(url.pathname.split("/").at(-1)) - 1]);
  if (/\/policies\/[123]$/.test(url.pathname) && request.method() === "PUT")
    return ok("Policy has successfully been updated.");
  if (url.pathname.endsWith("/policies/") && request.method() === "POST") {
    if (failFirstCreate) {
      failFirstCreate = false;
      return ok("Device management provider error", 500);
    }
    return ok({ id: 8 }, 201);
  }
  if (url.pathname.includes("/policies/")) return ok({});
  if (url.pathname.endsWith("/metadata/autofill"))
    return ok({ metaKey: "autofill", metaValue: "from API" });
  if (url.pathname.endsWith("/roles"))
    return ok({ roles: ["IT", "Developers"] });
  if (url.pathname.endsWith("/users/search/usernames"))
    return ok({ users: ["operator"] });
  if (url.pathname.endsWith("/groups/hierarchy"))
    return ok({
      deviceGroups: [
        { id: 10, name: "Office", children: [{ id: 11, name: "Engineering" }] },
        { id: 12, name: "BYOD" },
        { id: 13, name: "COPE" },
      ],
      count: 3,
    });
  if (url.pathname.endsWith("/groups"))
    return ok({
      deviceGroups: [
        { id: 10, name: "Office" },
        { id: 11, name: "Engineering" },
      ],
      count: 2,
    });
  if (url.pathname.endsWith("/applications/apps")) {
    const payload = body as { offset?: number; limit?: number };
    return ok({
      applications: appList.slice(
        payload.offset ?? 0,
        (payload.offset ?? 0) + (payload.limit ?? 10),
      ),
      pagination: { count: 11 },
    });
  }
  if (url.pathname.endsWith("/example/applications"))
    return ok({
      applications: [{ appName: "Browser", packageName: "test.browser" }],
    });
  return ok([]);
});
const base =
  process.env.ENDPOINT_MGT_TEST_URL ?? "http://127.0.0.1:5175/endpoint-mgt";
const pageDescription =
  "Designed to simplify enterprise device administration, this policy framework ensures that devices adhere to organizational standards, enabling secure access to corporate resources while maintaining user productivity.";
async function checkAddChrome() {
  if (!page.url().endsWith("/policy/add")) return;
  await expect(
    page.getByRole("heading", { name: "Add New Policy", exact: true }),
  ).toBeVisible();
  await expect(page.getByText(pageDescription, { exact: true })).toBeVisible();
  await expect(
    page.getByText("Need help? Read Policy Documentation", { exact: true }),
  ).toBeVisible();
  const help = page.getByRole("link", {
    name: "Policy Documentation",
    exact: true,
  });
  await expect(help).toHaveAttribute(
    "href",
    "https://docs.example.test/policies",
  );
  await expect(help).toHaveAttribute("target", "_blank");
}
const next = async () => {
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await checkAddChrome();
};
await page.goto(base + "/policy/add");
await expect(
  page.getByRole("button", { name: "Continue", exact: true }),
).toBeDisabled();
await checkAddChrome();
await expect(
  page.getByText(
    "A profile applies to one platform. Review what each platform can enforce, then continue.",
    { exact: true },
  ),
).toBeVisible();
for (const [platform, subtitle, description, tags, guide, suffix] of [
  [
    "Android",
    "Work profile, device owner, and dedicated devices",
    "Manage Android devices with comprehensive policies such as application control, device encryption, Wi-Fi configurations and much more. These policies ensure enhanced security and better compliance with enterprise requirements.",
    ["Passcode", "Restrictions", "Applications", "Wi-Fi"],
    "Read Android policy guide",
    "android-policies",
  ],
  [
    "iOS",
    "iPhone, iPad, and Mac",
    "Secure and manage iOS devices by configuring restrictions, app installations, passcode policies, email configurations, and content filtering. These policies streamline management while maintaining user privacy and data security.",
    ["Passcode", "Email & ActiveSync", "Certificates", "VPN"],
    "Read iOS and MacOS policy guide",
    "ios-macos-policies",
  ],
  [
    "Windows",
    "General policies and ADMX administrative templates",
    "Apply tailored policies for Windows devices, including BitLocker encryption, firewall configurations, application control, ADMX policies and much more. Ensure seamless integration with enterprise environments while safeguarding data integrity.",
    ["BitLocker", "Defender", "AppLocker", "Update settings"],
    "Read Windows policy guide",
    "windows-policies",
  ],
] as const) {
  const card = page.getByRole("radio", { name: platform, exact: true });
  await expect(card.getByText(subtitle, { exact: true })).toBeVisible();
  await expect(card.getByText(description, { exact: true })).toBeVisible();
  for (const tag of tags)
    await expect(card.getByText(tag, { exact: true })).toBeVisible();
  const link = card.getByRole("link", { name: guide, exact: true });
  await expect(link).toHaveAttribute(
    "href",
    `https://docs.example.test/policies/#${suffix}`,
  );
  await expect(link).toHaveAttribute("target", "_blank");
  await card.click();
  await expect(
    page.getByText("Selected: " + platform, { exact: true }),
  ).toBeVisible();
}
await page.getByRole("radio", { name: "Android", exact: true }).click();
await page
  .context()
  .route("https://docs.example.test/**", (route) =>
    route.fulfill({ body: "Policy documentation test fixture" }),
  );
const popupPromise = page.waitForEvent("popup");
await page
  .getByRole("radio", { name: "iOS", exact: true })
  .getByRole("link", { name: "Read iOS and MacOS policy guide", exact: true })
  .click();
const guidePopup = await popupPromise;
await expect(guidePopup).toHaveURL(
  "https://docs.example.test/policies/#ios-macos-policies",
);
await guidePopup.close();
await expect(
  page.getByRole("radio", { name: "Android", exact: true }),
).toHaveAttribute("aria-checked", "true");
await expect(
  page
    .getByRole("radio", { name: "Android", exact: true })
    .locator("[data-checked]"),
).toHaveCSS("background-color", "rgb(66, 136, 186)");
await page.screenshot({
  path: "tests/evidence/policy-copy-platforms.png",
  fullPage: true,
});
await next();
await expect(
  page.getByRole("switch", { name: "Policy settings Enabled" }),
).not.toBeChecked();
await expect(
  page.getByRole("button", { name: "Continue", exact: true }),
).toBeDisabled();
await page
  .getByRole("switch", { name: "Policy settings Enabled" })
  .press("Space");
await next();
await expect(
  page.getByRole("spinbutton", { name: "Retry count", exact: true }),
).toHaveAttribute("aria-invalid", "true");
await page
  .getByRole("spinbutton", { name: "Retry count", exact: true })
  .fill("5");
await page
  .getByRole("checkbox", { name: "Enable restriction", exact: true })
  .check();
await page
  .getByRole("textbox", { name: "Conditional value", exact: true })
  .fill("visible");
await page
  .getByRole("textbox", { name: "Message content", exact: true })
  .fill("New message");
await page.getByRole("radio", { name: "Work", exact: true }).check();
await page
  .getByRole("textbox", { name: "Allowed users 1", exact: true })
  .fill("operator");
await page.getByRole("combobox", { name: "Schedule", exact: true }).click();
await page.getByRole("option", { name: "9:30 AM", exact: true }).click();
await expect(
  page.getByRole("textbox", { name: "Auto value", exact: true }),
).toHaveValue("from API");
await page.locator("input[type=file]").setInputFiles({
  name: "certificate.txt",
  mimeType: "text/plain",
  buffer: Buffer.from("Certificate text"),
});
await expect(
  page.getByRole("textbox", { name: "File name", exact: true }),
).toHaveValue("certificate.txt");
await page.getByRole("combobox", { name: "Group option", exact: true }).click();
await page.getByRole("option", { name: "Office", exact: true }).click();
await page
  .getByRole("combobox", { name: "Search application", exact: true })
  .fill("Browser");
await page.getByRole("option", { name: "Browser", exact: true }).click();
await page.getByRole("checkbox", { name: "App 1", exact: true }).check();
await page
  .getByRole("group", { name: "Rules", exact: true })
  .getByRole("button", { name: "Add", exact: true })
  .click();
await page
  .getByRole("textbox", { name: "Rule value", exact: true })
  .fill("allow");
await page
  .getByRole("group", { name: "Suspended packages", exact: true })
  .getByRole("button", { name: "Add", exact: true })
  .click();
await page
  .getByRole("textbox", { name: "Package value", exact: true })
  .fill("test.suspended");
await page
  .getByRole("heading", { name: "Configure profile", exact: true })
  .click();
await page
  .getByRole("button", { name: "View this policy in full screen", exact: true })
  .click();
await expect(
  page.getByRole("dialog", { name: "Configure profile", exact: true }),
).toBeVisible();
await page.keyboard.press("Escape");
await expect(
  page.getByRole("dialog", { name: "Configure profile", exact: true }),
).toHaveCount(0);
await page.screenshot({
  path: "tests/evidence/phase-4-configure-profile.png",
  fullPage: true,
});
await next();
await page.getByRole("combobox", { name: /Select Corrective Policy/ }).click();
await page.getByRole("option", { name: "Repair", exact: true }).click();
await page.getByRole("button", { name: "Back", exact: true }).click();
await next();
await expect(
  page.getByRole("combobox", { name: /Select Corrective Policy/ }),
).toHaveValue("Repair");
await next();
await expect(
  page.getByRole("radio", { name: "Set User role(s)", exact: true }),
).toBeChecked();
await expect(
  page.locator(".mantine-MultiSelect-pill").filter({ hasText: "Any" }),
).toBeVisible();
await expect(
  page.getByRole("checkbox", { name: "Any", exact: true }),
).toBeChecked();
await page
  .getByRole("combobox", { name: "Set User role(s)", exact: true })
  .focus();
await page
  .getByRole("combobox", { name: "Set User role(s)", exact: true })
  .press("Backspace");
await next();
await expect(
  page.getByText("Role(s) is a required field. It cannot be empty", {
    exact: true,
  }),
).toBeVisible();
await page
  .getByRole("combobox", { name: "Set User role(s)", exact: true })
  .press("ArrowDown");
await page.getByRole("option", { name: "IT", exact: true }).click();
await page.keyboard.press("Escape");
await next();
await page
  .getByRole("textbox", { name: "Set a name to your policy", exact: true })
  .fill("Created policy");
await page.getByRole("button", { name: "Save & Publish", exact: true }).click();
await expect(
  page.getByText(
    "Error occurred while trying to add New Policy. Please try again",
    { exact: true },
  ),
).toBeVisible();
await checkAddChrome();
await page.getByRole("button", { name: "Try Again", exact: true }).click();
await expect(
  page.getByRole("textbox", { name: "Set a name to your policy", exact: true }),
).toHaveValue("Created policy");
await page.getByRole("button", { name: "Save & Publish", exact: true }).click();
await expect(
  page.getByRole("heading", {
    name: "Successfully added new Policy",
    exact: true,
  }),
).toBeVisible();
const created = requests.find(
  (r) => r.method === "POST" && r.url.endsWith("/policies/"),
)?.body as {
  active: boolean;
  roles: string[];
  profile: {
    profileFeaturesList: {
      featureCode: string;
      content: Record<string, unknown>;
      correctiveActions?: unknown[];
    }[];
  };
};
expect(created.active).toBe(true);
expect(created.roles).toEqual(["IT"]);
const general = created.profile.profileFeaturesList.find(
  (f) => f.featureCode === "TEST",
)!;
expect(general.content).toMatchObject({
  retry: 5,
  enabled: true,
  secret: "visible",
  network: null,
  message: "New message",
  mode: "WORK",
  time: "570",
  allowed: ["operator"],
  fileName: "certificate.txt",
  certificate: "Certificate text",
  group: 10,
  application: { appName: "Browser", packageName: "test.browser" },
  apps: [{ id: 1, enrollmentAppInstall: true }],
  rules: [{ value: "allow" }],
});
expect(
  created.profile.profileFeaturesList.find(
    (f) => f.featureCode === "APP-RESTRICTION",
  ),
).toMatchObject({
  content: { suspendedApps: ["test.suspended"], forceAppUninstall: false },
  correctiveActions: [{ actionType: "POLICY", policyId: 77 }],
});
await page.goto(base + "/policy/edit/1");
await expect(
  page.getByRole("heading", {
    name: "Edit Android Policy - Policy 1",
    exact: true,
  }),
).toBeVisible();
await expect(page.getByText(pageDescription, { exact: true })).toHaveCount(0);
await expect(
  page.getByRole("link", { name: "Policy Documentation", exact: true }),
).toHaveCount(0);
await expect(
  page.getByRole("spinbutton", { name: "Retry count", exact: true }),
).toHaveValue("3");
await expect(
  page.getByRole("textbox", { name: "Message content", exact: true }),
).toHaveValue("Saved message");
await expect(
  page.getByText("Unavailable applications in this policy", { exact: true }),
).toBeVisible();
await expect(
  page.getByRole("textbox", { name: "Package value", exact: true }),
).toHaveValue("test.old");
await next();
await page.getByRole("combobox", { name: /Select Corrective Policy/ }).click();
await page.getByRole("option", { name: "Repair", exact: true }).click();
await next();
await next();
await expect(
  page.getByRole("textbox", { name: "Set a name to your policy", exact: true }),
).toHaveValue("Policy 1");
await page.getByRole("button", { name: "Save", exact: true }).click();
await expect(
  page.getByRole("heading", {
    name: "Successfully Updated the Policy.",
    exact: true,
  }),
).toBeVisible();
await expect
  .poll(() =>
    requests.some(
      (r) => r.method === "POST" && r.url.endsWith("/deactivate-policy"),
    ),
  )
  .toBe(true);
await page.goto(base + "/policy/duplicate/1");
await expect(
  page.getByRole("heading", {
    name: "Duplicate Android Policy - Policy 1",
    exact: true,
  }),
).toBeVisible();
await expect(page.getByText(pageDescription, { exact: true })).toHaveCount(0);
await expect(
  page.getByRole("textbox", { name: "Message content", exact: true }),
).toHaveValue("Saved message");
await next();
await page.getByRole("combobox", { name: /Select Corrective Policy/ }).click();
await page.getByRole("option", { name: "Repair", exact: true }).click();
await next();
await page.getByRole("radio", { name: "Set User(s)", exact: true }).check();
await page
  .getByRole("combobox", { name: "Set User(s)", exact: true })
  .fill("operator");
await page.getByRole("option", { name: "operator", exact: true }).click();
await page.keyboard.press("Escape");
await page.getByRole("checkbox", { name: "Office", exact: true }).check();
await expect(
  page.getByRole("checkbox", { name: "Any", exact: true }),
).not.toBeChecked();
await expect(
  page.getByRole("checkbox", { name: "BYOD", exact: true }),
).toHaveCount(0);
await expect(
  page.getByRole("checkbox", { name: "COPE", exact: true }),
).toHaveCount(0);
await next();
await page
  .getByRole("textbox", { name: "Set a name to your policy", exact: true })
  .fill("Duplicated policy");
await page.getByRole("button", { name: "Save", exact: true }).click();
await expect(
  page.getByRole("heading", {
    name: "Successfully Duplicated & Updated the Policy.",
    exact: true,
  }),
).toBeVisible();
const duplicated = requests
  .filter(
    (request) =>
      request.method === "POST" && request.url.endsWith("/policies/"),
  )
  .at(-1)?.body;
expect(duplicated).toMatchObject({
  users: ["operator"],
  deviceGroups: [{ id: 10, name: "Office" }],
});
expect(duplicated).not.toHaveProperty("roles");
await page.goto(base + "/policy/view/1");
await expect(page).toHaveURL(/policy-information$/);
await expect(
  page.getByRole("spinbutton", { name: "Retry count", exact: true }),
).toBeDisabled();
await expect(
  page.getByRole("textbox", { name: "Message content", exact: true }),
).toBeDisabled();
await expect(
  page.getByRole("button", { name: "Continue", exact: true }),
).toHaveCount(0);
await page.getByRole("tab", { name: "Group Information", exact: true }).click();
await expect(page.getByText("ANY", { exact: true })).toBeVisible();
await page.goto(base + "/policies");
await page.getByRole("checkbox", { name: "Policy 1", exact: true }).check();
await page.getByRole("button", { name: "Publish", exact: true }).click();
const lifecycleCount = requests.filter((r) =>
  r.url.endsWith("/activate-policy"),
).length;
await page.getByRole("button", { name: "OK", exact: true }).click();
await expect(
  page.getByText(
    "You cannot select already active policies. Please deselect active policies and try again.",
    { exact: true },
  ),
).toBeVisible();
expect(requests.filter((r) => r.url.endsWith("/activate-policy")).length).toBe(
  lifecycleCount,
);
await page.getByRole("button", { name: "Cancel", exact: true }).click();
await page.getByRole("button", { name: "Unpublish", exact: true }).click();
await page.getByRole("button", { name: "OK", exact: true }).click();
await expect(page.getByRole("dialog")).toHaveCount(0);
await expect(
  page.getByRole("checkbox", { name: "Policy 1", exact: true }),
).not.toBeChecked();
await page.screenshot({
  path: "tests/evidence/phase-4-policies.png",
  fullPage: true,
});
await page.goto(base + "/policy/priority");
await page
  .getByRole("button", { name: "Edit priority Policy 1", exact: true })
  .click();
await page.getByRole("textbox", { name: "Priority ID", exact: true }).fill("3");
await page
  .getByRole("textbox", { name: "Priority ID", exact: true })
  .press("Enter");
await expect(
  page.getByRole("button", { name: "Apply Changes to Devices", exact: true }),
).toBeDisabled();
await page
  .getByRole("button", { name: "Save New Priority Order", exact: true })
  .click();
await expect(
  page.getByRole("button", { name: "Apply Changes to Devices", exact: true }),
).toBeEnabled();
const priority = requests.find(
  (r) => r.method === "PUT" && r.url.endsWith("/priorities"),
);
expect(priority?.body).toEqual([
  { id: 2, priority: 1 },
  { id: 3, priority: 2 },
  { id: 1, priority: 3 },
]);
await page.goto(base + "/policy/add");
await page.getByRole("radio", { name: "Windows", exact: true }).click();
await next();
await page
  .getByRole("combobox", { name: "Search by Policy Keyword", exact: true })
  .fill("settings");
await expect
  .poll(() =>
    requests.some((request) =>
      request.url.includes(
        "/windows/v1.0/configuration/policy-ui?search=settings",
      ),
    ),
  )
  .toBe(true);
await expect(
  page.getByRole("combobox", { name: "Search by Policy Keyword", exact: true }),
).toBeEnabled();
await page
  .getByRole("combobox", { name: "Search by Policy Keyword", exact: true })
  .press("Enter");
await expect(
  page.getByRole("switch", { name: "Policy settings Enabled", exact: true }),
).toBeChecked();
await expect(
  page.getByRole("combobox", { name: "Search by Policy Keyword", exact: true }),
).toBeEnabled();
await page
  .getByRole("combobox", { name: "Search by Policy Keyword", exact: true })
  .fill("");
await page
  .getByRole("combobox", { name: "Search by Policy Keyword", exact: true })
  .press("Backspace");
await expect(
  page.getByRole("switch", { name: "Policy settings Enabled", exact: true }),
).toHaveCount(0);
await page.goto(base + "/policy/add");
await page.getByRole("radio", { name: "Windows", exact: true }).click();
await next();
await page
  .getByRole("tab", { name: "Group Policies (ADMX)", exact: true })
  .click();
await page.getByRole("button", { name: "Demo namespace", exact: true }).click();
await page
  .getByRole("combobox", { name: "Demo policy Status", exact: true })
  .click();
await page.getByRole("option", { name: "Enabled", exact: true }).click();
await next();
await expect(
  page.getByRole("textbox", { name: "Required text", exact: true }),
).toHaveAttribute("aria-invalid", "true");
await page
  .getByRole("textbox", { name: "Required text", exact: true })
  .fill("Required value");
await next();
await expect(
  page.getByRole("radio", { name: "General Policy", exact: true }),
).toBeVisible();
scopes = "dm:policies:view pm:policies:details:view";
await page.goto(base + "/policy/view/1/policy-information");
await expect(
  page.getByText(
    "Policy Configurations are not available due to not having permissions",
    { exact: true },
  ),
).toBeVisible();
await page.goto(base + "/policy/add");
await expect(
  page.getByText(
    "We are sorry, You do not have access to this page or resources for some reason.",
    { exact: true },
  ),
).toBeVisible();
expect(errors).toEqual([]);
await fs.writeFile(
  "tests/evidence/phase-4-browser.json",
  JSON.stringify(
    {
      passed: true,
      flows: [
        "corrective choice retained after Back",
        "users and device groups on duplicate",
        "Windows keyword add and remove",

        "schema ON/OFF and required validation",
        "conditional fields",
        "all scalar and structured widgets",
        "autofill and remote options",
        "upload sibling filename",
        "application picker",
        "full screen Escape",
        "create typed normalized payload",
        "corrective policy assignment",
        "role validation",
        "edit merge and deactivate followup",
        "duplicate create",
        "read-only profile and assignment detail",
        "active publish guard and unpublish",
        "minimal priority delta",
        "ADMX required TEXT",
        "missing scope states",
      ],
      requests: requests.length,
    },
    null,
    2,
  ),
);
await browser.close();
console.log("Phase 4 policy browser checks passed");
