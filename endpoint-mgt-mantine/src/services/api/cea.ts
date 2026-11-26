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
import { invoke, ApiError } from "./client";
import {
  ceaPayload,
  type CeaServer,
  type CeaValues,
  type CeaPolicy,
} from "../platform/cea";
const base = "/cea-mgt/v1.0/admin/cea-policies";
export const ceaDefinition = (signal?: AbortSignal) =>
  invoke<{ serverUIConfigurations: CeaServer[] }>(base + "/ui", { signal });
export const getCeaPolicy = async (signal?: AbortSignal) => {
  try {
    return await invoke<CeaPolicy>(base, { signal });
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) return null;
    throw e;
  }
};
export const writeCeaPolicy = (
  server: CeaServer,
  values: CeaValues,
  exists: boolean,
) =>
  invoke<CeaPolicy>(base, {
    method: exists ? "PUT" : "POST",
    data: ceaPayload(server, values),
    validateStatus: (status) => status === 201,
  });
export const syncCea = () => invoke(base + "/sync-now");
export const deleteCea = () =>
  invoke(base, {
    method: "DELETE",
    validateStatus: (status) => status === 200,
  });
