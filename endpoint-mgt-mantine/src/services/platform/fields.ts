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
export interface ConfigurationField {
  name: string;
  label: string;
  kind: "text" | "password" | "select" | "checkbox";
  defaultValue: unknown;
  tooltip?: string;
  requiredMessage?: string;
  section?: string;
  description?: string;
  pattern?: string;
  patternMessage?: string;
  placeholder?: string;
  checkboxLabel?: string;
  options?: { value: string; label: string }[];
}
export function hydrateConfigurationFields(
  entries: ConfigurationEntry[],
  fields: ConfigurationField[],
) {
  return Object.fromEntries(
    fields.map((field) => {
      const entry = entries.find((e) => e.name === field.name);
      return [field.name, entry ? entry.value : field.defaultValue];
    }),
  );
}
