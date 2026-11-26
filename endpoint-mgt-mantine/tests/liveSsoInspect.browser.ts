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
import { chromium } from "@playwright/test";
const browser = await chromium.launch({
  headless: true,
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,
  args: ["--no-sandbox"],
});
const context = await browser.newContext({ ignoreHTTPSErrors: true });
const page = await context.newPage();
await page.goto("http://localhost:5180/endpoint-mgt/login");
await page.waitForLoadState("networkidle").catch(() => {});
console.log(
  JSON.stringify({
    url: new URL(page.url()).origin + new URL(page.url()).pathname,
    title: await page.title(),
    inputs: await page.locator("input").evaluateAll((nodes) =>
      nodes.map((node) => {
        const n = node as HTMLInputElement;
        return {
          name: n.name,
          type: n.type,
          id: n.id,
          placeholder: n.placeholder,
        };
      }),
    ),
    buttons: await page.locator("button").allTextContents(),
    headings: await page.locator("h1,h2,h3").allTextContents(),
  }),
);
await browser.close();
