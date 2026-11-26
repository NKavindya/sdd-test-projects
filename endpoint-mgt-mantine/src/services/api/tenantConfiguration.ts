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
export interface TenantCost {
  tenantDomain: string;
  cost: number;
}
export const tenantOptions = (signal?: AbortSignal) =>
  invoke<{ domain: string }[]>("/device-mgt-config/v1.0/tenants", { signal });
export const loadTenantCosts = async (signal?: AbortSignal) => {
  const entry = await getMetadata("PER_DEVICE_COST", signal);
  return entry?.metaValue ? (JSON.parse(entry.metaValue) as TenantCost[]) : [];
};
export const putTenantMetadata = (metaKey: string, metaValue: unknown) =>
  invoke("/device-mgt/v1.0/metadata/", {
    method: "PUT",
    data: { dataType: "STRING", metaKey, metaValue },
    validateStatus: (s) => s === 200,
  });
export const saveTenantCost = (list: TenantCost[], value: TenantCost) =>
  Promise.all([
    putTenantMetadata("PER_DEVICE_COST", JSON.stringify(list)),
    putTenantMetadata(value.tenantDomain + "_PER_DEVICE_COST", value.cost),
  ]);
export const removeTenantCost = (list: TenantCost[], value: TenantCost) =>
  Promise.all([
    putTenantMetadata("PER_DEVICE_COST", JSON.stringify(list)),
    invoke(
      "/device-mgt/v1.0/metadata/" +
        encodeURIComponent(value.tenantDomain + "_PER_DEVICE_COST"),
      { method: "DELETE", validateStatus: (s) => s === 200 },
    ),
  ]);

export interface EvaluateTenant {
  tenantDomain: string;
}
export const loadEvaluateTenants = async (signal?: AbortSignal) => {
  const entry = await getMetadata("EVALUATE_TENANTS", signal);
  return entry?.metaValue
    ? (JSON.parse(entry.metaValue) as EvaluateTenant[])
    : [];
};
export const writeEvaluateTenants = (tenants: EvaluateTenant[]) =>
  putTenantMetadata("EVALUATE_TENANTS", JSON.stringify(tenants));
