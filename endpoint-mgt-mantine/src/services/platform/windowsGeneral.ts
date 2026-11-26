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
export const windowsRetryFields = [
  {
    name: "numberOfFirstRetries",
    label: "winnumberOfFirstRetries",
    interval: false,
  },
  {
    name: "intervalForFirstSetOfRetries",
    label: "winintervalForFirstSetOfRetries",
    interval: true,
  },
  {
    name: "numberOfSecondRetries",
    label: "winnumberOfSecondRetries",
    interval: false,
  },
  {
    name: "intervalForSecondSetOfRetries",
    label: "winintervalForSecondSetOfRetries",
    interval: true,
  },
  {
    name: "numberOfRemainingScheduledRetries",
    label: "winnumberOfRemainingScheduledRetries",
    interval: false,
  },
  {
    name: "intervalForRemainingScheduledRetries",
    label: "winintervalForRemainingScheduledRetries",
    interval: true,
  },
];
export function windowsGeneralValues(entries: ConfigurationEntry[]) {
  return Object.fromEntries(
    [...windowsRetryFields.map((f) => f.name), "windowsLicense"].map((name) => [
      name,
      storedValue(entries, name, ""),
    ]),
  );
}
export function windowsGeneralPayload(values: Record<string, unknown>) {
  const output = { ...values };
  for (const f of windowsRetryFields) output[f.name] = Number(values[f.name]);
  return output;
}
