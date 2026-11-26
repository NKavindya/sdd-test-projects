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
import {
  Accordion,
  Anchor,
  Breadcrumbs,
  Button,
  Group,
  Menu,
  Paper,
  SegmentedControl,
  Select,
  Stack,
  Text,
  Tooltip,
} from "@mantine/core";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import PageHeader from "../../../components/PageHeader";
import { PanelGrid } from "../../../components/GrafanaPanel";
import RangeControls, {
  QuickRange,
} from "../../../components/Analytics/RangeControls";
import {
  initialWindow,
  type PanelSpec,
} from "../../../services/analytics/panels";
import { useApplicationGroups } from "../hooks/useApplicationGroups";
export default function Applications({ view }: { view: string }) {
  const { t } = useTranslation();
  const overview = view === "applications-overview";
  const launch = view === "applications-launch";
  const title = t(
    overview
      ? "analyticsTitleapplications-overview"
      : launch
        ? "analyticsTitleapplications-launch"
        : "analyticsTitleapplications-usage",
  );
  const groups = useApplicationGroups();
  const [group, setGroup] = useState("All");
  const [window, setWindow] = useState(initialWindow);
  const [metric, setMetric] = useState("total");
  const [quick, setQuick] = useState("7");
  const panels: PanelSpec[] = overview
    ? [
        {
          group: "applications",
          panelKey: "overview",
          id: 15,
          full: true,
          height: 550,
          filters: { groupName: group },
          window,
        },
        { group: "applications", panelKey: "overview", id: 2 },
        { group: "applications", panelKey: "overview", id: 8 },
        { group: "applications", panelKey: "overview", id: 13, full: true },
      ]
    : [
        {
          group: "applications",
          panelKey: "applicationUsage",
          id: launch
            ? metric === "daily"
              ? 12
              : 14
            : metric === "daily"
              ? 2
              : 13,
          height: 550,
          full: true,
          filters: { groupName: group },
          window,
        },
      ];
  const crumbs = [
    { label: t("analytics"), to: "/analytics" },
    { label: t("analyticsTitleapplications"), to: "/analytics/applications" },
    { label: title },
  ];
  const download = (
    <Tooltip label={t("downloadReport")}>
      <Menu>
        <Menu.Target>
          <Button>{t("download")}</Button>
        </Menu.Target>
        <Menu.Dropdown>
          <Menu.Item disabled>CSV</Menu.Item>
          <Menu.Item disabled>PDF</Menu.Item>
        </Menu.Dropdown>
      </Menu>
    </Tooltip>
  );
  return (
    <>
      {overview ? (
        <Paper p="lg" mb="md">
          <Group justify="space-between">
            <Breadcrumbs>
              <Anchor component={Link} to="/">
                {t("home")}
              </Anchor>
              {crumbs.map((c) =>
                c.to ? (
                  <Anchor key={c.label} component={Link} to={c.to}>
                    {c.label}
                  </Anchor>
                ) : (
                  <Text key={c.label}>{c.label}</Text>
                ),
              )}
            </Breadcrumbs>
            {download}
          </Group>
        </Paper>
      ) : (
        <PageHeader title={title} breadcrumbs={crumbs} actions={download} />
      )}
      <Paper p="xl">
        <Stack>
          <Accordion variant="contained">
            <Accordion.Item value="search">
              <Accordion.Control>{t("searchDevices")}</Accordion.Control>
              <Accordion.Panel>
                <Select
                  label={t("groupName")}
                  data={[
                    "All",
                    ...Array.from(new Set(groups)).filter((g) => g !== "All"),
                  ]}
                  value={group}
                  onChange={(v) => setGroup(v ?? "All")}
                  clearable
                  searchable
                  maw={400}
                />
              </Accordion.Panel>
            </Accordion.Item>
          </Accordion>
          {!overview && (
            <>
              <RangeControls
                value={window}
                onChange={(w) => {
                  setWindow(w);
                  setQuick("");
                }}
              />
              <Group justify="end">
                <SegmentedControl
                  value={metric}
                  onChange={setMetric}
                  data={[
                    { value: "daily", label: t("analyticsDailyUsage") },
                    { value: "total", label: t("analyticsTotalUsage") },
                  ]}
                />
                <QuickRange
                  value={quick}
                  onChange={(r, w) => {
                    setQuick(r);
                    setWindow(w);
                  }}
                />
              </Group>
            </>
          )}

          <PanelGrid panels={panels} />
        </Stack>
      </Paper>
    </>
  );
}
