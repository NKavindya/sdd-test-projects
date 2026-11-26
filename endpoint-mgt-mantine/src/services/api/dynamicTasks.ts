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
import {
  serializeDynamicTasks,
  type DynamicTask,
} from "../platform/dynamicTasks";
// GAP-30: the owning contract and scene name this full prefix; the UI map still flags its call-site verification.
const base =
  "/dynamic-task-mgt/v1.0/admin/dynamic-task-configurations/tenants/";
export const loadDynamicTasks = (domain: string, signal?: AbortSignal) =>
  invoke<{ categorizedDynamicTasks: DynamicTask[] }>(
    base + encodeURIComponent(domain),
    { signal },
  );
export const updateDynamicTasks = (domain: string, rows: DynamicTask[]) =>
  invoke<{ categorizedDynamicTasks: DynamicTask[] }>(
    base + encodeURIComponent(domain),
    {
      method: "PUT",
      data: serializeDynamicTasks(rows),
      validateStatus: (s) => s === 200,
    },
  );
export const resetDynamicTasks = (domain: string) =>
  invoke<{ categorizedDynamicTasks: DynamicTask[] }>(
    base + encodeURIComponent(domain) + "/reset",
    { method: "PUT", validateStatus: (s) => s === 200 },
  );
