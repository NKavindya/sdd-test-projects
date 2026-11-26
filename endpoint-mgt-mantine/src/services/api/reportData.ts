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
export interface ReportRows {
  data: Record<string, unknown>[];
  totalCount: number;
}
export const queryReport = (
  designFile: string,
  parameters: Record<string, unknown>,
  page: number,
  signal?: AbortSignal,
) =>
  invoke<ReportRows>("/device-mgt/v1.0/reports/data", {
    method: "POST",
    params: { limit: 10, offset: (page - 1) * 10 },
    data: { designFile, parameters },
    signal,
  });
