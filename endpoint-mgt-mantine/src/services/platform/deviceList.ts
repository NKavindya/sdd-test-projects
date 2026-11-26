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
import type { ConfigurationEntry } from "./configuration";
export interface DeviceInfoItem {
  definedValue: string;
  displayValue: string;
  type: string;
  index?: number;
  [key: string]: unknown;
}
export function selectedDeviceInfo(
  entries: ConfigurationEntry[],
  catalogue: DeviceInfoItem[],
): DeviceInfoItem[] {
  const stored = entries.find((e) => e.name === "deviceInfoItems");
  const parsed = stored?.value ? JSON.parse(String(stored.value)) : [];
  return parsed.length
    ? parsed
    : catalogue
        .map((item, index) => ({ ...item, index: index + 1 }))
        .filter((item) => item.type === "default");
}
export function moveDeviceInfo(
  items: DeviceInfoItem[],
  from: number,
  to: number,
) {
  const result = [...items];
  const [item] = result.splice(from, 1);
  result.splice(to, 0, item);
  return result;
}
