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
import { rangeVariant, type PanelSpec, type TimeWindow } from "./panels";
export type ConnectivityFilters = Record<string, string | string[]>;
export function connectivityPanels(
  view: string,
  selected: string | null,
  query: URLSearchParams,
  filters: ConnectivityFilters,
  window: TimeWindow,
): PanelSpec[] {
  const make = (
    panelKey: string,
    id: number,
    extra: Partial<PanelSpec> = {},
  ): PanelSpec => ({ group: "deviceConnectivity", panelKey, id, ...extra });
  const {
    connectionType = "MOBILE",
    operator = "All",
    threshold = "-110",
    ...deviceFilters
  } = filters;
  const listFilters = { connectionType, operator, ...deviceFilters };
  if (!view)
    return [
      make("overview", 4),
      make("overview", 6, { filters: { connectionType } }),
      make("networkTypeOverTime", 4, {
        window,
        link: "/analytics/device-connectivity/network-type-overtime",
      }),
      make("signalStrengthOverTime", 4, {
        filters: { connectionType },
        window,
        link: "/analytics/device-connectivity/signal-strength?operator=All",
      }),
      make("simChange", 2, {
        full: true,
        window,
        link: "/analytics/device-connectivity/sim-change",
      }),
    ];
  let panels: PanelSpec[] = [];
  if (view === "mobile-connectivity") {
    const weak = make(
      "historicallyWeakSignalByProvider",
      rangeVariant(window, [6, 2, 3]),
      { filters: { operator }, window },
    );
    panels =
      selected === "6"
        ? [weak]
        : selected === "2"
          ? [
              make("connectivityTypeList", 2, {
                filters: { ...listFilters, connectionType: "MOBILE" },
              }),
            ]
          : selected === "3" || selected === "5"
            ? [
                make("connectivityTypeMap", Number(selected), {
                  filters: {
                    operator,
                    ...(selected === "3" ? { threshold } : {}),
                  },
                }),
              ]
            : [
                make("connectivityTypeList", 2, {
                  filters: { ...listFilters, connectionType: "MOBILE" },
                }),
                make("connectivityTypeMap", 2, { filters: { operator } }),
                make("connectivityTypeMap", 3, {
                  filters: { operator, threshold },
                }),
                make("connectivityTypeMap", 5, { filters: { operator } }),
                weak,
              ];
  } else if (view === "wifi-connectivity") {
    const list = make("connectivityTypeList", 2, {
      filters: { ...listFilters, connectionType: "WIFI" },
    });
    const map = make("connectivityTypeMap", 4, {
      filters: { connectionType: "WIFI", operator, threshold },
    });
    panels =
      selected === "2"
        ? [list]
        : selected === "4"
          ? [map]
          : [
              list,
              make("connectivityTypeMap", 2, {
                filters: { connectionType: "WIFI", operator },
              }),
              map,
            ];
  } else if (view === "network-type-overtime")
    panels = [
      make("networkTypeOverTime", rangeVariant(window, [5, 4, 6]), {
        window,
        full: true,
      }),
    ];
  else if (view === "signal-strength")
    panels = [
      make("signalStrengthDeviceList", 2, { filters: listFilters }),
      ...(selected === "2"
        ? []
        : [
            make("signalStrengthOverTime", rangeVariant(window, [3, 4, 2]), {
              filters: { connectionType },
              window,
            }),
          ]),
    ];
  else if (view === "signal-strength-by-device")
    panels = [
      make("signalStrengthOverTimeByDevice", rangeVariant(window, [6, 7, 2]), {
        filters: {
          deviceId: String(query.get("deviceId")),
          connectionType: String(query.get("connectionType")),
        },
        window,
        full: true,
      }),
    ];
  else if (view === "sim-change")
    panels = [
      make("simChange", 5, { filters: deviceFilters, full: true }),
      make("simChange", 2, { window }),
      make("simChange", 6),
    ];
  else if (view === "sim-change-by-device")
    panels = [
      make("simChange", 4, {
        filters: { deviceId: String(query.get("deviceId")) },
        window,
        full: true,
      }),
    ];
  if (selected) panels = panels.map((p) => ({ ...p, full: true }));
  return panels;
}
