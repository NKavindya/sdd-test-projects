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
import { loadAdmx, createAdmx } from "../../../services/api/admx";
import { useSession } from "../../../contexts/SessionContext";
import {
  directoryFailure,
  directorySuccess,
} from "../../../components/Directory/feedback";
import type { AdmxRow } from "../../../services/platform/admx";
export function useAdmx() {
  const session = useSession();
  const resource = useAsyncResource(useCallback(loadAdmx, []));
  const [rows, setRows] = useState<AdmxRow[]>([]);
  const [opened, setOpened] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (resource.value) setRows(resource.value.admxIngestionList);
  }, [resource.value]);
  useEffect(() => {
    if (resource.error) directoryFailure(resource.error, "admxLoadError");
  }, [resource.error]);
  const create = async (body: Record<string, unknown>) => {
    if (!session.can(["win:conf:manage"])) return false;
    setBusy(true);
    try {
      const row = await createAdmx(body);
      setRows((old) => [...old, row]);
      setOpened(false);
      directorySuccess("admxSaved");
      return true;
    } catch (e) {
      directoryFailure(e, "admxLoadError");
      return false;
    } finally {
      setBusy(false);
    }
  };
  return { resource, rows, opened, setOpened, busy, create };
}
