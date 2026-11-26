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
import {
  bindGroupHierarchy,
  type GroupHierarchyResponse,
} from "../groups/hierarchy";
import type { DeviceList } from "./devices";
export const analyticsGroups = (signal?: AbortSignal) =>
  invoke<GroupHierarchyResponse>("/device-mgt/v1.0/groups/hierarchy", {
    params: { depth: 99, offset: 0, limit: 100 },
    signal,
  }).then(bindGroupHierarchy);
export const reportFilters = (signal?: AbortSignal) =>
  invoke<unknown>("/device-mgt/v1.0/reports/filters", { signal });
export const findDeviceNames = (name: string, signal?: AbortSignal) =>
  invoke<DeviceList>("/device-mgt/v1.0/devices", {
    params: { name, limit: 10, offset: 0 },
    signal,
  }).then((v) => v.devices.map((d) => d.name));
