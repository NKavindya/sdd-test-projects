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
export function androidGeneralValues(entries: ConfigurationEntry[]) {
  return {
    notifierType: String(storedValue(entries, "notifierType", "1")),
    notifierFrequency: entries.some((e) => e.name === "notifierFrequency")
      ? String(Number(storedValue(entries, "notifierFrequency", 0)) / 1000)
      : "60",
    fcmAPIKey: String(storedValue(entries, "fcmAPIKey", "")),
    androidEula: String(storedValue(entries, "androidEula", "")),
    isContinuousLocationEnabled:
      storedValue(entries, "isContinuousLocationEnabled", false) === true,
    locationPublishFrequency: String(
      storedValue(entries, "locationPublishFrequency", "3"),
    ),
    isFirewallEnabled:
      storedValue(entries, "isFirewallEnabled", false) === true,
  };
}
export const androidGeneralPayload = (
  values: ReturnType<typeof androidGeneralValues>,
) => ({
  ...values,
  notifierFrequency: values.notifierFrequency
    ? String(Number(values.notifierFrequency) * 1000)
    : "",
});
