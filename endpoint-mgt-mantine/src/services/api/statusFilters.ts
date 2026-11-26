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
const base = "/device-mgt/v1.0/device-status-filters/";
export const getStatusFilter = (signal?: AbortSignal) =>
  invoke<boolean>(base + "device-status-check", { signal });
export const getAllowedStatuses = (platform: string, signal?: AbortSignal) =>
  invoke<string[]>(base + platform, { signal });
export const setStatusFilter = (isEnabled: boolean) =>
  invoke(base + "device-status-check", {
    method: "PUT",
    params: { isEnabled },
  });
export const setAllowedStatuses = (platform: string, statuses: string[]) => {
  const query = new URLSearchParams();
  statuses.forEach((s) => query.append("deviceStatus", s));
  return invoke(base + platform + (query.size ? "?" + query : ""), {
    method: "PUT",
  });
};
export const resetStatusFilters = () =>
  invoke(base + "default", { method: "PUT" });
