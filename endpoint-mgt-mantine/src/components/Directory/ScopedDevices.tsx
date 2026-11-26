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
import { useEffect, useState, type ReactNode } from "react";
import { Alert, Button, Stack, Text } from "@mantine/core";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useSession } from "../../contexts/SessionContext";
import { Permission } from "../feedback";
import { useDevicesList } from "../../scenes/Devices/hooks/useDevicesList";
import DevicesTable from "../../scenes/Devices/components/DevicesTable";
import DevicesBulkBar from "../../scenes/Devices/components/DevicesBulkBar";
import OperationsDrawer from "../../scenes/Devices/components/OperationsDrawer";
import {
  loadDeviceFilters,
  type DeviceFilters,
  type Device,
  type DeviceQuery,
  type DeviceList,
} from "../../services/api/devices";
import CriterionFilter from "./CriterionFilter";
import { directoryFailure } from "./feedback";
export interface DeviceSelection {
  chosen: Device[];
  global: boolean;
  reload: () => void;
}
export default function ScopedDevices({
  filters,
  user = false,
  persistSelection = false,
  loadOverride,
  emptyTitle,
  emptyHint,
  emptyAction,
  onEmptyAction,
  extra,
  footer,
}: {
  filters: Record<string, string>;
  user?: boolean;
  persistSelection?: boolean;
  loadOverride?: (
    query: DeviceQuery,
    signal: AbortSignal,
  ) => Promise<DeviceList>;
  emptyTitle: string;
  emptyHint: string;
  emptyAction: string;
  onEmptyAction?: () => void;
  extra?: (selection: DeviceSelection) => ReactNode;
  footer?: (selection: DeviceSelection) => ReactNode;
}) {
  const { t } = useTranslation();
  const session = useSession();
  const list = useDevicesList(filters, persistSelection, loadOverride);
  const [options, setOptions] = useState<DeviceFilters>({});
  const [operations, setOperations] = useState(false);
  useEffect(() => {
    if (user && !session.can(["dm:devices:view"])) return;
    let active = true;
    loadDeviceFilters()
      .then((v) => {
        if (active) setOptions(v);
      })
      .catch((e) => {
        if (active) directoryFailure(e, "deviceFiltersError");
      });
    return () => {
      active = false;
    };
  }, [user, session]);
  if (list.resource.forbidden) return <Permission />;
  const data = (items: string[] | undefined) =>
    ["All", ...(items ?? [])].map((value) => ({ value, label: value }));
  const selection = {
    chosen: list.chosen,
    global: !!list.globalSelection,
    reload: list.reload,
  };
  return (
    <Stack>
      {user && !session.can(["dm:devices:view"]) ? (
        <Alert color="yellow">{t("userDeviceFiltersRestricted")}</Alert>
      ) : (
        <CriterionFilter
          title="searchDevices"
          loading={list.resource.loading}
          criteria={[
            { key: "name", label: "name", placeholder: "inputDeviceName" },
            ...(!user
              ? [
                  {
                    key: "user",
                    label: "owner",
                    placeholder: "scopedInputOwner",
                  },
                ]
              : []),
            {
              key: "serialNumber",
              label: "serialNumber",
              placeholder: "serialNumber",
            },
            {
              key: "status",
              label: "status",
              options: data(options.statuses),
            },
            {
              key: "type",
              label: "type",
              options: data(options.deviceTypes ?? options.types),
            },
            {
              key: "ownership",
              label: "ownership",
              options: data(options.ownerships),
            },
          ]}
          onSearch={list.search}
        />
      )}
      <div>
        <DevicesBulkBar
          chosen={list.chosen}
          global={!!list.globalSelection}
          loading={list.resource.loading}
          onGlobal={list.setGlobalSelection}
          onClear={list.clearSelection}
          onOperations={() => setOperations(true)}
          onReload={list.reload}
          extra={extra?.(selection)}
        />
        <DevicesTable
          rows={list.rows}
          total={list.resource.value?.count ?? 0}
          page={list.query.page}
          size={list.query.size}
          loading={list.resource.loading}
          selected={list.selected}
          global={!!list.globalSelection}
          filtered={!!Object.keys(list.query.filters).length}
          failed={!!list.resource.error}
          onToggle={list.toggle}
          onSelectPage={list.selectPage}
          onPage={list.changePage}
          onReload={list.reload}
          emptyState={
            <Stack align="center">
              <Text size="lg">{t(emptyTitle)}</Text>
              <Text c="dimmed">{t(emptyHint)}</Text>
              {!!emptyAction &&
                (onEmptyAction ? (
                  <Button onClick={onEmptyAction}>{t(emptyAction)}</Button>
                ) : (
                  <Button component={Link} to="/devices/enroll">
                    {t(emptyAction)}
                  </Button>
                ))}
            </Stack>
          }
        />
      </div>
      {footer?.(selection)}
      {operations && (
        <OperationsDrawer
          devices={list.globalSelection ? list.rows : list.chosen}
          global={!!list.globalSelection}
          selection={list.globalSelection}
          filters={{ ...list.query.filters, ...filters }}
          count={list.resource.value?.count ?? 0}
          onClose={() => setOperations(false)}
        />
      )}
    </Stack>
  );
}
