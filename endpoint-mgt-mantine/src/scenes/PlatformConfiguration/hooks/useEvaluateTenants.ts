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
  loadEvaluateTenants,
  writeEvaluateTenants,
  type EvaluateTenant,
} from "../../../services/api/tenantConfiguration";
import {
  directoryFailure,
  directorySuccess,
} from "../../../components/Directory/feedback";
export function useEvaluateTenants() {
  const [version, setVersion] = useState(0);
  const [opened, setOpened] = useState(false);
  const [page, setPage] = useState(1);
  const resource = useAsyncResource(
    useCallback((signal: AbortSignal) => loadEvaluateTenants(signal), []),
    version,
  );
  useEffect(() => {
    if (resource.error) directoryFailure(resource.error, "evLoadError");
  }, [resource.error]);
  const save = async (rows: EvaluateTenant[], remove = false) => {
    try {
      await writeEvaluateTenants(rows);
      directorySuccess(remove ? "evDeleted" : "evAdded");
      setOpened(false);
      setVersion((v) => v + 1);
    } catch (e) {
      directoryFailure(e, remove ? "evDeleteError" : "evAddError");
    }
  };
  return {
    resource,
    opened,
    setOpened,
    page,
    setPage,
    add: (row: EvaluateTenant) => save([...(resource.value ?? []), row]),
    remove: (row: EvaluateTenant) =>
      save(
        (resource.value ?? []).filter(
          (item) => item.tenantDomain !== row.tenantDomain,
        ),
        true,
      ),
  };
}
