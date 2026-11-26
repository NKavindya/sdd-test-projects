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
  loadTenantCosts,
  saveTenantCost,
  removeTenantCost,
  type TenantCost,
} from "../../../services/api/tenantConfiguration";
import {
  directoryFailure,
  directorySuccess,
} from "../../../components/Directory/feedback";
export function useBillingConfiguration() {
  const [version, setVersion] = useState(0);
  const [edit, setEdit] = useState<TenantCost | null | undefined>();
  const [page, setPage] = useState(1);
  const resource = useAsyncResource(
    useCallback((signal: AbortSignal) => loadTenantCosts(signal), []),
    version,
  );
  useEffect(() => {
    if (resource.error) directoryFailure(resource.error, "bcLoadError");
  }, [resource.error]);
  const save = async (value: TenantCost) => {
    const editing = !!edit;
    const list = editing
      ? (resource.value ?? []).map((row) =>
          row.tenantDomain === edit?.tenantDomain ? value : row,
        )
      : [...(resource.value ?? []), value];
    try {
      await saveTenantCost(list, value);
      directorySuccess(editing ? "bcUpdated" : "bcAdded");
      setEdit(undefined);
      setVersion((v) => v + 1);
    } catch (e) {
      directoryFailure(e, editing ? "bcUpdateError" : "bcAddError");
    }
  };
  const remove = async (value: TenantCost) => {
    try {
      await removeTenantCost(
        (resource.value ?? []).filter(
          (row) => row.tenantDomain !== value.tenantDomain,
        ),
        value,
      );
      directorySuccess("bcDeleted");
      setVersion((v) => v + 1);
    } catch (e) {
      directoryFailure(e, "bcDeleteError");
    }
  };
  return { resource, edit, setEdit, page, setPage, save, remove };
}
