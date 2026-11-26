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
import { describe, it, expect, vi, afterEach } from "vitest";
import {
  initialWindow,
  quickWindow,
  rangeVariant,
  grafanaPanelUrl,
} from "../src/services/analytics/panels";
import { connectivityPanels } from "../src/services/analytics/connectivity";
afterEach(() => vi.useRealTimers());
describe("Grafana scene contracts", () => {
  it("keeps the observed initial and quick date windows", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 10, 26, 12));
    expect(initialWindow()).toEqual({
      from: new Date(2026, 10, 19).getTime(),
      to: new Date(2026, 10, 26, 13).getTime(),
    });
    expect(quickWindow("24").from).toBe(new Date(2026, 10, 25).getTime());
    expect(quickWindow("30").from).toBe(new Date(2026, 9, 1).getTime());
  });
  it("uses exact 2 and 56 day variant boundaries", () => {
    for (const [days, id] of [
      [1.99, 1],
      [2, 2],
      [55.99, 2],
      [56, 3],
    ])
      expect(rangeVariant({ from: 0, to: days * 86400000 }, [1, 2, 3])).toBe(
        id,
      );
  });
  it("composes the handler URL with encoded filters, explicit labels and milliseconds", () => {
    const config = {
      serverConfig: { grafanaUri: "/entgra-ui-request-handler/grafana" },
      grafanaConfig: { security: { overview: "d-solo/uid/security?orgId=1" } },
    };
    const url = new URL(
      grafanaPanelUrl(
        config,
        "https://uem.test",
        {
          group: "security",
          panelKey: "overview",
          id: 2,
          labels: ["defUpd"],
          filters: { operator: "A & B", deviceName: ["One", "Two"] },
          window: { from: 1000, to: 2000 },
        },
        "enUS",
      ),
    );
    expect(url.pathname).toBe(
      "/entgra-ui-request-handler/grafana/d-solo/uid/security",
    );
    expect(url.searchParams.get("var-operator")).toBe("A & B");
    expect(url.searchParams.getAll("var-deviceName")).toEqual(["One", "Two"]);
    expect(url.searchParams.get("var-label_defUpd")).toBe("enUS");
    expect(url.searchParams.get("from")).toBe("1000");
    expect(() =>
      grafanaPanelUrl(
        config,
        "https://uem.test",
        { group: "missing", panelKey: "overview", id: 2 },
        "enUS",
      ),
    ).toThrow("Missing Grafana panel configuration");
  });
  it("selects connectivity deep-link panels and missing-device literal null", () => {
    const w = { from: 0, to: 7 * 86400000 };
    expect(
      connectivityPanels(
        "mobile-connectivity",
        "6",
        new URLSearchParams(),
        { operator: "Provider" },
        w,
      ),
    ).toEqual([
      {
        group: "deviceConnectivity",
        panelKey: "historicallyWeakSignalByProvider",
        id: 2,
        filters: { operator: "Provider" },
        window: w,
        full: true,
      },
    ]);
    expect(
      connectivityPanels(
        "signal-strength-by-device",
        null,
        new URLSearchParams(),
        {},
        w,
      )[0].filters,
    ).toEqual({ deviceId: "null", connectionType: "null" });
    expect(
      connectivityPanels(
        "wifi-connectivity",
        "4",
        new URLSearchParams(),
        {},
        w,
      )[0],
    ).toMatchObject({
      panelKey: "connectivityTypeMap",
      id: 4,
      filters: { threshold: "-110", connectionType: "WIFI" },
    });
  });
});
