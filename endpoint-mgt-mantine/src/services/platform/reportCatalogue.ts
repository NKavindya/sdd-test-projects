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
export interface ReportDefinition {
  report_name: string;
  report_url: string | null;
  report_description: string;
  sourceType: "upload" | "url";
  designFile?: string;
  parameters?: unknown;
  actions?: unknown;
  [key: string]: unknown;
}
export interface ReportCategory {
  name: string;
  description: string;
  icon: string | null;
  reports: ReportDefinition[];
}
export const defaultReportCategory: ReportCategory = {
  name: "Default",
  description: "Default category for uncategorised reports.",
  icon: null,
  reports: [],
};
export function reportCatalogue(value: ReportCategory[]) {
  return value.some((c) => c.name === "Default")
    ? value
    : [{ ...defaultReportCategory, reports: [] }, ...value];
}
export const reportName = (value: string) => {
  try {
    return decodeURIComponent(
      new URL(value).pathname.split("/").at(-1) ?? "",
    ).replace(/\.rptdesign$/, "");
  } catch {
    return "";
  }
};
export const safeReportUrl = (value: string) => {
  try {
    const url = new URL(value);
    return ["https:", "http:"].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
};
export function upsertReport(
  categories: ReportCategory[],
  category: string,
  report: ReportDefinition,
) {
  return categories.map((c) => ({
    ...c,
    reports:
      c.name === category
        ? [
            ...c.reports.filter((r) => r.report_name !== report.report_name),
            report,
          ]
        : c.reports.filter((r) => r.report_name !== report.report_name),
  }));
}
export const removeReport = (categories: ReportCategory[], name: string) =>
  categories.map((c) => ({
    ...c,
    reports: c.reports.filter((r) => r.report_name !== name),
  }));
