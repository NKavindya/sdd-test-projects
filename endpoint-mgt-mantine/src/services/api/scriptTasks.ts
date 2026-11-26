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
import { getMetadata, type MetadataEntry } from "./metadata";
import { parseTasks, taskListKey, type ScriptTask } from "../platform/tasks";
export const loadScriptTasks = async (
  platform: string,
  signal?: AbortSignal,
) => {
  const entry = await getMetadata(taskListKey(platform), signal);
  return entry ? parseTasks(entry.metaValue, platform) : [];
};
export const searchScriptTasks = async (
  platform: string,
  value: string,
  signal?: AbortSignal,
) => {
  const result = await invoke<{ metadataList: MetadataEntry[] }>(
    "/device-mgt/v1.0/metadata/search/" + taskListKey(platform),
    { params: { jsonKey: "name", value }, signal },
  );
  return result.metadataList.flatMap((entry) =>
    parseTasks(entry.metaValue, platform),
  );
};
export const writeTaskMetadata = (metaKey: string, metaValue: string) =>
  invoke("/device-mgt/v1.0/metadata/", {
    method: "PUT",
    data: { dataType: "STRING", metaKey, metaValue },
  });
export const writeTaskList = (platform: string, tasks: ScriptTask[]) =>
  writeTaskMetadata(taskListKey(platform), JSON.stringify(tasks));
export async function writeScriptTask(
  platform: string,
  tasks: ScriptTask[],
  task: ScriptTask,
  script: string,
) {
  await writeTaskMetadata(task.scriptRef, script);
  await writeTaskList(platform, [
    ...tasks.filter((t) => t.id !== task.id),
    task,
  ]);
}
