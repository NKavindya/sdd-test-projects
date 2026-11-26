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
import { useCallback, useState } from "react";
import { useSession } from "../../../contexts/SessionContext";
import { useAsyncResource } from "../../../hooks/useAsyncResource";
import {
  loadScriptTasks,
  searchScriptTasks,
  writeTaskList,
  writeScriptTask,
} from "../../../services/api/scriptTasks";
import {
  duplicateTask,
  newScriptTask,
  type ScriptTask,
} from "../../../services/platform/tasks";
import {
  directoryFailure,
  directorySuccess,
} from "../../../components/Directory/feedback";
export function useScriptTasks() {
  const session = useSession();
  const [platform, setPlatform] = useState("android");
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(10);
  const [version, setVersion] = useState(0);
  const [edit, setEdit] = useState<ScriptTask | null | undefined>();
  const [view, setView] = useState<ScriptTask>();
  const resource = useAsyncResource(
    useCallback(
      async (signal: AbortSignal) => {
        if (search.trim()) {
          if (!session.can(["dm:metadata:search"])) return [];
          return searchScriptTasks(platform, search.trim(), signal);
        }
        if (!session.can(["dm:metadata:view"])) return [];
        return loadScriptTasks(platform, signal);
      },
      [platform, search, session],
    ),
    version,
  );
  const save = async (values: {
    name: string;
    description: string;
    taskScript: string;
  }) => {
    const tasks = resource.value ?? [];
    if (duplicateTask(tasks, values.name, edit?.id)) return "pcTaskDuplicate";
    const task = edit
      ? { ...edit, name: values.name, description: values.description }
      : newScriptTask(platform, values.name, values.description);
    try {
      await writeScriptTask(platform, tasks, task, values.taskScript);
      directorySuccess(edit ? "pcTaskUpdated" : "pcTaskAdded");
      setEdit(undefined);
      setVersion((v) => v + 1);
      return undefined;
    } catch (e) {
      directoryFailure(e, "pcTaskUpdateError");
      return "error";
    }
  };
  const remove = async (task: ScriptTask) => {
    try {
      await writeTaskList(
        platform,
        (resource.value ?? []).filter((t) => t.id !== task.id),
      );
      directorySuccess("pcTaskDeleted");
      setVersion((v) => v + 1);
    } catch (e) {
      directoryFailure(e, "pcTaskUpdateError");
    }
  };
  return {
    session,
    platform,
    setPlatform: (value: string) => {
      setPlatform(value);
      setQuery("");
      setSearch("");
      setPage(1);
    },
    query,
    setQuery: (value: string) => {
      setQuery(value);
      if (!value.trim()) setSearch("");
    },
    search: () => {
      setSearch(query);
      setPage(1);
    },
    page,
    setPage,
    size,
    setSize,
    resource,
    edit,
    setEdit,
    view,
    setView,
    save,
    remove,
  };
}
