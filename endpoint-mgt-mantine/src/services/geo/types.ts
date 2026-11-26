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
export type FenceAction = { actionType: string; [key: string]: unknown };
export type FenceEvent = {
  id?: number;
  eventLogic: "IN" | "OUT" | "STATIONARY";
  actions: FenceAction[];
};
export type FenceGeometry =
  | {
      fenceShape: "circle";
      latitude: number;
      longitude: number;
      radius: number;
    }
  | { fenceShape: "polygon"; geoJson: string };
export type FenceBody = FenceGeometry & {
  fenceName: string;
  description: string;
  groupIds: number[];
  eventConfig: FenceEvent[];
};
export const eventLogics = ["IN", "OUT", "STATIONARY"] as const;
export function eventOptions(
  configuration: { name: string; value: unknown }[],
  logic: string,
): FenceAction[] {
  const entry = configuration.find((x) => x.name === "GEO_FENCE_" + logic);
  if (!entry) return [];
  try {
    const value =
      typeof entry.value === "string" ? JSON.parse(entry.value) : entry.value;
    return value && Array.isArray(value.actionTypes)
      ? value.actionTypes.filter(
          (x: FenceAction) => x && typeof x.actionType === "string",
        )
      : [];
  } catch {
    return [];
  }
}
export function eventsFromValues(
  values: { IN: string | null; OUT: string | null; STATIONARY: string | null },
  previous: FenceEvent[] = [],
): FenceEvent[] {
  return eventLogics.flatMap((eventLogic) => {
    const selected = values[eventLogic];
    if (!selected) return [];
    const existing = previous.find((x) => x.eventLogic === eventLogic);
    return [
      {
        eventLogic,
        actions: [JSON.parse(selected) as FenceAction],
        ...(existing?.id === undefined ? {} : { id: existing.id }),
      },
    ];
  });
}
export const clusterColor = (count: number) =>
  count <= 10
    ? "#67bd45"
    : count <= 100
      ? "#f2d43c"
      : count <= 1000
        ? "#f49b38"
        : "#e84b4b";
export function viewportQuery(
  bounds: {
    getSouth: () => number;
    getNorth: () => number;
    getWest: () => number;
    getEast: () => number;
  },
  zoom: number,
) {
  return {
    minLat: bounds.getSouth(),
    maxLat: bounds.getNorth(),
    minLong: bounds.getWest(),
    maxLong: bounds.getEast(),
    zoom,
    ...(zoom >= 17 ? { noClusters: true } : {}),
  };
}

export type FenceRecord = FenceBody & {
  id: number;
  groups?: { id: number; name: string }[];
};
export interface FenceList {
  data: FenceRecord[];
  recordsFiltered?: number;
  totalDeviceCount?: number;
}
