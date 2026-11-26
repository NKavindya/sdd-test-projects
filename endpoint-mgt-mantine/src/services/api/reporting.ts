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
import { getMetadata, parseMetadata } from "./metadata";
export const loadReportingConfig = async (signal?: AbortSignal) =>
  parseMetadata<Record<string, unknown>>(
    await getMetadata("REPORTING_CONFIG", signal),
    {},
  );
export const saveReportingConfig = (values: Record<string, unknown>) =>
  invoke("/device-mgt/v1.0/metadata/", {
    method: "PUT",
    data: {
      dataType: "STRING",
      metaKey: "REPORTING_CONFIG",
      metaValue: JSON.stringify(values),
    },
  });

import {
  reportCatalogue,
  type ReportCategory,
} from "../platform/reportCatalogue";
export const catalogueKey = (domain: string) =>
  domain + "_birt_report_permission";
export const loadReportCatalogue = async (
  domain: string,
  signal?: AbortSignal,
) =>
  reportCatalogue(
    parseMetadata<ReportCategory[]>(
      await getMetadata(catalogueKey(domain), signal),
      [],
    ),
  );
export async function mutateReportingMetadata<T>(
  key: string,
  fallback: T,
  change: (current: T) => T,
) {
  const current = await getMetadata(key);
  const next = change(parseMetadata(current, fallback));
  await invoke("/device-mgt/v1.0/metadata/", {
    method: current ? "PUT" : "POST",
    data: { dataType: "STRING", metaKey: key, metaValue: JSON.stringify(next) },
  });
  return next;
}
export const mutateReportCatalogue = (
  domain: string,
  change: (current: ReportCategory[]) => ReportCategory[],
) =>
  mutateReportingMetadata<ReportCategory[]>(
    catalogueKey(domain),
    [],
    (current) => change(reportCatalogue(current)),
  );
export function createReportTemplate(
  source: "upload" | "url",
  file: File | undefined,
  url: string,
) {
  if (source === "upload") {
    const data = new FormData();
    if (file) data.append("file", file);
    return invoke<{ status: number }>(
      "/device-mgt/v1.0/reports/birt/template/file",
      { method: "POST", data },
    );
  }
  return invoke<{ status: number }>("/device-mgt/v1.0/reports/birt/template", {
    method: "POST",
    params: { url },
  });
}
export const deleteReportTemplate = (name: string) =>
  invoke("/device-mgt/v1.0/reports/birt/template", {
    method: "DELETE",
    data: [name + ".rptdesign"],
  });
// GAP-2: parameter and preview response DTOs are not specified; preserve them as unknown.
export const reportTemplateParameters = (signal?: AbortSignal) =>
  invoke<unknown>("/device-mgt/v1.0/reports/birt/report/params", { signal });
export const reportTemplatePreview = (name: string, signal?: AbortSignal) =>
  invoke<unknown>("/device-mgt/v1.0/reports/birt/report/preview", {
    params: { fileName: name + ".rptdesign" },
    signal,
  });

export async function reportCategoryIcon(value: string, signal?: AbortSignal) {
  const { invokeBlob, request } = await import("./client");
  const url = new URL(value, location.origin);
  const path = url.pathname.replace(/^\/api/, "");
  return path.startsWith("/device-mgt/v1.0/reports/category/icon/uploads/")
    ? invokeBlob(path, signal)
    : request<Blob>(url.href, { responseType: "blob", signal });
}

import {
  permittedCatalogue,
  type ReportPermissionMap,
  type ReportSelection,
} from "../platform/reportPermissions";
export const loadReportPermissions = async (signal?: AbortSignal) =>
  parseMetadata<ReportPermissionMap>(
    await getMetadata("report_permission_list", signal),
    {},
  );
export async function saveReportPermission(
  domain: string,
  tenant: string,
  selection: ReportSelection,
  original?: string,
) {
  const categories = await loadReportCatalogue(domain);
  const map = await mutateReportingMetadata<ReportPermissionMap>(
    "report_permission_list",
    {},
    (current) => {
      const next = { ...current };
      if (original && original !== tenant) delete next[original];
      next[tenant] = selection;
      return next;
    },
  );
  await mutateReportingMetadata(catalogueKey(tenant), [], () =>
    permittedCatalogue(categories, selection),
  );
  return map;
}
export async function removeReportPermission(tenant: string) {
  const map = await mutateReportingMetadata<ReportPermissionMap>(
    "report_permission_list",
    {},
    (current) => {
      const next = { ...current };
      delete next[tenant];
      return next;
    },
  );
  await invoke(
    "/device-mgt/v1.0/metadata/" + encodeURIComponent(catalogueKey(tenant)),
    { method: "DELETE" },
  );
  return map;
}
