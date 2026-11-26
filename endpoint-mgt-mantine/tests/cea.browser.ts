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
let scopes =
  "dm:conf:view dm:admin:cea:view dm:admin:cea:create dm:admin:cea:update dm:admin:cea:sync dm:admin:cea:delete";
let policy: unknown = null;
const requests: { path: string; method: string; body: unknown }[] = [];
const input = (code: string, label: string, type = "text") => ({
  code,
  label,
  required: true,
  input: { name: code, type, placeholder: label },
  supportability: { support: true, infoText: "", defaultValue: "" },
});
const select = (
  code: string,
  label: string,
  options: { value: string; label: string }[],
) => ({
  code,
  label,
  required: true,
  select: { name: code, placeholder: label, options },
});
const toggle = (code: string, label: string) => ({
  code,
  label,
  inputSwitch: {
    name: code,
    toggle: {
      toggleOnValue: "BLOCK",
      toggleOffValue: "ALLOW",
      toggleOnLabel: "Block",
      toggleOffLabel: "Allow",
    },
  },
});
const server = {
  key: "exchange-online",
  name: "label_exchange_online",
  description: "label_exchange_online_description",
  policyEntries: {
    activeSyncServerEntries: [
      input("gatewayUrl", "Exchange Online Authority URL", "url"),
      input("client", "Azure AD application's client ID"),
      input("secret", "Azure AD application's client secret", "password"),
    ],
    conditionalAccessPolicyEntries: [
      select("defaultAccessPolicy", "Default global access policy", [
        { value: "ALLOW", label: "Allow" },
        { value: "BLOCK", label: "Block" },
        { value: "QUARANTINE", label: "Quarantine" },
      ]),
      {
        code: "emailOutlookAccessPolicy",
        label: "Block email access from Outlook",
        checkboxGroup: {
          name: "emailOutlookAccessPolicy",
          checkboxes: [
            { value: "MOBILE_OUTLOOK_BLOCK", label: "Android & iOS" },
            { value: "WINDOWS_OUTLOOK_BLOCK", label: "Windows" },
            { value: "MAC_OUTLOOK_BLOCK", label: "Mac" },
          ],
        },
      },
      toggle("webOutlookAccessPolicy", "Block Outlook web access"),
      toggle("POPIMAPAccessPolicy", "Block POP/IMAP access to mail server"),
    ],
    gracePeriodEntries: [
      input("gracePeriod", "Grace period", "number"),
      select("graceAllowedPolicy", "Grace allowed policy", [
        { value: "NEW_ONLY", label: "Allow to new devices" },
        { value: "EXISTING_ONLY", label: "Allow to existing devices" },
        { value: "NEW_AND_EXISTING", label: "Allow to new & existing devices" },
        { value: "NOT_ALLOWED", label: "Not allowed to any device" },
      ]),
    ],
  },
};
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
  const ok = (data: unknown, status = 200) =>
    r.fulfill({ status, json: { data } });
  if (path.endsWith("/user")) return ok("admin");
  if (path.endsWith("/login-user/scopes")) return ok({ userScopes: scopes });
  if (path.endsWith("/whitelabel")) return ok({});
  if (path.endsWith("/features")) return ok([]);
  if (path.endsWith("/cea-policies/ui"))
    return ok({ serverUIConfigurations: [server] });
  if (path.endsWith("/sync-now")) return ok(null);
  if (path.endsWith("/cea-policies")) {
    if (req.method() === "GET")
      return policy ? ok(policy) : r.fulfill({ status: 404 });
    if (req.method() === "DELETE") {
      policy = null;
      return ok(null);
    }
    const value = body as {
      activeSyncServerEntries: unknown;
      conditionalAccessPolicyEntries: unknown;
      gracePeriodEntries: unknown;
    };
    policy = {
      activeSyncServer: value.activeSyncServerEntries,
      accessPolicy: value.conditionalAccessPolicyEntries,
      gracePeriod: value.gracePeriodEntries,
      synced: true,
    };
    return ok(policy, 201);
  }
  return ok([]);
});
const base =
  process.env.ENDPOINT_MGT_TEST_URL ?? "http://127.0.0.1:5176/endpoint-mgt";
