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
import { invoke } from "./client";
import type {
  FenceBody,
  FenceEvent,
  FenceList,
  FenceRecord,
} from "../geo/types";
import {
  bindGroupHierarchy,
  type GroupHierarchyResponse,
} from "../groups/hierarchy";
const base = "/device-mgt/v1.0/geo-services/geo-fence";
export const listFences = (
  params: Record<string, string | number | boolean> = {},
  signal?: AbortSignal,
) => invoke<FenceList>(base, { params, signal });
export const getFence = (fenceId: number, signal?: AbortSignal) =>
  invoke<FenceRecord>(base + "/" + fenceId, {
    params: { requireEventData: true },
    signal,
  });
export const saveFence = (data: FenceBody, fenceId?: number) =>
  invoke(base + (fenceId === undefined ? "" : "/" + fenceId), {
    method: fenceId === undefined ? "POST" : "PUT",
    data,
    validateStatus: (s) => s === 201,
  });
export const removeFence = (fenceId: number, events: FenceEvent[]) =>
  invoke(base + "/" + fenceId, {
    method: "DELETE",
    params: {
      removeEventIds: events
        .flatMap((e) => (e.id === undefined ? [] : [e.id]))
        .join(","),
    },
    validateStatus: (s) => s === 200,
  });
export const fenceGroups = (signal?: AbortSignal) =>
  invoke<GroupHierarchyResponse>("/device-mgt/v1.0/groups/hierarchy", {
    params: { depth: 99 },
    signal,
  }).then(bindGroupHierarchy);
export const fenceConfiguration = (signal?: AbortSignal) =>
  invoke<{ configuration: { name: string; value: unknown }[] }>(
    "/device-mgt/v1.0/configuration",
    { signal },
  );
export const geoView = (
  params: Record<string, number | boolean>,
  signal?: AbortSignal,
) =>
  invoke<unknown>("/device-mgt/v1.0/geo-services/stats/geo-view", {
    params,
    signal,
  });
