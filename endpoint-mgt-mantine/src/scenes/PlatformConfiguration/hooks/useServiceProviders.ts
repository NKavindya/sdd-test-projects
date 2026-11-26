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
  loadServiceProviders,
  writeServiceProviders,
  removeServiceProvider,
  type ServiceProvider,
} from "../../../services/api/serviceProviders";
import {
  directoryFailure,
  directorySuccess,
} from "../../../components/Directory/feedback";
export function useServiceProviders() {
  const session = useSession();
  const [version, setVersion] = useState(0);
  const [rows, setRows] = useState<ServiceProvider[]>([]);
  const [opened, setOpened] = useState(false);
  const [busy, setBusy] = useState(false);
  const [page, setPage] = useState(1);
  const resource = useAsyncResource(
    useCallback(
      (signal: AbortSignal) => loadServiceProviders(session.domain, signal),
      [session.domain],
    ),
    version,
  );
  useEffect(() => {
    if (resource.value) setRows(resource.value);
    if (resource.error) {
      setRows([]);
      directoryFailure(resource.error, "pcProvidersError");
    }
  }, [resource.value, resource.error]);
  const save = async (next: ServiceProvider[]) => {
    setBusy(true);
    try {
      await writeServiceProviders(session.domain, next);
      setRows(next);
      directorySuccess("pcProvidersSaved");
      setVersion((v) => v + 1);
      return true;
    } catch (e) {
      directoryFailure(e, "pcProvidersError");
      return false;
    } finally {
      setBusy(false);
    }
  };
  return {
    rows,
    opened,
    setOpened,
    busy,
    page,
    setPage,
    canUpdate: session.can(["dm:metadata:update"]),
    add: async (row: ServiceProvider) => {
      setOpened(false);
      return save([...rows, row]);
    },
    remove: (row: ServiceProvider) => save(removeServiceProvider(rows, row)),
  };
}
