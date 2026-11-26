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
export interface CeaEntry {
  code: string;
  label: string;
  tooltip?: string;
  docLink?: string;
  required?: boolean;
  hidden?: boolean;
  supportability?: {
    support: boolean;
    infoText: string;
    defaultValue: unknown;
  };
  input?: { name: string; type: string; placeholder?: string };
  select?: {
    name: string;
    placeholder?: string;
    options: { value: string; label: string }[];
  };
  checkboxGroup?: {
    name: string;
    checkboxes: { value: string; label: string }[];
  };
  inputSwitch?: {
    name: string;
    toggle: {
      toggleOnValue: string;
      toggleOffValue: string;
      toggleOnLabel: string;
      toggleOffLabel: string;
    };
  };
}
export interface CeaServer {
  key: string;
  name: string;
  description: string;
  policyEntries: Record<string, CeaEntry[]>;
}
export interface CeaPolicy {
  isSynced?: boolean;
  synced?: boolean;
  [key: string]: unknown;
}
export type CeaValues = Record<string, unknown>;
export function flattenCea(source: unknown, target: CeaValues = {}): CeaValues {
  if (source && typeof source === "object" && !Array.isArray(source))
    for (const [key, value] of Object.entries(source)) {
      if (value && typeof value === "object" && !Array.isArray(value))
        flattenCea(value, target);
      else target[key] = value;
    }
  return target;
}
export function hydrateCea(
  server: CeaServer,
  policy?: CeaPolicy | null,
): CeaValues {
  const stored = flattenCea(policy);
  const values: CeaValues = {};
  Object.values(server.policyEntries)
    .flat()
    .forEach((entry) => {
      if (entry.supportability?.support === false)
        values[entry.code] = entry.supportability.defaultValue;
      else if (entry.inputSwitch)
        values[entry.code] =
          stored[entry.code] === entry.inputSwitch.toggle.toggleOnValue;
      else
        values[entry.code] =
          stored[entry.code] ?? (entry.checkboxGroup ? [] : "");
    });
  return values;
}
export function ceaPayload(server: CeaServer, values: CeaValues) {
  return Object.fromEntries(
    Object.entries(server.policyEntries).map(([group, entries]) => [
      group,
      {
        ...Object.fromEntries(
          entries.map((entry) => [
            entry.code,
            entry.supportability?.support === false
              ? entry.supportability.defaultValue
              : entry.inputSwitch
                ? values[entry.code]
                  ? entry.inputSwitch.toggle.toggleOnValue
                  : entry.inputSwitch.toggle.toggleOffValue
                : values[entry.code],
          ]),
        ),
        ...(group === "activeSyncServerEntries" ? { key: server.key } : {}),
      },
    ]),
  );
}
