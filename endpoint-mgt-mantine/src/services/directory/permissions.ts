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
import type { PermissionNode } from "./types";
export function permissionNodes(nodes: PermissionNode[]): PermissionNode[] {
  return nodes.flatMap((n) => [n, ...permissionNodes(n.nodeList ?? [])]);
}
export function normalizePermissions(
  nodes: PermissionNode[],
  checked: Iterable<string>,
): string[] {
  const result = new Set(checked);
  function visit(node: PermissionNode, inherited = false): boolean {
    const own = inherited || result.has(node.resourcePath);
    const children = node.nodeList ?? [];
    const states = children.map((child) => visit(child, own));
    if (children.length ? states.every(Boolean) : own)
      result.add(node.resourcePath);
    else result.delete(node.resourcePath);
    return result.has(node.resourcePath);
  }
  nodes.forEach((n) => visit(n));
  return permissionNodes(nodes)
    .filter((n) => result.has(n.resourcePath))
    .map((n) => n.resourcePath);
}
export function togglePermission(
  nodes: PermissionNode[],
  checked: string[],
  path: string,
  value: boolean,
): string[] {
  const next = new Set(checked);
  const all = permissionNodes(nodes);
  const target = all.find((n) => n.resourcePath === path);
  if (!target) return checked;
  // Clear ancestors before normalizing, so a checked ancestor cannot reselect an unchecked child.
  function clearAncestors(items: PermissionNode[]): boolean {
    let found = false;
    for (const node of items) {
      const below = clearAncestors(node.nodeList ?? []);
      if (below) next.delete(node.resourcePath);
      found = found || below || node.resourcePath === path;
    }
    return found;
  }
  clearAncestors(nodes);
  permissionNodes([target]).forEach((n) =>
    value ? next.add(n.resourcePath) : next.delete(n.resourcePath),
  );
  return normalizePermissions(nodes, next);
}
export function removedPermissions(
  previous: string[],
  next: string[],
  removed: string[],
): string[] {
  const result = new Set(removed);
  previous.filter((p) => !next.includes(p)).forEach((p) => result.add(p));
  next.filter((p) => !previous.includes(p)).forEach((p) => result.delete(p));
  return [...result];
}
