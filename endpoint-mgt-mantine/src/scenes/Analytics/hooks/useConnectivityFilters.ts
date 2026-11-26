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
import { useCallback, useEffect } from "react";
import { useAsyncResource } from "../../../hooks/useAsyncResource";
import { invoke } from "../../../services/api/client";
import type { DeviceFilters } from "../../../services/api/devices";
import { reportFilters } from "../../../services/api/analytics";
import { directoryFailure } from "../../../components/Directory/feedback";
export function useConnectivityFilters(enabled: boolean) {
  const load = useCallback(
    async (signal: AbortSignal) => {
      if (!enabled) return undefined;
      const [devices, reports] = await Promise.all([
        invoke<DeviceFilters>("/device-mgt/v1.0/devices/filters", { signal }),
        reportFilters(signal),
      ]);
      return { devices, reports };
    },
    [enabled],
  );
  const resource = useAsyncResource(load);
  useEffect(() => {
    if (resource.error)
      directoryFailure(resource.error, "analyticsFiltersError");
  }, [resource.error]);
  return resource;
}
