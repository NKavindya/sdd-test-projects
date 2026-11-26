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
export const searchUsernames = (filter: string, signal?: AbortSignal) =>
  invoke<string[] | { users?: string[]; usernames?: string[] }>(
    "/device-mgt/v1.0/users/search/usernames",
    { params: { filter, domain: "all" }, signal },
  ).then((result) =>
    Array.isArray(result) ? result : (result.users ?? result.usernames ?? []),
  );

import type { User, UserProfile } from "../directory/types";
import { splitStore, directoryOffset } from "../directory/types";
const usersPath = "/device-mgt/v1.0/users";
export const listUsers = (
  page: number,
  size: number,
  filters: Record<string, string>,
  signal?: AbortSignal,
) =>
  invoke<{ users: User[]; count: number }>(usersPath + "/search", {
    params: { offset: directoryOffset(page), limit: size, ...filters },
    signal,
  });
export const userStores = (signal?: AbortSignal) =>
  invoke<{ userStores: string[] }>(usersPath + "/user-stores", { signal });
export const userRoles = (username: string, signal?: AbortSignal) =>
  invoke<{ roles: string[] }>(usersPath + "/roles", {
    params: splitStore(username),
    signal,
  });
export const roleOptions = (store: string, signal?: AbortSignal) =>
  invoke<{ roles: string[] }>("/device-mgt/v1.0/roles", {
    params: { "user-store": store, limit: 100 },
    signal,
  });
export const createUser = (
  data: UserProfile & { username: string; password: string },
) =>
  invoke(usersPath, { method: "POST", data, validateStatus: (s) => s === 201 });
export const updateUser = (username: string, data: UserProfile) =>
  invoke(usersPath, {
    method: "PUT",
    params: splitStore(username),
    data,
    validateStatus: (s) => s === 200,
  });
export const deleteUser = (username: string) =>
  invoke(usersPath, {
    method: "DELETE",
    params: splitStore(username),
    validateStatus: (s) => s === 200,
  });
export const resetUserPassword = (username: string, newPassword: string) =>
  invoke("/device-mgt/v1.0/admin/users/credentials", {
    method: "POST",
    params: splitStore(username),
    data: { newPassword },
    validateStatus: (s) => s === 200,
  });
export const inviteUsers = (
  usernames: string[],
  deviceEnrollmentTypes: { deviceType: string; enrollmentType: string[] }[],
) =>
  invoke(usersPath + "/send-invitation", {
    method: "POST",
    data: { usernames, deviceEnrollmentTypes },
    validateStatus: (s) => s === 200,
  });
export const getUserClaims = (username: string, signal?: AbortSignal) =>
  invoke<Record<string, string>>(usersPath + "/claims", {
    params: splitStore(username),
    signal,
  });
export const saveUserClaims = (username: string, data: string[]) =>
  invoke(usersPath + "/claims", {
    method: "PUT",
    params: splitStore(username),
    data,
    validateStatus: (s) => s === 200,
  });
