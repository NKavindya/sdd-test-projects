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
import { invoke, request } from "./client";
import type { Device } from "./devices";
export interface Application {
  name: string;
  applicationIdentifier?: string;
  packageName?: string;
  version?: string;
  isSystemApp?: boolean;
  isSuspended?: boolean;
  icon?: string;
}
export interface DeviceDetails extends Device {
  enrolmentInfo: Device["enrolmentInfo"] & {
    dateOfEnrolment?: number;
    tags?: string[];
  };
  applications?: Application[];
  deviceInfo?: Device["deviceInfo"] & {
    batteryLevel?: number;
    vendor?: string;
    model?: string;
    osVersion?: string;
    agentVersion?: string;
    deviceDetailsMap?: Record<string, string>;
    accounts?: { name: string; type: string }[];
    [key: string]: unknown;
  };
}
export interface Operation {
  id: number;
  code: string;
  status: string;
  createdTimeStamp?: number;
  receivedTimeStamp?: number;
  activityId?: string;
  responses?: unknown;
  payLoad?: unknown;
  [key: string]: unknown;
}
export const devicePath = (type: string, id: string) =>
  `/device-mgt/v1.0/devices/${encodeURIComponent(type)}/${encodeURIComponent(id)}`;
export const getDevice = (type: string, id: string, signal?: AbortSignal) =>
  invoke<DeviceDetails>(devicePath(type, id), { signal });
export const getDeviceInformation = (
  type: string,
  id: string,
  signal?: AbortSignal,
) =>
  invoke<DeviceDetails["deviceInfo"]>(devicePath(type, id) + "/info", {
    signal,
  });
export interface DeviceLocation {
  latitude: number;
  longitude: number;
  updatedTime?: number;
}
export const getDeviceLocation = (
  type: string,
  id: string,
  signal?: AbortSignal,
) => invoke<DeviceLocation>(devicePath(type, id) + "/location", { signal });
export const changeDeviceStatus = (type: string, id: string, status: string) =>
  invoke(
    devicePath(type, id) +
      `/changestatus?newStatus=${encodeURIComponent(status)}`,
    { method: "PUT" },
  );
export async function getOperationLog(
  type: string,
  id: string,
  params: URLSearchParams,
  signal?: AbortSignal,
) {
  const result = await invoke<
    Operation[] | { operations: Operation[]; count: number }
  >(devicePath(type, id) + `/operations?${params}`, { signal });
  return Array.isArray(result)
    ? { operations: result, count: result.length }
    : result;
}
export const updateOperation = (
  type: string,
  id: string,
  operation: Operation,
) =>
  invoke(devicePath(type, id) + "/operation", {
    method: "PUT",
    data: {
      operationId: operation.id,
      status: "ERROR",
      operationCode: operation.code,
    },
  });
export const updateOperations = (
  type: string,
  id: string,
  operations: Operation[],
) =>
  invoke(devicePath(type, id) + "/operations/status/ERROR", {
    method: "PUT",
    data: operations.map(({ id, code }) => ({ id, code })),
  });
export interface EffectivePolicy {
  id?: number;
  profileId?: number;
  name?: string;
  policyName?: string;
  compliance?: string;
  policyType?: string;
  groups?: { name: string }[];
  roles?: string[];
  users?: string[];
}
export interface Compliance {
  status?: boolean;
  complianceData?: { status?: boolean };
  complianceFeatures?: { featureCode: string; compliance: boolean }[];
  nonComplianceFeatures?: { featureCode: string; compliance: boolean }[];
}
export const getCompliance = (type: string, id: string, signal?: AbortSignal) =>
  invoke<Compliance>(devicePath(type, id) + "/compliance-data", { signal });
export const getEffectivePolicy = (
  type: string,
  id: string,
  signal?: AbortSignal,
) =>
  invoke<EffectivePolicy | null>(devicePath(type, id) + "/effective-policy", {
    signal,
  });
export const remoteCredentials = () =>
  request<{
    data: { "default-access-token": string; "remote-session-base-url": string };
  }>("/entgra-ui-request-handler/default-credentials");
export interface HistorySnapshot {
  pathSnapshot: [number, number, number][];
}
export async function getLocationHistory(
  type: string | undefined,
  id: string,
  from: number,
  to: number,
  signal?: AbortSignal,
) {
  const base = type
    ? devicePath(type, id)
    : `/device-mgt/v1.0/devices/${encodeURIComponent(id)}`;
  return invoke<HistorySnapshot | { historySnapshot: HistorySnapshot }[]>(
    base + `/location-history?from=${from}&to=${to}&type=path`,
    { signal },
  );
}
export const getGroupHeader = (id: string, signal?: AbortSignal) =>
  invoke<{ name: string }>(
    `/device-mgt/v1.0/groups/id/${encodeURIComponent(id)}`,
    { signal },
  );

export const connectRemoteDevice = (type: string, id: string) =>
  invoke(
    `/device-mgt/v1.0/remote-session-services/connect/${encodeURIComponent(type)}/${encodeURIComponent(id)}`,
  );
