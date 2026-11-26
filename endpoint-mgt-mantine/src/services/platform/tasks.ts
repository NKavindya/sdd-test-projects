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
export interface ScriptTask {
  id: string;
  name: string;
  description: string;
  deviceType: string;
  scriptRef: string;
}
export function parseTasks(source: string, platform: string): ScriptTask[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(source);
  } catch {
    try {
      parsed = JSON.parse("[" + source.replace(/}\s*{/g, "},{") + "]");
    } catch {
      return [];
    }
  }
  const items = Array.isArray(parsed) ? parsed : [parsed];
  return items
    .filter((v): v is Record<string, unknown> => !!v && typeof v === "object")
    .map((v, index) => ({
      id: String(v.id ?? v.scriptRef ?? "task_" + index),
      name: String(v.name ?? ""),
      description: String(v.description ?? ""),
      deviceType: String(v.deviceType ?? platform).toLowerCase(),
      scriptRef: String(v.scriptRef ?? ""),
    }));
}
export const taskListKey = (platform: string) =>
  platform.toUpperCase() + "_EXEC_SCRIPT";
export function newScriptTask(
  platform: string,
  name: string,
  description: string,
  id = String(Date.now()),
): ScriptTask {
  return {
    id,
    name,
    description,
    deviceType: platform.toLowerCase(),
    scriptRef: platform.toUpperCase() + "_SCRIPT_TASK_" + id,
  };
}
export const duplicateTask = (tasks: ScriptTask[], name: string, id?: string) =>
  tasks.some(
    (task) =>
      task.id !== id &&
      task.name.trim().toLowerCase() === name.trim().toLowerCase(),
  );
