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
  Box,
  Button,
  Card,
  CardActionArea,
  CardContent,
  Stack,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from "@mui/material";
import { useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import dayjs from "dayjs";
import { useSession } from "../contexts/Session";
import { Permission } from "../components/Feedback";
import { Page } from "../components/Page";
type Panel = {
  group: string;
  key: string;
  id: number;
  width?: number;
  height?: number;
  variables?: Record<string, string>;
  label?: string;
  timed?: boolean;
};
const dashboard: Panel[] = [
  { group: "deviceInventory", key: "overview", id: 2, width: 4 },
  { group: "deviceInventory", key: "overview", id: 4, width: 4 },
  { group: "deviceHardware", key: "overview", id: 2, width: 4 },
  { group: "deviceFirmware", key: "overview", id: 2, width: 6 },
  { group: "applications", key: "overview", id: 2, width: 6 },
  {
    group: "deviceConnectivity",
    key: "overview",
    id: 6,
    width: 6,
    variables: { connectionType: "MOBILE" },
  },
  { group: "deviceAssignment", key: "overview", id: 5, width: 6 },
];
const categories = [
  ["Applications", "applications", "App installation related stats"],
  [
    "Device Assignment",
    "device-assignment",
    "Grouped and ungrouped device stats",
  ],
  [
    "Device Connectivity",
    "device-connectivity",
    "Signal strength and network provider details",
  ],
  ["Device Firmware", "device-firmware", "OS distribution reports"],
  ["Device Hardware", "device-hardware", "Device vendor/model stats"],
  [
    "Device Inventory",
    "device-inventory",
    "Runtime stats about the device fleet",
  ],
  ["Device Location", "device-location", "Location tracking"],
  ["Operations", "operations", "Operations"],
  ["Policy", "policy", "Policy"],
  ["Security", "security", "Security"],
];
const catalog: Record<string, Panel[]> = {
  "device-assignment": [{ group: "deviceAssignment", key: "overview", id: 5 }],
  "device-firmware": [{ group: "deviceFirmware", key: "overview", id: 2 }],
  "device-hardware": [2, 4].map((id) => ({
    group: "deviceHardware",
    key: "overview",
    id,
    width: 6,
  })),
  "device-inventory": [8, 2, 4, 6, 10].map((id) => ({
    group: "deviceInventory",
    key: "overview",
    id,
    width: 6,
  })),
  "device-location": [
    { group: "deviceLocation", key: "locationTracking", id: 4 },
  ],
  operations: [5, 2, 3].map((id) => ({
    group: "operations",
    key: "overview",
    id,
    width: 6,
  })),
  policy: [2, 7].map((id) => ({
    group: "policy",
    key: "overview",
    id,
    width: 6,
  })),
  security: [
    [2, "defUpd"],
    [4, "virus"],
    [10, "reboot"],
    [8, "scanCompl"],
    [6, "defEnabl"],
    [12, "tamperProt"],
  ].map(([id, label]) => ({
    group: "security",
    key: "overview",
    id: Number(id),
    width: 6,
    label: String(label),
  })),
  "applications-overview": [15, 2, 8, 13].map((id) => ({
    group: "applications",
    key: "overview",
    id,
    width: [15, 13].includes(id) ? 12 : 6,
    height: id === 15 ? 550 : 300,
  })),
  "applications-usage": [
    { group: "applications", key: "applicationUsage", id: 13, height: 550 },
  ],
  "applications-launch": [
    { group: "applications", key: "applicationUsage", id: 14, height: 550 },
  ],
  "device-connectivity": [
    { group: "deviceConnectivity", key: "overview", id: 4, width: 6 },
    { group: "deviceConnectivity", key: "overview", id: 6, width: 6 },
    {
      group: "deviceConnectivity",
      key: "networkTypeOverTime",
      id: 4,
      width: 6,
    },
    {
      group: "deviceConnectivity",
      key: "signalStrengthOverTime",
      id: 4,
      width: 6,
    },
    { group: "deviceConnectivity", key: "simChange", id: 2 },
  ],
  "mobile-connectivity": [
    { group: "deviceConnectivity", key: "connectivityTypeList", id: 2 },
    { group: "deviceConnectivity", key: "connectivityTypeMap", id: 3 },
  ],
  "wifi-connectivity": [
    { group: "deviceConnectivity", key: "connectivityTypeList", id: 2 },
    { group: "deviceConnectivity", key: "connectivityTypeMap", id: 4 },
  ],
  "network-type-overtime": [
    { group: "deviceConnectivity", key: "networkTypeOverTime", id: 4 },
  ],
  "signal-strength": [
    { group: "deviceConnectivity", key: "signalStrengthDeviceList", id: 2 },
    { group: "deviceConnectivity", key: "signalStrengthOverTime", id: 4 },
  ],
  "signal-strength-by-device": [
    {
      group: "deviceConnectivity",
      key: "signalStrengthOverTimeByDevice",
      id: 7,
    },
  ],
  "sim-change": [
    { group: "deviceConnectivity", key: "simChange", id: 5 },
    { group: "deviceConnectivity", key: "simChange", id: 2 },
    { group: "deviceConnectivity", key: "simChange", id: 6 },
  ],
  "sim-change-by-device": [
    { group: "deviceConnectivity", key: "simChange", id: 4 },
  ],
};
export default function Analytics() {
  const { hidden } = useSession();
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const isDashboard = location.pathname.endsWith("/dashboard");
  const key = location.pathname.split("/").filter(Boolean).at(-1) ?? "";
  const [range, setRange] = useState("24");
  const [from, setFrom] = useState(
    dayjs().subtract(7, "day").startOf("day").valueOf(),
  );
  const [to, setTo] = useState(dayjs().add(1, "hour").valueOf());
  const hub = key === "analytics" || key === "applications";
  const panels = isDashboard ? dashboard : (catalog[key] ?? []);
  if (isDashboard && hidden("dm:hide:dashboard")) return null;
  const timed = isDashboard || panels.some((panel) => panel.timed);
  const grid = (
    <>
      {timed && (
        <Stack
          direction="row"
          sx={[
            { mb: 3, flexWrap: "wrap" },
            { justifyContent: "flex-end", gap: 2 },
          ]}
        >
          {!isDashboard && (
            <>
              <TextField
                type="datetime-local"
                label={t("From")}
                value={dayjs(from).format("YYYY-MM-DDTHH:mm")}
                onChange={(e) => setFrom(dayjs(e.target.value).valueOf())}
              />
              <TextField
                type="datetime-local"
                label={t("To")}
                value={dayjs(to).format("YYYY-MM-DDTHH:mm")}
                onChange={(e) => setTo(dayjs(e.target.value).valueOf())}
              />
            </>
          )}
          <ToggleButtonGroup
            exclusive
            value={range}
            size="small"
            onChange={(_, value) => {
              if (!value) return;
              setRange(value);
              setTo(Date.now());
              setFrom(
                value === "24"
                  ? dayjs().subtract(1, "day").startOf("day").valueOf()
                  : value === "7"
                    ? dayjs().subtract(7, "day").startOf("day").valueOf()
                    : dayjs().subtract(1, "month").startOf("month").valueOf(),
              );
            }}
          >
            {[
              ["24", "Last 24 hours"],
              ["7", "Last 7 days"],
              ["30", "Last 30 days"],
            ].map(([value, label]) => (
              <ToggleButton key={value} value={value}>
                {t(label)}
              </ToggleButton>
            ))}
          </ToggleButtonGroup>
        </Stack>
      )}
      <Box
        sx={{ display: "grid", gridTemplateColumns: "repeat(12,1fr)", gap: 4 }}
      >
        {panels.map((panel, index) => (
          <Box
            key={index}
            sx={{
              gridColumn: { xs: "span 12", xl: `span ${panel.width ?? 12}` },
            }}
          >
            <GrafanaPanel
              panel={panel}
              from={timed ? from : undefined}
              to={timed ? to : undefined}
            />
          </Box>
        ))}
      </Box>
    </>
  );
  if (isDashboard)
    return <Box sx={{ bgcolor: "white", p: 3, borderRadius: 2 }}>{grid}</Box>;
  return (
    <Page
      title={
        categories.find(([, path]) => path === key)?.[0] ??
        (key === "analytics" ? "Analytics" : key.replaceAll("-", " "))
      }
    >
      {hub ? (
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill,minmax(260px,1fr))",
            gap: 3,
          }}
        >
          {(key === "applications"
            ? [
                [
                  "Applications Overview",
                  "applications/applications-overview",
                  "App installation related stats",
                ],
                [
                  "Applications Screen Usage",
                  "applications/applications-usage",
                  "App screen usage related stats",
                ],
                [
                  "Applications Launch Usage",
                  "applications/applications-launch",
                  "App launches usage related stats",
                ],
              ]
            : categories
          ).map(([title, path, description]) => (
            <Card key={path} variant="outlined">
              <CardActionArea onClick={() => navigate("/analytics/" + path)}>
                <CardContent sx={{ minHeight: 170 }}>
                  <Typography variant="h6" color="primary">
                    {t(title)}
                  </Typography>
                  <Typography sx={{ mt: 2 }} color="text.secondary">
                    {t(description)}
                  </Typography>
                </CardContent>
              </CardActionArea>
            </Card>
          ))}
        </Box>
      ) : (
        grid
      )}
      {key === "device-connectivity" && (
        <Stack direction="row" sx={[{ mt: 3 }, { gap: 2 }]}>
          {[
            "mobile-connectivity",
            "wifi-connectivity",
            "network-type-overtime",
            "signal-strength",
            "sim-change",
          ].map((path) => (
            <Button
              key={path}
              onClick={() => navigate("/analytics/device-connectivity/" + path)}
            >
              {t(path.replaceAll("-", " "))}
            </Button>
          ))}
        </Stack>
      )}
    </Page>
  );
}
function GrafanaPanel({
  panel,
  from,
  to,
}: {
  panel: Panel;
  from?: number;
  to?: number;
}) {
  const { config, can } = useSession();
  const { t, i18n } = useTranslation();
  if (!can("grafana:api:view")) return <Permission />;
  const path = config.grafanaConfig[panel.group]?.[panel.key];
  if (!path)
    return (
      <Box
        sx={{
          height: panel.height ?? 300,
          border: "1px solid #eee",
          borderRadius: 1,
        }}
      />
    );
  const url = new URL(
    config.serverConfig.grafanaUri + "/" + path,
    location.origin,
  );
  url.searchParams.set("panelId", String(panel.id));
  if (from !== undefined && to !== undefined) {
    url.searchParams.set("from", String(from));
    url.searchParams.set("to", String(to));
  }
  if (panel.label) url.searchParams.set("var-" + panel.label, i18n.language);
  for (const [key, value] of Object.entries(panel.variables ?? {}))
    url.searchParams.set("var-" + key, value);
  return (
    <Box
      component="iframe"
      src={url.toString()}
      title={`${t(panel.group)} ${panel.id}`}
      sx={{
        width: "100%",
        height: panel.height ?? 300,
        border: "1px solid #eee",
        borderRadius: 1,
      }}
    />
  );
}
