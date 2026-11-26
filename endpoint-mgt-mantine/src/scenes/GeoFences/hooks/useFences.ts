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
import { useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAsyncResource } from "../../../hooks/useAsyncResource";
import { listFences } from "../../../services/api/geo";
import { directoryFailure } from "../../../components/Directory/feedback";
export function useFences() {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const [view, setView] = useState("list");
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [version, setVersion] = useState(0);
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(10);
  const resource = useAsyncResource(
    useCallback(
      (signal: AbortSignal) =>
        listFences(
          view === "list"
            ? {
                offset: (page - 1) * size,
                limit: size,
                requireEventData: true,
                ...filters,
              }
            : { requireEventData: true, ...filters },
          signal,
        ),
      [filters, view, page, size],
    ),
    version,
  );
  useEffect(() => {
    if (resource.error) directoryFailure(resource.error, "geoLoadError");
  }, [resource.error, t]);
  const close = () => {
    const next = new URLSearchParams(params);
    next.delete("add-new-geo-fence");
    setParams(next, { replace: true });
  };
  return {
    resource,
    view,
    setView,
    page,
    size,
    paging: (page: number, size: number) => {
      setPage(page);
      setSize(size);
    },
    search: (filters: Record<string, string>) => {
      setPage(1);
      setFilters(filters);
    },
    rows: Array.isArray(resource.value?.data) ? resource.value.data : [],
    total:
      (filters.name
        ? resource.value?.recordsFiltered
        : resource.value?.totalDeviceCount) ?? 0,
    reload: () => setVersion((v) => v + 1),
    add: params.get("add-new-geo-fence") === "true",
    create: () =>
      setParams((p) => {
        p.set("add-new-geo-fence", "true");
        return p;
      }),
    close,
    saved: () => {
      close();
      setVersion((v) => v + 1);
    },
  };
}
