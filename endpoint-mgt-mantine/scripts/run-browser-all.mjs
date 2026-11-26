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
import { spawnSync } from "node:child_process";
const suites = [
  "foundation",
  "devices",
  "singleDevice",
  "enrollment",
  "policies",
  "directory",
  "groups",
  "certificatesNotifications",
  "geo",
  "platform",
  "cea",
  "notificationConfiguration",
  "tenantConfiguration",
  "androidConfiguration",
  "androidEnterprise",
  "zeroTouch",
  "iosConfiguration",
  "windowsConfiguration",
  "firmwareConfiguration",
  "geoAlert",
  "reportingConfiguration",
  "reportsBilling",
  "analytics",
];
for (const suite of suites) {
  console.log("Browser suite: " + suite);
  const result = spawnSync(
    process.execPath,
    ["--enable-source-maps", "scripts/run-browser.mjs", suite],
    { stdio: "inherit", env: process.env },
  );
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}
console.log("All " + suites.length + " browser suites passed.");
