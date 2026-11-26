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
import { notifications } from "@mantine/notifications";
import { useTranslation } from "react-i18next";
import {
  listDevices,
  type DeviceQuery,
  type DeviceList,
  type Device,
  deviceKey,
} from "../../../services/api/devices";
import { useAsyncResource } from "../../../hooks/useAsyncResource";
export function useDevicesList(
  fixedFilters: Record<string, string> = {},
  persistSelection = false,
  loadOverride?: (
    query: DeviceQuery,
    signal: AbortSignal,
  ) => Promise<DeviceList>,
) {
  const scopeKey = JSON.stringify(fixedFilters);
  const { t } = useTranslation();
  const [query, setQuery] = useState<DeviceQuery>({
    page: 1,
    size: 10,
    filters: {},
  });
  const [revision, setRevision] = useState(0);
  const [selectedDevices, setSelectedDevices] = useState<Device[]>([]);
  const selected = selectedDevices.map(deviceKey);
  const [globalSelection, setGlobalSelection] = useState<{
    mode: "All" | "Custom";
    include: string[];
    exclude: string[];
  } | null>(null);
  const load = useCallback(
    (signal: AbortSignal) => {
      void revision;
      return (loadOverride ?? listDevices)(
        {
          ...query,
          filters: {
            ...query.filters,
            ...(JSON.parse(scopeKey) as Record<string, string>),
          },
        },
        signal,
      );
    },
    [query, revision, scopeKey, loadOverride],
  );
  const resource = useAsyncResource(load);
  useEffect(() => {
    if (resource.error)
      notifications.show({
        title: t("error"),
        message: t("devicesLoadError"),
        color: "red",
        autoClose: 10000,
      });
  }, [resource.error, t]);
  const changeQuery = (next: DeviceQuery) => {
    if (!persistSelection) setSelectedDevices([]);
    setQuery(next);
  };
  const search = (
    filters: Record<string, string>,
    conditions?: DeviceQuery["conditions"],
  ) => {
    setGlobalSelection(null);
    setSelectedDevices([]);
    changeQuery({ ...query, page: 1, filters, conditions });
  };
  const rows = resource.value?.devices ?? [];
  const chosen = selectedDevices;
  const toggle = (device: Device) =>
    setSelectedDevices((previous) =>
      previous.some((item) => deviceKey(item) === deviceKey(device))
        ? previous.filter((item) => deviceKey(item) !== deviceKey(device))
        : [...previous, device],
    );
  return {
    resource,
    query,
    rows,
    chosen,
    selected,
    globalSelection,
    setGlobalSelection,
    toggle,
    selectPage: (checked: boolean) =>
      setSelectedDevices((previous) => [
        ...(persistSelection
          ? previous.filter(
              (item) => !rows.some((row) => deviceKey(row) === deviceKey(item)),
            )
          : []),
        ...(checked ? rows : []),
      ]),
    clearSelection: () => {
      setSelectedDevices([]);
      setGlobalSelection(null);
    },
    search,
    changePage: (page: number, size = query.size) =>
      changeQuery({ ...query, page, size }),
    reload: () => {
      setSelectedDevices([]);
      setRevision((value) => value + 1);
    },
  };
}
