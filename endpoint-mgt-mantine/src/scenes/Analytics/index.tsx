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
import { Paper } from "@mantine/core";
import { useLocation } from "react-router-dom";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import PageHeader from "../../components/PageHeader";
import Hub from "./components/Hub";
import Applications from "./components/Applications";
import Connectivity from "./components/Connectivity";
import { PanelGrid } from "../../components/GrafanaPanel";
import {
  analyticsCards,
  applicationCards,
  basicPanels,
  initialWindow,
  type PanelSpec,
} from "../../services/analytics/panels";
export default function Analytics() {
  const location = useLocation();
  const path = location.pathname.replace(/^\/analytics\/?/, "");
  const { t } = useTranslation();
  const [window] = useState(initialWindow);
  if (path.startsWith("applications/"))
    return <Applications key={path} view={path.split("/")[1]} />;
  if (path.startsWith("device-connectivity"))
    return (
      <Connectivity
        key={path + location.search}
        view={path.split("/")[1] ?? ""}
      />
    );
  const basic = basicPanels[path];
  const title =
    path === "applications"
      ? t("analyticsTitleapplications")
      : path === "device-location"
        ? t("analyticsTitledevice-location")
        : basic
          ? t("analyticsTitle" + path, { defaultValue: basic.title })
          : t("analytics");
  let panels: PanelSpec[] = [];
  if (basic)
    panels = basic.ids.map((id, index) => ({
      group: basic.group,
      panelKey: "overview",
      id,
      ...(path === "security"
        ? {
            labels: [
              ["defUpd"],
              ["virus"],
              ["reboot"],
              ["scanCompl"],
              ["defEnabl"],
              ["tamperProt"],
            ][index],
          }
        : {}),
    }));
  if (path === "device-location")
    panels = [
      {
        group: "deviceLocation",
        panelKey: "locationTracking",
        id: 4,
        full: true,
        height: 600,
        window,
      },
    ];
  return (
    <>
      <PageHeader
        title={title}
        breadcrumbs={[
          { label: t("analytics"), to: path ? "/analytics" : undefined },
          ...(path ? [{ label: title }] : []),
        ]}
      />
      <Paper p="xl">
        {path === "applications" ? (
          <Hub cards={applicationCards} base="/analytics/applications" />
        ) : panels.length ? (
          <PanelGrid panels={panels} />
        ) : (
          <Hub cards={analyticsCards} base="/analytics" />
        )}
      </Paper>
    </>
  );
}
