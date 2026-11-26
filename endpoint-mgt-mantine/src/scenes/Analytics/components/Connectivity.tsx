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
import { useState } from "react";
import { Paper, Stack } from "@mantine/core";
import { useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import PageHeader from "../../../components/PageHeader";
import { PanelGrid } from "../../../components/GrafanaPanel";
import RangeControls from "../../../components/Analytics/RangeControls";
import { initialWindow } from "../../../services/analytics/panels";
import {
  connectivityPanels,
  type ConnectivityFilters,
} from "../../../services/analytics/connectivity";
import { useConnectivityFilters } from "../hooks/useConnectivityFilters";
import ConnectivitySearch from "./ConnectivitySearch";
export default function Connectivity({ view }: { view: string }) {
  const { t } = useTranslation();
  const [query] = useSearchParams();
  const selected = query.get("panelId");
  const [window, setWindow] = useState(initialWindow);
  const [filters, setFilters] = useState<ConnectivityFilters>({
    connectionType: "MOBILE",
    operator: query.get("operator") ?? "All",
    deviceType: "All",
    status: "All",
    agentVersion: "All",
    deviceName: "All",
    threshold: "-110",
  });
  const search =
    !view ||
    ([
      "mobile-connectivity",
      "wifi-connectivity",
      "signal-strength",
      "sim-change",
    ].includes(view) &&
      !(view === "mobile-connectivity" && selected === "6"));
  const range =
    view === "mobile-connectivity"
      ? !selected || selected === "6"
      : view === "signal-strength"
        ? selected !== "2"
        : [
            "network-type-overtime",
            "signal-strength-by-device",
            "sim-change",
            "sim-change-by-device",
          ].includes(view);
  const options = useConnectivityFilters(search && !!view);
  const title = t("analyticsTitle" + (view || "device-connectivity"));
  const panels = connectivityPanels(view, selected, query, filters, window);
  return (
    <>
      <PageHeader
        title={title}
        breadcrumbs={[
          { label: t("analytics"), to: "/analytics" },
          {
            label: t("analyticsTitledevice-connectivity"),
            to: view ? "/analytics/device-connectivity" : undefined,
          },
          ...(view === "sim-change-by-device"
            ? [
                {
                  label: t("analyticsTitlesim-change"),
                  to: "/analytics/device-connectivity/sim-change",
                },
              ]
            : []),
          ...(view ? [{ label: title }] : []),
        ]}
      />
      <Paper p="xl">
        <Stack>
          {search && (
            <ConnectivitySearch
              view={view}
              initial={filters}
              options={options.value?.devices}
              onSearch={setFilters}
            />
          )}{" "}
          {range && <RangeControls value={window} onChange={setWindow} />}
          <PanelGrid panels={panels} />
        </Stack>
      </Paper>
    </>
  );
}
