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
export type NotificationKind = "operation" | "task";
export type ArchiveUnit = "days" | "weeks" | "months" | "years";
export interface ArchivePeriod {
  value: number;
  unit: ArchiveUnit;
}
export interface NotificationConfiguration {
  id: number;
  name: string;
  description: string;
  type: NotificationKind;
  code: string;
  deviceType: string;
  enabled: boolean;
  recipients: { roles: string[]; users: string[] };
  configuredBy: { user: string; lastModifiedAt: string };
  notificationSettings: {
    criticalCriteriaOnly: { status: boolean; criticalCriteria: string[] };
    batchNotifications: { enabled: boolean; includeDeviceListInBatch: boolean };
    archiveType: string;
    archiveAfter: ArchivePeriod | null;
    notificationTriggerPoints: string[];
  };
}
export interface NotificationConfigList {
  notificationConfigurations: NotificationConfiguration[];
  totalCount?: number;
  defaultArchiveType?: string;
  defaultArchiveAfter?: ArchivePeriod;
}
export interface CodeOption {
  operationCode: string;
  name: string;
  description: string;
  deviceType?: string;
}
export const archiveMax = (unit: string) =>
  ({ days: 7, weeks: 4, months: 12, years: 3 })[unit] ?? 12;
export interface NotificationDraft {
  deviceType: string;
  enabled: boolean;
  code: string;
  name: string;
  description: string;
  users: string[];
  roles: string[];
  critical: boolean;
  criteria: string[];
  batch: boolean;
  includeDeviceList: boolean;
  customArchive: boolean;
  archiveType: string;
  archiveValue: number | string;
  archiveUnit: string;
  triggers: string[];
}
export function notificationDraft(
  existing?: NotificationConfiguration,
): NotificationDraft {
  const settings = existing?.notificationSettings;
  return {
    deviceType: existing?.deviceType ?? "",
    enabled: existing?.enabled ?? true,
    code: existing?.code ?? "",
    name: existing?.name ?? "",
    description: existing?.description ?? "",
    users: existing?.recipients.users ?? [],
    roles: existing?.recipients.roles ?? [],
    critical: settings?.criticalCriteriaOnly?.status ?? false,
    criteria: settings?.criticalCriteriaOnly?.criticalCriteria ?? [],
    batch: settings?.batchNotifications?.enabled ?? false,
    includeDeviceList:
      settings?.batchNotifications?.includeDeviceListInBatch ?? false,
    customArchive: !!(settings?.archiveType || settings?.archiveAfter),
    archiveType: settings?.archiveType ?? "",
    archiveValue: settings?.archiveAfter?.value ?? "",
    archiveUnit: settings?.archiveAfter?.unit ?? "",
    triggers: settings?.notificationTriggerPoints ?? [],
  };
}
export function notificationConfigPayload(
  values: NotificationDraft,
  type: NotificationKind,
  user: string,
  id = 0,
  now = new Date().toISOString(),
): NotificationConfiguration {
  return {
    id,
    name: values.name,
    description: values.description,
    type,
    code: values.code,
    deviceType: values.deviceType,
    enabled: values.enabled,
    recipients: { roles: values.roles, users: values.users },
    configuredBy: { user, lastModifiedAt: now },
    notificationSettings: {
      criticalCriteriaOnly: {
        status: values.critical,
        criticalCriteria: values.criteria,
      },
      batchNotifications: {
        enabled: values.batch,
        includeDeviceListInBatch: values.includeDeviceList,
      },
      archiveType: values.customArchive ? values.archiveType : "",
      archiveAfter:
        values.customArchive && values.archiveValue && values.archiveUnit
          ? {
              value: Number(values.archiveValue),
              unit: values.archiveUnit as ArchiveUnit,
            }
          : null,
      notificationTriggerPoints: type === "task" ? [] : values.triggers,
    },
  };
}
