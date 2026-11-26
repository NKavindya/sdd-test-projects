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
import type { DeviceGroup } from "./types";
export interface GroupHierarchyResponse {
  deviceGroups: DeviceGroup[];
  count: number;
}
// The hierarchy resource returns DeviceGroupList, whose wire collection is deviceGroups.
// parentGroupId also permits tenants with flat hierarchy responses to retain nesting.
export function bindGroupHierarchy(response: GroupHierarchyResponse) {
  const input = response.deviceGroups ?? [];
  const nodes = new Map<number, DeviceGroup>();
  const add = (rows: DeviceGroup[]) => {
    for (const row of rows) {
      if (typeof row.name !== "string" || !Number.isFinite(row.id)) continue;
      const node = { ...row, children: [] as DeviceGroup[] };
      nodes.set(row.id, node);
      if (row.children?.length) add(row.children);
    }
  };
  add(input);
  const roots: DeviceGroup[] = [];
  for (const row of nodes.values()) {
    const parent =
      row.parentGroupId === undefined
        ? undefined
        : nodes.get(row.parentGroupId);
    if (parent && parent !== row) {
      let ancestor: DeviceGroup | undefined = parent;
      const seen = new Set([row.id]);
      while (ancestor && !seen.has(ancestor.id)) {
        seen.add(ancestor.id);
        ancestor = nodes.get(ancestor.parentGroupId ?? -1);
      }
      if (!ancestor) {
        parent.children!.push(row);
        continue;
      }
    }
    roots.push(row);
  }
  const nestedParents = new Map<number, number>();
  const collect = (rows: DeviceGroup[]) => {
    for (const row of rows) {
      for (const child of row.children ?? [])
        nestedParents.set(child.id, row.id);
      collect(row.children ?? []);
    }
  };
  collect(input);
  for (const [childId, parentId] of nestedParents) {
    const child = nodes.get(childId);
    const parent = nodes.get(parentId);
    if (!child || !parent) continue;
    if (!parent.children!.some((c) => c.id === childId)) {
      parent.children!.push(child);
      const index = roots.findIndex((r) => r.id === childId);
      if (index >= 0) roots.splice(index, 1);
    }
  }
  for (const node of nodes.values())
    if (!node.children?.length) delete node.children;
  return { list: roots, count: response.count };
}
