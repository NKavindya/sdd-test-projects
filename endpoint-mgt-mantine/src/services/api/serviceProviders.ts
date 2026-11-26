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
import { invoke } from "./client";
import { getMetadata } from "./metadata";
export interface ServiceProvider {
  name: string;
  description: string;
}
export const loadServiceProviders = async (
  domain: string,
  signal?: AbortSignal,
) => {
  const entry = await getMetadata(domain + "_Service_Providers", signal);
  return entry?.metaValue
    ? (JSON.parse(entry.metaValue) as ServiceProvider[])
    : [];
};
export const writeServiceProviders = (
  domain: string,
  providers: ServiceProvider[],
) =>
  invoke("/device-mgt/v1.0/metadata", {
    method: "PUT",
    data: {
      dataType: "STRING",
      metaKey: domain + "_Service_Providers",
      metaValue: JSON.stringify(providers),
    },
  });
export function removeServiceProvider(
  providers: ServiceProvider[],
  target: ServiceProvider,
) {
  const index = providers.findIndex(
    (row) => row.name === target.name && row.description === target.description,
  );
  return providers.filter((_, i) => i !== index);
}
