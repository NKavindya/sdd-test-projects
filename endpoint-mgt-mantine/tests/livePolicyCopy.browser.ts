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
const context = await browser.newContext({
  ignoreHTTPSErrors: true,
  viewport: { width: 1854, height: 1000 },
});
const page = await context.newPage();
page.setDefaultTimeout(20000);
await page.addInitScript(() =>
  localStorage.setItem("endpoint-mgt-tour", "queued"),
);
const base =
  process.env.ENDPOINT_MGT_TEST_URL ?? "http://localhost:5180/endpoint-mgt";
const username = process.env.UEM_TEST_USERNAME;
const password = process.env.UEM_TEST_PASSWORD;
if (!username || !password) throw new Error("Set live test credentials.");
const description =
  "Designed to simplify enterprise device administration, this policy framework ensures that devices adhere to organizational standards, enabling secure access to corporate resources while maintaining user productivity.";
const errors: string[] = [];
page.on("pageerror", (error) => errors.push(error.message));
const steps: string[] = [];
async function checkChrome(step: string) {
  await expect(
    page.getByRole("heading", { name: "Add New Policy", exact: true }),
  ).toBeVisible();
  await expect(page.getByText(description, { exact: true })).toBeVisible();
  await expect(
    page.getByText("Need help? Read Policy Documentation", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Policy Documentation", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText(
      "Configure a policy profile, select the policy type, assign roles or users and device groups, then save or publish the policy.",
      { exact: true },
    ),
  ).toHaveCount(0);
  steps.push(step);
  await page.screenshot({
    path: `tests/evidence/policy-copy-live-${steps.length}.png`,
    fullPage: true,
  });
}
try {
  await page.goto(base + "/login");
  await expect(
    page
      .getByPlaceholder("Username", { exact: true })
      .or(page.getByRole("button", { name: "Create", exact: true })),
  ).toBeVisible({ timeout: 30000 });
  if (await page.getByPlaceholder("Username", { exact: true }).isVisible()) {
    await page.getByPlaceholder("Username", { exact: true }).fill(username);
    await page.getByPlaceholder("Password", { exact: true }).fill(password);
    await page.getByRole("button", { name: /^(Log in|Continue)$/ }).click();
  }
  await expect(
    page.getByRole("button", { name: "Create", exact: true }),
  ).toBeVisible({ timeout: 30000 });
  await page.goto(base + "/policy/add");
  await expect(
    page.getByRole("button", { name: "Continue", exact: true }),
  ).toBeDisabled();
  for (const [platform, subtitle, guide, tags] of [
    [
      "Android",
      "Work profile, device owner, and dedicated devices",
      "Read Android policy guide",
      ["Passcode", "Restrictions", "Applications", "Wi-Fi"],
    ],
    [
      "iOS",
      "iPhone, iPad, and Mac",
      "Read iOS and MacOS policy guide",
      ["Passcode", "Email & ActiveSync", "Certificates", "VPN"],
    ],
    [
      "Windows",
      "General policies and ADMX administrative templates",
      "Read Windows policy guide",
      ["BitLocker", "Defender", "AppLocker", "Update settings"],
    ],
  ] as const) {
    const card = page.getByRole("radio", { name: platform, exact: true });
    await expect(card.getByText(subtitle, { exact: true })).toBeVisible();
    for (const tag of tags)
      await expect(card.getByText(tag, { exact: true })).toBeVisible();
    await expect(
      card.getByRole("link", { name: guide, exact: true }),
    ).toBeVisible();
    await card.click();
    await expect(
      page.getByText("Selected: " + platform, { exact: true }),
    ).toBeVisible();
  }
  await page.getByRole("radio", { name: "Android", exact: true }).click();
  await checkChrome("Select a Platform");
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await expect(
    page.getByRole("tab", { name: "General Policies", exact: true }),
  ).toBeVisible();
  await page
    .locator(".profile-navigation")
    .getByRole("tab", { name: "Restrictions", exact: true })
    .click();
  await page
    .getByRole("switch", { name: "Restrictions Enabled", exact: true })
    .press("Space");
  await checkChrome("Configure profile");
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await expect(
    page.getByRole("radio", { name: "General Policy", exact: true }),
  ).toBeChecked();
  await expect(
    page.getByRole("radio", { name: "Corrective Policy", exact: true }),
  ).toBeVisible();
  await checkChrome("Select policy type");
  if (
    await page
      .getByRole("combobox", { name: "Select Corrective Policy", exact: true })
      .count()
  )
    await page
      .getByRole("radio", { name: "Corrective Policy", exact: true })
      .check();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await expect(
    page.getByRole("radio", { name: "Set User role(s)", exact: true }),
  ).toBeChecked();
  await expect(
    page.locator(".mantine-MultiSelect-pill").filter({ hasText: "Any" }),
  ).toBeVisible();
  await expect(
    page.getByRole("checkbox", { name: "Any", exact: true }),
  ).toBeChecked();
  await expect(page.getByText(/^Select Groups/).first()).toBeVisible();
  await page.getByRole("radio", { name: "Set User(s)", exact: true }).check();
  await expect(
    page.getByPlaceholder("Search Users", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await expect(
    page.getByText("User(s) is a required field. It cannot be empty", {
      exact: true,
    }),
  ).toBeVisible();
  await page
    .getByRole("radio", { name: "Set User role(s)", exact: true })
    .check();
  await page
    .getByRole("combobox", { name: "Set User role(s)", exact: true })
    .focus();
  await page
    .getByRole("combobox", { name: "Set User role(s)", exact: true })
    .press("ArrowDown");
  await page.getByRole("option", { name: "Any", exact: true }).click();
  await page.keyboard.press("Escape");
  await checkChrome("Assign to groups");
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  const name = page.getByRole("textbox", {
    name: "Set a name to your policy",
    exact: true,
  });
  await expect(name).toHaveAttribute(
    "placeholder",
    "Should be 1 to 30 characters long",
  );
  await expect(name).toHaveAttribute("required", "");
  await name.focus();
  await page
    .getByRole("textbox", { name: "Add a Description", exact: true })
    .focus();
  await expect(
    page.getByText("Policy name is empty. You cannot proceed.", {
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Save & Publish", exact: true }),
  ).toBeDisabled();
  await expect(
    page.getByRole("button", { name: "Save", exact: true }),
  ).toBeDisabled();
  await name.fill("Policy copy check");
  await expect(
    page.getByRole("button", { name: "Save & Publish", exact: true }),
  ).toBeEnabled();
  await checkChrome("Publish to devices");
  await page.goto(base + "/policies");
  await expect(
    page.getByText(/The policies applicable for each of the enrolled devices/),
  ).toContainText(
    "to whether you really want to apply all changes to policies.",
  );
  await page.goto(base + "/policy/add");
  await page.getByRole("radio", { name: "Windows", exact: true }).click();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await expect(
    page.getByRole("tab", { name: "Group Policies (ADMX)", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText(
      /To find more information on Windows Policies please navigate to our/,
    ),
  ).toContainText(
    "Also note that for Group Policies the search has to be done via the ADMX File Name. If you need more information please refer our",
  );
  await expect(
    page.getByRole("link", {
      name: "Windows Policy Documentation.",
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "ADMX Policy Mapping.", exact: true }),
  ).toBeVisible();
  expect(errors).toEqual([]);
  await fs.writeFile(
    "tests/evidence/policy-copy-live.json",
    JSON.stringify(
      {
        status: "passed",
        steps,
        platformCards: 3,
        windowsGuidance: true,
        policyListDescription: true,
        mutations: 0,
        errors,
      },
      null,
      2,
    ),
  );
  console.log(
    "Live Add Policy copy walk passed for steps 1–5, platform cards, Windows guidance and Policies list.",
  );
} finally {
  await browser.close();
}
