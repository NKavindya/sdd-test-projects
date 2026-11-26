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
import type { ReportCategory } from "./reportCatalogue";
export type ReportSelection = Record<string, string[]>;
export type ReportPermissionMap = Record<string, ReportSelection>;
export function permittedCatalogue(
  catalogue: ReportCategory[],
  selection: ReportSelection,
) {
  return catalogue
    .filter((c) => Object.hasOwn(selection, c.name))
    .map((c) => ({
      name: c.name,
      description: c.description,
      icon: c.icon,
      reports: c.reports
        .filter((r) => selection[c.name].includes(r.report_name))
        .map(
          ({
            report_name,
            report_url,
            report_description,
            sourceType,
            designFile,
            parameters,
            actions,
          }) => ({
            report_name,
            report_url,
            report_description,
            sourceType,
            ...(designFile !== undefined ? { designFile } : {}),
            ...(parameters !== undefined ? { parameters } : {}),
            ...(actions !== undefined ? { actions } : {}),
          }),
        ),
    }));
}
