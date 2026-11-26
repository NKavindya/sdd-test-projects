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
import type { DeviceGroup } from "../groups/types";
import type { Device, DeviceList, DeviceQuery } from "./devices";
import type { Policy } from "../policies/types";
const base = "/device-mgt/v1.0/groups";
export const groupHierarchy = (
  admin: boolean,
  mode: "grid" | "tree",
  signal?: AbortSignal,
) =>
  invoke<GroupHierarchyResponse>(
    `/device-mgt/v1.0/${admin ? "admin/" : ""}groups/hierarchy`,
    {
      params:
        mode === "grid"
          ? { offset: 0, limit: 100, includeDeviceCount: true }
          : { depth: 99, offset: 0, limit: 99 },
      signal,
    },
  ).then(bindGroupHierarchy);
export const getGroup = (id: number, signal?: AbortSignal) =>
  invoke<DeviceGroup>(base + "/id/" + id, {
    params: { allowed: true },
    signal,
  });
export const getGroupRoles = (id: number, signal?: AbortSignal) =>
  invoke<string[] | { roles: string[] }>(base + "/id/" + id + "/roles", {
    signal,
  }).then((v) => (Array.isArray(v) ? v : v.roles));
export const getGroupCount = (id: number, signal?: AbortSignal) =>
  invoke<number | { count: number }>(base + "/id/" + id + "/devices/count", {
    signal,
  }).then((v) => (typeof v === "number" ? v : v.count));
export const groupRoleOptions = (signal?: AbortSignal) =>
  invoke<{ roles: string[] }>("/device-mgt/v1.0/roles", { signal });
export const createGroup = (data: {
  name: string;
  description: string;
  owner: string;
  parentGroupId?: number;
  roles: string[];
}) =>
  invoke<number>(base + "/roles/share", {
    method: "POST",
    data,
    validateStatus: (s) => s === 201,
  });
export const updateGroup = (id: number, data: Partial<DeviceGroup>) =>
  invoke(base + "/id/" + id, {
    method: "PUT",
    data,
    validateStatus: (s) => s === 200,
  });
export const deleteGroup = (id: number) =>
  invoke(base + "/id/" + id, {
    method: "DELETE",
    validateStatus: (s) => s === 200,
  });
export const shareGroup = (group: DeviceGroup, roles: string[]) =>
  invoke(base + "/id/" + group.id + "/share", {
    method: "POST",
    data: { group, roles },
    validateStatus: (s) => s === 200,
  });
export const groupDevices = (
  id: number,
  query: DeviceQuery,
  signal?: AbortSignal,
) =>
  invoke<DeviceList>(base + "/id/" + id + "/devices", {
    params: {
      offset: (query.page - 1) * query.size,
      limit: query.size,
      ...query.filters,
    },
    signal,
  });
export const changeGroupDevices = (
  id: number,
  devices: Device[],
  remove: boolean,
) =>
  invoke(base + "/id/" + id + "/devices/" + (remove ? "remove" : "add"), {
    method: "POST",
    data: devices.map((d) => ({ type: d.type, id: d.deviceIdentifier })),
    validateStatus: (s) => s === 200,
  });
export const groupPolicies = (id: number, page: number, signal?: AbortSignal) =>
  invoke<{ policies: Policy[]; count: number }>(
    "/device-mgt/v1.0/policies/list",
    { params: { groupId: id, offset: (page - 1) * 10, limit: 10 }, signal },
  );

export interface GroupDeviceTypes {
  hasAndroid: boolean;
  hasIos: boolean;
  hasWindows: boolean;
}
export const groupDeviceTypes = (ids: string[], signal?: AbortSignal) =>
  invoke<GroupDeviceTypes>("/device-mgt/v1.0/groups/device-types", {
    method: "POST",
    data: ids,
    signal,
  });
