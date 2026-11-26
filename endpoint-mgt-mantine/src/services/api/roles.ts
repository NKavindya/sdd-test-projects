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
import { splitStore, directoryOffset } from "../directory/types";
import type { Role, User, PermissionNode } from "../directory/types";
const base = "/device-mgt/v1.0/roles";
function roleAddress(role: string) {
  const { domain, username } = splitStore(role);
  return {
    path: base + "/" + encodeURIComponent(username),
    params: { "user-store": domain },
  };
}
// The scene explicitly requires the observed raw role filter string.
export const listRoles = (
  page: number,
  size: number,
  filter: string,
  signal?: AbortSignal,
) =>
  invoke<{ roles: string[]; count: number }>(
    `${base}?offset=${directoryOffset(page)}&limit=${size}&user-store=all${filter ? "&filter=" + filter : ""}`,
    { signal },
  );
export const roleUsers = (domain: string, signal?: AbortSignal) =>
  invoke<{ users: User[] }>("/device-mgt/v1.0/users/list", {
    params: { domain },
    signal,
  });
export const getRole = (name: string, signal?: AbortSignal) => {
  const a = roleAddress(name);
  return invoke<Role>(a.path, { params: a.params, signal });
};
export const getRolePermissions = (name: string, signal?: AbortSignal) => {
  const a = roleAddress(name);
  return invoke<{ nodeList: PermissionNode[] }>(a.path + "/permissions", {
    params: a.params,
    signal,
  });
};
export const createRole = (data: Role) =>
  invoke(base, { method: "POST", data, validateStatus: (s) => s === 201 });
export const updateRole = (
  original: string,
  data:
    | Role
    | { roleName: string; permissions: string[]; removedPermissions: string[] },
) => {
  const a = roleAddress(original);
  return invoke(a.path, {
    method: "PUT",
    params: a.params,
    data,
    validateStatus: (s) => s === 200,
  });
};
export const deleteRole = (name: string) => {
  const a = roleAddress(name);
  return invoke(a.path, {
    method: "DELETE",
    params: a.params,
    validateStatus: (s) => s === 200,
  });
};
