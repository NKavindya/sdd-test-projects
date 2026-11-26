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
import { storedValue, type ConfigurationEntry } from "./configuration";
export type Esa = Record<string, unknown>;
export function enterpriseValues(entries: ConfigurationEntry[]) {
  let esa: Esa = {};
  const stored = storedValue(entries, "esa", null);
  try {
    const parsed = typeof stored === "string" ? JSON.parse(stored) : stored;
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed))
      esa = parsed;
  } catch {
    /* Unparsable ESA means unconfigured. */
  }
  return {
    esa,
    enterpriseId: String(storedValue(entries, "enterpriseId", "")),
    accountType: String(
      storedValue(entries, "androidEnterpriseAccountType", "play"),
    ),
  };
}
export const workSignupBody = (
  callbackURL: string,
  accountType: string,
  adminEmail: string,
  domains: string[],
) => ({
  callbackURL,
  ...(accountType === "work"
    ? {
        ...(adminEmail.trim() ? { adminEmail: adminEmail.trim() } : {}),
        ...(domains.map((s) => s.trim()).filter(Boolean).length
          ? {
              allowedDomains: domains
                .map((s) => s.trim())
                .filter(Boolean)
                .join(","),
            }
          : {}),
      }
    : {}),
});
export function safeEnterpriseUrl(value: string) {
  try {
    const url = new URL(value);
    return ["http:", "https:"].includes(url.protocol) ? url.href : undefined;
  } catch {
    return undefined;
  }
}
