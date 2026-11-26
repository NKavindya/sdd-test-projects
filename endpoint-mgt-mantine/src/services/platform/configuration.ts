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
export interface ConfigurationEntry {
  name: string;
  value: unknown;
  [key: string]: unknown;
}
export type PlatformGroup =
  "general-config" | "android" | "ios" | "windows" | "alerting-config";
export function mergeConfiguration(
  current: ConfigurationEntry[],
  values: Record<string, unknown>,
): ConfigurationEntry[] {
  let merged = current.map((e) => ({ ...e }));
  for (const [name, value] of Object.entries(values)) {
    const keep =
      typeof value === "boolean" ||
      (value !== undefined && value !== null && value !== "" && value !== 0);
    const index = merged.findIndex((e) => e.name === name);
    if (!keep) {
      merged = merged.filter((e) => e.name !== name);
    } else if (index >= 0) merged[index] = { ...merged[index], value };
    else merged.push({ name, value });
  }
  return merged;
}
export const storedValue = (
  entries: ConfigurationEntry[],
  name: string,
  fallback: unknown,
) => {
  const entry = entries.find((e) => e.name === name);
  return entry ? entry.value : fallback;
};
export const generalValues = (entries: ConfigurationEntry[]) => ({
  notifierFrequency: entries.some((e) => e.name === "notifierFrequency")
    ? String(Number(storedValue(entries, "notifierFrequency", 0)) / 1000)
    : "",
  isEventPublishingEnabled: String(
    storedValue(entries, "isEventPublishingEnabled", "false"),
  ),
});
export const generalPayload = (values: {
  notifierFrequency: string;
  isEventPublishingEnabled: string;
}) => ({
  notifierFrequency: Number(values.notifierFrequency) * 1000,
  isEventPublishingEnabled: values.isEventPublishingEnabled,
});
