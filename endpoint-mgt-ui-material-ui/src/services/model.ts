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
export type RecordData = Record<string, unknown>;
export const record = (value: unknown): RecordData =>
  value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as RecordData)
    : {};
export const text = (value: unknown, fallback = ""): string =>
  typeof value === "string" || typeof value === "number"
    ? String(value)
    : fallback;
export const list = (value: unknown): RecordData[] =>
  Array.isArray(value) ? value.map(record) : [];
export function items(
  value: unknown,
  keys = [
    "devices",
    "list",
    "users",
    "roles",
    "policies",
    "certificates",
    "notifications",
    "notificationConfigurations",
  ],
): RecordData[] {
  if (Array.isArray(value))
    return value.map((v) => (typeof v === "string" ? { name: v } : record(v)));
  const data = record(value);
  for (const key of keys) if (Array.isArray(data[key])) return items(data[key]);
  return [];
}
export function count(value: unknown): number {
  const data = record(value);
  return Number(data.count ?? data.totalCount ?? items(value).length);
}
export const domainOf = (username: string) =>
  username.includes("@")
    ? username.slice(username.lastIndexOf("@") + 1)
    : "carbon.super";
export const safeRedirect = (path: string | null): string =>
  path &&
  path.startsWith("/endpoint-mgt") &&
  !path.startsWith("//") &&
  !/[\\\r\n]/.test(path) &&
  (path === "/endpoint-mgt" ||
    path.startsWith("/endpoint-mgt/") ||
    path.startsWith("/endpoint-mgt?"))
    ? path
    : "/endpoint-mgt";
export type Requirement = string | readonly Requirement[];
export const authorized = (
  scopes: readonly string[],
  required: readonly Requirement[],
): boolean =>
  required.every((item) =>
    typeof item === "string"
      ? scopes.includes(item)
      : item.some(
          (option) => typeof option === "string" && scopes.includes(option),
        ),
  );
export const defaultStatuses = ["ACTIVE", "INACTIVE", "CREATED", "UNREACHABLE"];
export function paginationTarget(
  filters: Record<string, string>,
  total: number,
  include = "",
  exclude = "",
) {
  const names: Record<string, string> = {
    name: "deviceName",
    user: "owner",
    type: "deviceType",
    status: "statusList",
    group: "groupId",
  };
  const paginationRequest: RecordData = { startIndex: 0, rowCount: total };
  for (const [key, value] of Object.entries(filters))
    if (value && value.toUpperCase() !== "ALL")
      paginationRequest[names[key] ?? key] =
        key === "status" ? value.split(",") : value;
  if (!paginationRequest.statusList)
    paginationRequest.statusList = defaultStatuses;
  return {
    paginationRequest,
    includeIdentifiers: include
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
    excludeIdentifiers: exclude
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
  };
}
export function deviceView(device: RecordData) {
  const enrollment = record(device.enrolmentInfo);
  const properties = list(device.properties);
  const property = (key: string) =>
    text(properties.find((p) => p.name === key)?.value);
  return {
    id: text(device.deviceIdentifier),
    type: text(device.type),
    name: text(device.name),
    owner: text(enrollment.owner),
    ownership: text(enrollment.ownership),
    status: text(enrollment.status),
    serial: property("SERIAL") || property("SERIAL_NUMBER") || "unknown",
    updated: Number(enrollment.dateOfLastUpdate ?? 0),
  };
}
