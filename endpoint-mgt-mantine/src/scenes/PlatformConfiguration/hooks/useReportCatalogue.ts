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
import { useSession } from "../../../contexts/SessionContext";
import { useAsyncResource } from "../../../hooks/useAsyncResource";
import {
  loadReportCatalogue,
  mutateReportCatalogue,
} from "../../../services/api/reporting";
import type { ReportCategory } from "../../../services/platform/reportCatalogue";
import {
  directoryFailure,
  directorySuccess,
} from "../../../components/Directory/feedback";
export function useReportCatalogue(errorKey: string) {
  const session = useSession();
  const resource = useAsyncResource(
    useCallback(
      (signal: AbortSignal) => loadReportCatalogue(session.domain, signal),
      [session.domain],
    ),
  );
  const [categories, setCategories] = useState<ReportCategory[]>([]);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (resource.value) setCategories(resource.value);
  }, [resource.value]);
  useEffect(() => {
    if (resource.error) directoryFailure(resource.error, errorKey);
  }, [resource.error, errorKey]);
  const mutate = async (
    change: (current: ReportCategory[]) => ReportCategory[],
    success = "raSaved",
    failure = "raSaveError",
  ) => {
    setBusy(true);
    try {
      const next = await mutateReportCatalogue(session.domain, change);
      setCategories(next);
      directorySuccess(success);
      return true;
    } catch (e) {
      directoryFailure(e, failure);
      return false;
    } finally {
      setBusy(false);
    }
  };
  return { ...resource, categories, busy, mutate };
}
