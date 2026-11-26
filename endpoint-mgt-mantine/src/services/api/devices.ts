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
import type { Feature } from "./types";
import {
  bindGroupHierarchy,
  type GroupHierarchyResponse,
} from "../groups/hierarchy";
import { invoke } from "./client";
export interface Device {
  name: string;
  type: string;
  deviceIdentifier: string;
  enrolmentInfo: {
    owner: string;
    ownership: string;
    status: string;
    dateOfLastUpdate?: number;
    lastUpdatedDate?: number;
  };
  deviceInfo?: {
    serial?: string;
    serialNumber?: string;
    SERIAL?: string;
    deviceDetailsMap?: Record<string, string>;
  };
  properties?: { name: string; value: string }[];
}
export interface DeviceList {
  devices: Device[];
  count: number;
}
export interface DeviceFilters {
  statuses?: string[];
  types?: string[];
  deviceTypes?: string[];
  ownerships?: string[];
}
export interface SearchCondition {
  state: "AND" | "OR";
  key: string;
  operator: string;
  value: string;
  location?: string;
}
export interface DeviceQuery {
  filters: Record<string, string>;
  conditions?: SearchCondition[];
  page: number;
  size: number;
}
export interface Group {
  id: number;
  name: string;
  children?: Group[];
}
export interface DeviceInfoField {
  definedValue: string;
  displayValue: string;
  type: string;
}
export const DEFAULT_STATUSES = [
  "ACTIVE",
  "INACTIVE",
  "CREATED",
  "UNREACHABLE",
];
export const deviceKey = (device: Device) =>
  JSON.stringify([
    device.deviceIdentifier,
    device.enrolmentInfo.owner,
    device.enrolmentInfo.ownership,
  ]);
export async function listDevices(query: DeviceQuery, signal?: AbortSignal) {
  const params = new URLSearchParams({
    offset: String((query.page - 1) * query.size),
    limit: String(query.size),
  });
  if (query.conditions)
    return invoke<DeviceList>(
      `/device-mgt/v1.0/devices/search-devices?${params}`,
      { method: "POST", data: { conditions: query.conditions }, signal },
    );
  params.set("requireDeviceInfo", "true");
  for (const [key, value] of Object.entries(query.filters))
    if (value && value !== "ALL") params.append(key, value);
  if (!query.filters.status)
    for (const status of DEFAULT_STATUSES) params.append("status", status);
  return invoke<DeviceList>(`/device-mgt/v1.0/devices?${params}`, { signal });
}
export const loadDeviceFilters = () =>
  invoke<DeviceFilters>("/device-mgt/v1.0/devices/filters");
export const loadDeviceConfiguration = () =>
  invoke<{ configuration: { name: string; value: string }[] }>(
    "/device-mgt/v1.0/configuration",
  );
export const renameDevice = (device: Device, name: string) =>
  invoke(
    `/device-mgt/v1.0/devices/type/${encodeURIComponent(device.type)}/id/${encodeURIComponent(device.deviceIdentifier)}/rename`,
    { method: "POST", data: { name: name.trim() } },
  );
export function disenrollDevices(devices: Device[]) {
  const deviceTypeWithDeviceIds: Record<string, string[]> = {};
  for (const device of devices)
    (deviceTypeWithDeviceIds[device.type] ??= []).push(device.deviceIdentifier);
  return invoke("/device-mgt/v1.0/devices/disenroll", {
    method: "PUT",
    data: { deviceTypeWithDeviceIds },
  });
}
export const removeDevice = (device: Device) =>
  invoke(
    `/device-mgt/v1.0/devices/type/${encodeURIComponent(device.type)}/id/${encodeURIComponent(device.deviceIdentifier)}`,
    { method: "DELETE" },
  );
export const loadGroups = (admin: boolean, depth = 3, limit = 100) =>
  invoke<GroupHierarchyResponse>(
    `/device-mgt/v1.0/${admin ? "admin/" : ""}groups/hierarchy?depth=${depth}&offset=0&limit=${limit}`,
  ).then(bindGroupHierarchy);
export const assignGroups = (device: Device, groups: number[]) =>
  invoke("/device-mgt/v1.0/groups/device/assign", {
    method: "POST",
    data: {
      deviceIdentifier: { id: device.deviceIdentifier, type: device.type },
      deviceGroupIds: groups,
    },
  });
export const addDevicesToGroup = (devices: Device[], groupId: number) =>
  invoke(`/device-mgt/v1.0/groups/id/${groupId}/devices/add`, {
    method: "POST",
    data: devices.map((device) => ({
      id: device.deviceIdentifier,
      type: device.type,
    })),
  });
export const loadDeviceOperations = (type: string) =>
  invoke<Feature[]>(
    `/device-mgt/v1.0/devices/device-type/${encodeURIComponent(type)}/features`,
  );
export const loadTags = () =>
  invoke<{ name: string }[]>("/device-mgt/v1.0/tags");
export const mapTags = (devices: Device[], tags: string[], remove = false) =>
  invoke("/device-mgt/v1.0/tags/mapping", {
    method: remove ? "DELETE" : "POST",
    data: {
      deviceType: devices[0].type,
      deviceIdentifiers: devices.map((device) => device.deviceIdentifier),
      tags,
    },
  });
export const loadOwners = () =>
  invoke<{ users: { username: string }[]; count: number }>(
    "/device-mgt/v1.0/users/list?offset=0&limit=100",
  );
export const updateEnrollmentOwner = (devices: Device[], owner: string) =>
  invoke<string>("/device-mgt/v1.0/admin/devices/device-owner", {
    method: "PUT",
    params: { owner },
    data: [...new Set(devices.map((device) => device.deviceIdentifier))],
  });
export function operationPagination(
  filters: Record<string, string>,
  count: number,
) {
  const mapping: Record<string, string> = {
    name: "deviceName",
    user: "owner",
    type: "deviceType",
    status: "statusList",
    groupId: "groupId",
  };
  const pagination: Record<string, unknown> = {
    startIndex: 0,
    rowCount: count,
  };
  for (const [key, value] of Object.entries(filters)) {
    if (value && value !== "ALL")
      pagination[mapping[key] ?? key] = key === "status" ? [value] : value;
  }
  if (!pagination.statusList) pagination.statusList = DEFAULT_STATUSES;
  return pagination;
}

export function buildOperationTarget(
  devices: Device[],
  selection: {
    mode: "All" | "Custom";
    include: string[];
    exclude: string[];
  } | null,
  filters: Record<string, string>,
  count: number,
) {
  return selection
    ? {
        paginationRequest: operationPagination(filters, count),
        includeIdentifiers:
          selection.mode === "Custom" ? selection.include : [],
        excludeIdentifiers:
          selection.mode === "Custom" ? selection.exclude : [],
      }
    : { deviceIDs: devices.map((device) => device.deviceIdentifier) };
}

export const loadOperationCatalogue = () =>
  invoke<Feature[]>("/device-mgt/v1.0/device-operations");

export const permanentlyDeleteDevices = (devices: Device[]) =>
  invoke("/device-mgt/v1.0/admin/devices/permanent-delete", {
    method: "PUT",
    data: devices.map((device) => device.deviceIdentifier),
  });