await page.goto(
  base +
    "/configurations/platform-configuration/general-config/conditional-access",
);
await expect(
  page.getByRole("button", { name: "Save & Sync", exact: true }),
).toBeEnabled();
await page
  .getByRole("textbox", { name: "Exchange Online Authority URL", exact: false })
  .fill("https://authority.test");
await page
  .getByRole("textbox", {
    name: "Azure AD application's client ID",
    exact: false,
  })
  .fill("client-id");
await page
  .getByLabel("Azure AD application's client secret", { exact: false })
  .fill("placeholder");
await page
  .getByRole("combobox", { name: "Default global access policy", exact: false })
  .click();
await page.getByRole("option", { name: "Block", exact: true }).click();
await page
  .getByRole("checkbox", { name: "Android & iOS", exact: true })
  .check();
await page
  .getByRole("switch", { name: "Block Outlook web access", exact: true })
  .press("Space");
await page
  .getByRole("textbox", { name: "Grace period", exact: false })
  .fill("7");
await page
  .getByRole("combobox", { name: "Grace allowed policy", exact: false })
  .click();
await page
  .getByRole("option", { name: "Allow to new devices", exact: true })
  .click();
await fs.mkdir("tests/evidence", { recursive: true });
await page.screenshot({
  path: "tests/evidence/phase-9-conditional-access.png",
  fullPage: true,
});
await page.getByRole("button", { name: "Save & Sync", exact: true }).click();
await expect(
  page.getByRole("button", { name: "Update", exact: true }),
).toBeVisible();
await expect
  .poll(() => requests.filter((r) => r.path.endsWith("/sync-now")).length)
  .toBe(1);
expect(
  requests.find((r) => r.method === "POST" && r.path.endsWith("/cea-policies"))
    ?.body,
).toEqual({
  activeSyncServerEntries: {
    gatewayUrl: "https://authority.test",
    client: "client-id",
    secret: "placeholder",
    key: "exchange-online",
  },
  conditionalAccessPolicyEntries: {
    defaultAccessPolicy: "BLOCK",
    emailOutlookAccessPolicy: ["MOBILE_OUTLOOK_BLOCK"],
    webOutlookAccessPolicy: "BLOCK",
    POPIMAPAccessPolicy: "ALLOW",
  },
  gracePeriodEntries: { gracePeriod: 7, graceAllowedPolicy: "NEW_ONLY" },
});
await expect(
  page.getByRole("switch", { name: "Block Outlook web access", exact: true }),
).toBeChecked();
await page.getByRole("button", { name: "Update", exact: true }).click();
await expect
  .poll(
    () =>
      requests.filter(
        (r) => r.method === "PUT" && r.path.endsWith("/cea-policies"),
      ).length,
  )
  .toBe(1);
await page.getByRole("button", { name: "Delete", exact: true }).click();
await expect(
  page.getByText("Are you sure to delete the CEA policy?", { exact: true }),
).toBeVisible();
await page.getByRole("button", { name: "Yes", exact: true }).click();
await expect(
  page.getByRole("button", { name: "Save & Sync", exact: true }),
).toBeVisible();
scopes = "dm:conf:view dm:admin:cea:view";
await page.goto(
  base +
    "/configurations/platform-configuration/general-config/conditional-access",
);
await expect(
  page.getByRole("button", { name: "Save & Sync", exact: true }),
).toBeDisabled();
expect(errors).toEqual([]);
await fs.writeFile(
  "tests/evidence/phase-9-cea-browser.json",
  JSON.stringify(
    { status: "passed", requests: requests.length, errors },
    null,
    2,
  ),
);
await browser.close();
console.log("Conditional Access browser checks passed.");
