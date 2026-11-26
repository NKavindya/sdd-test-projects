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
export interface DeviceGroup {
  id: number;
  name: string;
  description?: string;
  owner?: string;
  parentGroupId?: number;
  children?: DeviceGroup[];
  groupProperties?: Record<string, string>;
  [key: string]: unknown;
}
export const defaultGroup = (name: string) => ["BYOD", "COPE"].includes(name);
export function visibleGroups(groups: DeviceGroup[]): DeviceGroup[] {
  return groups
    .filter((g) => !defaultGroup(g.name))
    .map((g) => ({
      ...g,
      children: g.children ? visibleGroups(g.children) : undefined,
    }));
}
export function flattenGroups(groups: DeviceGroup[]): DeviceGroup[] {
  return groups.flatMap((g) => [g, ...flattenGroups(g.children ?? [])]);
}
export function filterGroups(
  groups: DeviceGroup[],
  name: string,
  owner: string,
) {
  const list = name || owner ? flattenGroups(groups) : groups;
  return visibleGroups(list)
    .filter(
      (g) =>
        g.name.toLowerCase().includes(name.toLowerCase()) &&
        (g.owner ?? "").toLowerCase().includes(owner.toLowerCase()),
    )
    .sort((a, b) => b.id - a.id);
}
export const stripGroupMarkup = (value: string) =>
  value.replace(/<[^>]*>/g, "");
export const groupCreateBody = (
  name: string,
  description: string,
  owner: string,
  roles: string[],
  parentGroupId?: number,
) => ({
  name: name.trim(),
  description,
  owner,
  ...(parentGroupId !== undefined ? { parentGroupId } : {}),
  roles,
});
