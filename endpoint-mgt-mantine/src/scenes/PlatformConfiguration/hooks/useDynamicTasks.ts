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
import { useCallback, useEffect, useState } from "react";
import { useAsyncResource } from "../../../hooks/useAsyncResource";
import {
  loadDynamicTasks,
  updateDynamicTasks,
  resetDynamicTasks,
} from "../../../services/api/dynamicTasks";
import {
  hydrateDynamicTasks,
  invalidDynamicTask,
  type DynamicTask,
} from "../../../services/platform/dynamicTasks";
import {
  directoryFailure,
  directorySuccess,
} from "../../../components/Directory/feedback";
export function useDynamicTasks() {
  const [domain, setDomain] = useState("carbon.super");
  const [rows, setRows] = useState<DynamicTask[]>([]);
  const [busy, setBusy] = useState(false);
  const resource = useAsyncResource(
    useCallback(
      (signal: AbortSignal) => loadDynamicTasks(domain, signal),
      [domain],
    ),
  );
  useEffect(() => {
    setRows(
      resource.value
        ? hydrateDynamicTasks(resource.value.categorizedDynamicTasks)
        : [],
    );
    if (resource.error) directoryFailure(resource.error, "dtLoadError");
  }, [resource.value, resource.error]);
  const save = async (reset = false) => {
    if (!reset && rows.some(invalidDynamicTask)) return;
    setBusy(true);
    try {
      const result = reset
        ? await resetDynamicTasks(domain)
        : await updateDynamicTasks(domain, rows);
      setRows(hydrateDynamicTasks(result.categorizedDynamicTasks));
      directorySuccess("dtSaved");
    } catch (e) {
      directoryFailure(e, "dtUpdateError");
    } finally {
      setBusy(false);
    }
  };
  return { domain, setDomain, rows, setRows, busy, resource, save };
}
