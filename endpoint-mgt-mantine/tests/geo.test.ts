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
import { it, expect, vi } from "vitest";
import {
  eventOptions,
  eventsFromValues,
  viewportQuery,
  clusterColor,
} from "../src/services/geo/types";
import { saveFence, removeFence, listFences } from "../src/services/api/geo";
import { invoke } from "../src/services/api/client";
vi.mock("../src/services/api/client", () => ({
  invoke: vi.fn().mockResolvedValue({}),
}));
it("preserves tenant action objects and existing event IDs", () => {
  const action = {
    actionType: "MAIL",
    recipients: ["ops@example.test"],
    tenantSetting: true,
  };
  const options = eventOptions(
    [
      {
        name: "GEO_FENCE_IN",
        value: JSON.stringify({ actionTypes: [action] }),
      },
    ],
    "IN",
  );
  expect(options).toEqual([action]);
  expect(
    eventsFromValues(
      { IN: JSON.stringify(action), OUT: null, STATIONARY: null },
      [{ id: 12, eventLogic: "IN", actions: [] }],
    ),
  ).toEqual([{ id: 12, eventLogic: "IN", actions: [action] }]);
  expect(eventOptions([{ name: "GEO_FENCE_IN", value: "bad" }], "IN")).toEqual(
    [],
  );
});
it("uses unclustered queries only at zoom 17 and above", () => {
  const bounds = {
    getSouth: () => 1,
    getNorth: () => 2,
    getWest: () => 3,
    getEast: () => 4,
  };
  expect(viewportQuery(bounds, 16)).toEqual({
    minLat: 1,
    maxLat: 2,
    minLong: 3,
    maxLong: 4,
    zoom: 16,
  });
  expect(viewportQuery(bounds, 17).noClusters).toBe(true);
  expect(clusterColor(10)).not.toBe(clusterColor(11));
  expect(clusterColor(100)).not.toBe(clusterColor(101));
});
it("preserves circle/polygon payload and exact create/update statuses", async () => {
  const body = {
    fenceName: "HQ",
    description: "",
    fenceShape: "polygon" as const,
    geoJson: '[[{"lat":1,"lng":2},{"lat":2,"lng":3},{"lat":3,"lng":2}]]',
    groupIds: [42],
    eventConfig: [],
  };
  await saveFence(body, 8);
  const call = vi.mocked(invoke).mock.calls.at(-1)!;
  expect(call[0]).toMatch(/geo-fence\/8$/);
  expect(call[1]?.data).toEqual(body);
  expect(call[1]?.validateStatus?.(201)).toBe(true);
  expect(call[1]?.validateStatus?.(200)).toBe(false);
  await removeFence(8, [
    { id: 12, eventLogic: "IN", actions: [] },
    { id: 15, eventLogic: "OUT", actions: [] },
  ]);
  expect(invoke).toHaveBeenLastCalledWith(
    expect.any(String),
    expect.objectContaining({ params: { removeEventIds: "12,15" } }),
  );
  await removeFence(8, []);
  expect(invoke).toHaveBeenLastCalledWith(
    expect.any(String),
    expect.objectContaining({ params: { removeEventIds: "" } }),
  );
  await listFences({ offset: 0, limit: 10, requireEventData: true });
  expect(invoke).toHaveBeenLastCalledWith(
    expect.any(String),
    expect.objectContaining({
      params: { offset: 0, limit: 10, requireEventData: true },
    }),
  );
});
