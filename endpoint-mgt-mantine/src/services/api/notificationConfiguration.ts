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
import type {
  NotificationConfiguration,
  NotificationConfigList,
  NotificationKind,
  CodeOption,
  ArchivePeriod,
} from "../platform/notificationConfiguration";
const base = "/realtime-notification-mgt/v1.0/notification-configuration";
export const listNotificationConfigurations = (
  type: NotificationKind,
  page: number,
  size: number,
  filters: Record<string, string>,
  signal?: AbortSignal,
) =>
  invoke<NotificationConfigList>(base, {
    params: { type, limit: size, offset: (page - 1) * size, ...filters },
    signal,
  });
export const saveArchiveDefaults = (
  defaultArchiveType: string,
  defaultArchiveAfter: ArchivePeriod,
) =>
  invoke(base + "/defaults", {
    method: "PUT",
    data: { defaultArchiveType, defaultArchiveAfter },
  });
export const saveNotificationConfiguration = (
  config: NotificationConfiguration,
  existing: boolean,
) =>
  invoke(base, {
    method: existing ? "PUT" : "POST",
    data: existing ? config : { notificationConfigurations: [config] },
    validateStatus: (s) => s === (existing ? 200 : 201),
  });
export const deleteNotificationConfiguration = (id: number) =>
  invoke(base + "/" + id, {
    method: "DELETE",
    validateStatus: (s) => s === 200,
  });
export const checkNotificationConfiguration = (
  deviceType: string,
  code: string,
) =>
  invoke(base + "/check", {
    params: { deviceType, code },
    validateStatus: (s) => s === 204,
  });
export const notificationCodes = (
  type: NotificationKind,
  query?: { code?: string; name?: string },
  signal?: AbortSignal,
) =>
  invoke<unknown>("/device-mgt/v1.0/device-operations", {
    params: {
      featureType: type,
      removeDeduplicateCode: type === "operation",
      ...query,
    },
    signal,
  }).then((body): CodeOption[] => {
    const nested =
      body && typeof body === "object" && "data" in body
        ? body.data
        : undefined;
    return Array.isArray(nested) ? nested : Array.isArray(body) ? body : [];
  });
export const notificationUsers = (signal?: AbortSignal) =>
  invoke<{ users: { username: string }[] }>("/device-mgt/v1.0/users/list", {
    params: { domain: "PRIMARY" },
    signal,
  });
export const notificationRoles = (signal?: AbortSignal) =>
  invoke<{ roles: string[] }>("/device-mgt/v1.0/roles", {
    params: { "user-store": "PRIMARY", limit: 100 },
    signal,
  });
