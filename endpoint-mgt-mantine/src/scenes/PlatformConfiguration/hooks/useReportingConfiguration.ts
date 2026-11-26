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
import {
  loadReportingConfig,
  saveReportingConfig,
} from "../../../services/api/reporting";
import {
  directoryFailure,
  directorySuccess,
} from "../../../components/Directory/feedback";
export function useReportingConfiguration() {
  const session = useSession();
  const resource = useAsyncResource(useCallback(loadReportingConfig, []));
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (resource.error) directoryFailure(resource.error, "raLoadError");
  }, [resource.error]);
  const save = async (values: Record<string, unknown>) => {
    setBusy(true);
    try {
      await saveReportingConfig({ ...values, tenantDomain: session.domain });
      directorySuccess("raSaved");
      return true;
    } catch (e) {
      directoryFailure(e, "raSaveError");
      return false;
    } finally {
      setBusy(false);
    }
  };
  return { ...resource, busy, save };
}
