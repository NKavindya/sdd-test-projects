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
import { useEffect, useState } from "react";
import { useSession } from "../../../contexts/SessionContext";
import { useReportCatalogue } from "./useReportCatalogue";
import { tenantOptions } from "../../../services/api/tenantConfiguration";
import {
  loadReportPermissions,
  saveReportPermission,
  removeReportPermission,
} from "../../../services/api/reporting";
import type {
  ReportPermissionMap,
  ReportSelection,
} from "../../../services/platform/reportPermissions";
import {
  directoryFailure,
  directorySuccess,
} from "../../../components/Directory/feedback";
export function useReportPermissions() {
  const session = useSession();
  const catalogue = useReportCatalogue("rcLoadError");
  const [tenants, setTenants] = useState<string[]>([]);
  const [permissions, setPermissions] = useState<ReportPermissionMap>({});
  const [edit, setEdit] = useState<string | null>();
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    void tenantOptions(controller.signal)
      .then((rows) => {
        if (!controller.signal.aborted) setTenants(rows.map((r) => r.domain));
      })
      .catch((e) => {
        if (!controller.signal.aborted) directoryFailure(e, "rpTenantsError");
      });
    void loadReportPermissions(controller.signal)
      .then((v) => {
        if (!controller.signal.aborted) setPermissions(v);
      })
      .catch((e) => {
        if (!controller.signal.aborted) directoryFailure(e, "rpLoadError");
      });
    return () => controller.abort();
  }, []);
  const save = async (tenant: string, selection: ReportSelection) => {
    setBusy(true);
    try {
      setPermissions(
        await saveReportPermission(
          session.domain,
          tenant,
          selection,
          edit ?? undefined,
        ),
      );
      directorySuccess(edit ? "rpUpdated" : "rpAdded");
      setEdit(undefined);
      return true;
    } catch (e) {
      directoryFailure(e, edit ? "rpUpdateError" : "rpSaveError");
      return false;
    } finally {
      setBusy(false);
    }
  };
  const remove = async (tenant: string) => {
    setBusy(true);
    try {
      setPermissions(await removeReportPermission(tenant));
      directorySuccess("rpDeleted");
    } catch (e) {
      directoryFailure(e, "rpSaveError");
    } finally {
      setBusy(false);
    }
  };
  return {
    categories: catalogue.categories,
    tenants,
    permissions,
    edit,
    setEdit,
    busy,
    save,
    remove,
  };
}
