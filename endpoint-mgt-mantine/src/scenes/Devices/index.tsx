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
import { Paper } from "@mantine/core";
import { useSession } from "../../contexts/SessionContext";
import { Permission } from "../../components/feedback";
import {
  loadDeviceConfiguration,
  type DeviceInfoField,
} from "../../services/api/devices";
import { useDevicesList } from "./hooks/useDevicesList";
import DevicesPageHeader from "./components/DevicesPageHeader";
import DevicesSearchPanel from "./components/DevicesSearchPanel";
import DevicesBulkBar from "./components/DevicesBulkBar";
import DevicesTable from "./components/DevicesTable";
import OperationsDrawer from "./components/OperationsDrawer";
import "./styles.css";
export default function Devices() {
  const session = useSession();
  return session.can(["dm:devices:view"]) ? <DevicesContent /> : <Permission />;
}
function DevicesContent() {
  const session = useSession();
  const list = useDevicesList();
  const [operations, setOperations] = useState(false);
  const [columns, setColumns] = useState<DeviceInfoField[]>();
  const configured = session.can(["dm:conf:view"]);
  const uiFields =
    (
      session.uiConfig.deviceInfoConfigurations as
        { deviceInfoItems?: DeviceInfoField[] } | undefined
    )?.deviceInfoItems ?? [];
  useEffect(() => {
    if (!configured) return;
    let cancelled = false;
    loadDeviceConfiguration()
      .then((result) => {
        const entry = result.configuration.find(
          (item) => item.name === "deviceInfoItems",
        );
        if (entry?.value) {
          const fields = JSON.parse(entry.value) as DeviceInfoField[];
          if (fields.length && !cancelled) setColumns(fields);
        }
      })
      .catch(() => {
        /* A configuration failure preserves the documented built-in columns. */
      });
    return () => {
      cancelled = true;
    };
  }, [configured]);
  if (list.resource.forbidden) return <Permission />;
  return (
    <>
      <DevicesPageHeader />
      <Paper p="xl" className="devices-content">
        <DevicesSearchPanel
          loading={list.resource.loading}
          fields={
            configured
              ? uiFields.filter((field) => field.type === "deviceDetailsMap")
              : []
          }
          onSearch={list.search}
        />
        <Paper withBorder radius="md" p="sm">
          <DevicesBulkBar
            chosen={list.chosen}
            global={!!list.globalSelection}
            loading={list.resource.loading}
            onGlobal={list.setGlobalSelection}
            onClear={list.clearSelection}
            onOperations={() => setOperations(true)}
            onReload={list.reload}
          />
          <DevicesTable
            rows={list.rows}
            total={list.resource.value?.count ?? 0}
            page={list.query.page}
            size={list.query.size}
            loading={list.resource.loading}
            selected={list.selected}
            global={!!list.globalSelection}
            filtered={
              !!Object.keys(list.query.filters).length ||
              !!list.query.conditions
            }
            failed={!!list.resource.error}
            fields={columns}
            onToggle={list.toggle}
            onSelectPage={list.selectPage}
            onPage={list.changePage}
            onReload={list.reload}
          />
        </Paper>
      </Paper>
      {operations && (
        <OperationsDrawer
          devices={list.globalSelection ? list.rows : list.chosen}
          global={!!list.globalSelection}
          selection={list.globalSelection}
          filters={list.query.filters}
          count={list.resource.value?.count ?? 0}
          onClose={() => setOperations(false)}
        />
      )}
    </>
  );
}
