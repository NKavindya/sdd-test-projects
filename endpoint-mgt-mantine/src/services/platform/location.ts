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
export interface LocationPublishing {
  isTrackerEnabled: boolean;
  isLocationPublishingEnabled: string;
  traccarServer: string;
  traccarLocationPublishUri: string;
  traccarUsername: string;
  traccarPassword: string;
}
export function locationValues(
  entries: ConfigurationEntry[],
): LocationPublishing {
  const defaults = {
    isTrackerEnabled: false,
    isLocationPublishingEnabled: "false",
    traccarServer: "",
    traccarLocationPublishUri: "",
    traccarUsername: "",
    traccarPassword: "",
  };
  const stored = storedValue(entries, "locationPublishing", "");
  if (!stored) return defaults;
  const parsed = JSON.parse(String(stored));
  return {
    ...defaults,
    ...parsed,
    isTrackerEnabled: parsed.isTrackerEnabled === true,
    isLocationPublishingEnabled: String(
      parsed.isLocationPublishingEnabled ?? "false",
    ),
  };
}
export const locationPayload = (values: LocationPublishing) => ({
  locationPublishing: JSON.stringify(values),
});
