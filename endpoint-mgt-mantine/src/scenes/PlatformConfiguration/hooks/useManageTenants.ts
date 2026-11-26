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
import { useSession } from "../../../contexts/SessionContext";
import { tenantOptions } from "../../../services/api/tenantConfiguration";
import { deleteTenant } from "../../../services/api/manageTenants";
import {
  directoryFailure,
  directorySuccess,
} from "../../../components/Directory/feedback";
export function useManageTenants() {
  const session = useSession();
  const [revision, setRevision] = useState(0);
  const resource = useAsyncResource(useCallback(tenantOptions, []), revision);
  const [selected, setSelected] = useState<string>();
  const [deleteArtifacts, setDeleteArtifacts] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (resource.error) directoryFailure(resource.error, "rpTenantsError");
  }, [resource.error]);
  const remove = async (domain: string) => {
    setBusy(true);
    try {
      await deleteTenant(domain, deleteArtifacts);
      directorySuccess("mtDeleted");
      setRevision((v) => v + 1);
      setSelected(undefined);
    } catch (e) {
      directoryFailure(e, "mtDeleteError");
    } finally {
      setBusy(false);
    }
  };
  return {
    ...resource,
    rows: (resource.value ?? []).filter((t) => t.domain !== "carbon.super"),
    selected,
    setSelected,
    deleteArtifacts,
    setDeleteArtifacts,
    busy,
    remove,
    canRemove: session.can(["um:admin:tenants:remove"]),
  };
}
