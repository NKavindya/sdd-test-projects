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
import dayjs from "dayjs";
import type { RuntimeConfig } from "../api/types";
export interface TimeWindow {
  from: number;
  to: number;
}
export interface PanelSpec {
  group: string;
  panelKey: string;
  id: number;
  full?: boolean;
  height?: number;
  filters?: Record<string, string | string[]>;
  window?: TimeWindow;
  labels?: string[];
  link?: string;
}
export const initialWindow = (): TimeWindow => ({
  from: dayjs().subtract(7, "day").startOf("day").valueOf(),
  to: dayjs().add(1, "hour").valueOf(),
});
export function quickWindow(range: string): TimeWindow {
  return {
    from: (range === "24"
      ? dayjs().subtract(1, "day").startOf("day")
      : range === "30"
        ? dayjs().subtract(1, "month").startOf("month")
        : dayjs().subtract(7, "day").startOf("day")
    ).valueOf(),
    to: Date.now(),
  };
}
export const rangeVariant = (
  window: TimeWindow,
  ids: [number, number, number],
) =>
  ids[
    (window.to - window.from) / 86400000 < 2
      ? 0
      : (window.to - window.from) / 86400000 < 56
        ? 1
        : 2
  ];
export function grafanaPanelUrl(
  config: Pick<RuntimeConfig, "grafanaConfig"> & {
    serverConfig: Pick<RuntimeConfig["serverConfig"], "grafanaUri">;
  },
  origin: string,
  panel: PanelSpec,
  language: string,
) {
  const path = config.grafanaConfig[panel.group]?.[panel.panelKey];
  if (!path)
    throw new Error(
      "Missing Grafana panel configuration: " +
        panel.group +
        "." +
        panel.panelKey,
    );
  const url = new URL(
    config.serverConfig.grafanaUri.replace(/\/$/, "") +
      "/" +
      path.replace(/^\//, ""),
    origin,
  );
  url.searchParams.set("panelId", String(panel.id));
  for (const label of panel.labels ?? [])
    url.searchParams.set("var-label_" + label, language);
  for (const [key, value] of Object.entries(panel.filters ?? {}))
    for (const item of Array.isArray(value) ? value : [value])
      url.searchParams.append("var-" + key, item);
  if (panel.window) {
    url.searchParams.set("from", String(panel.window.from));
    url.searchParams.set("to", String(panel.window.to));
  }
  return url.href;
}
export const analyticsCards = [
  ["Applications", "App installation related stats", "applications"],
  [
    "Device Assignment",
    "Grouped and ungrouped device stats",
    "device-assignment",
  ],
  [
    "Device Connectivity",
    "Signal strength and network provider details",
    "device-connectivity",
  ],
  ["Device Firmware", "OS distribution reports", "device-firmware"],
  ["Device Hardware", "Device vendor/model stats", "device-hardware"],
  [
    "Device Inventory",
    "Runtime stats about the device fleet",
    "device-inventory",
  ],
  ["Device Location", "Device location related stats", "device-location"],
  ["Operations", "Commands execution history details", "operations"],
  ["Policy", "Compliance/violation details", "policy"],
  ["Security", "Defender status details of Windows devices", "security"],
];
export const applicationCards = [
  [
    "Applications Overview",
    "App installation related stats",
    "applications-overview",
  ],
  [
    "Applications Screen Usage",
    "App screen usage related stats",
    "applications-usage",
  ],
  [
    "Applications Launch Usage",
    "App launches usage related stats",
    "applications-launch",
  ],
];
export const basicPanels: Record<
  string,
  { title: string; group: string; ids: number[] }
> = {
  "device-assignment": {
    title: "Device Assignment",
    group: "deviceAssignment",
    ids: [5, 2],
  },
  "device-firmware": {
    title: "Device Firmware",
    group: "deviceFirmware",
    ids: [2],
  },
  "device-hardware": {
    title: "Device Hardware",
    group: "deviceHardware",
    ids: [2, 4],
  },
  "device-inventory": {
    title: "Device Inventory",
    group: "deviceInventory",
    ids: [8, 2, 4, 6, 10],
  },
  operations: { title: "Operations", group: "operations", ids: [5, 2, 3] },
  policy: { title: "Policy", group: "policy", ids: [2, 7] },
  security: { title: "Security", group: "security", ids: [2, 4, 10, 8, 6, 12] },
};
