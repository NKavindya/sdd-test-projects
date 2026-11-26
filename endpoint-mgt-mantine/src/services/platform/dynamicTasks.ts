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
export interface DynamicTask {
  categoryCode: string;
  name: string;
  enable: boolean;
  frequency: number | string;
  deviceTypes: string[];
  operationCodes: { operationCode: string; [key: string]: unknown }[];
  configurableDeviceTypes: string[];
  [key: string]: unknown;
}
export const hydrateDynamicTasks = (rows: DynamicTask[]) =>
  rows.map((row) => ({ ...row, frequency: Number(row.frequency) / 60000 }));
export const serializeDynamicTasks = (rows: DynamicTask[]) => ({
  categorizedDynamicTasks: rows.map((row) => ({
    ...row,
    frequency: Number(row.frequency) * 60000,
  })),
});
export const invalidDynamicTask = (row: DynamicTask) =>
  !row.deviceTypes.length || row.frequency === "" || Number(row.frequency) <= 0;
