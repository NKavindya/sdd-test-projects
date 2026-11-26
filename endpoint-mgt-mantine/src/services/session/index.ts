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
import { request, invoke } from "../api/client";
import type { RuntimeConfig, UiConfig, Branding, Feature } from "../api/types";
export const getUiConfig = (config: RuntimeConfig) =>
  request<UiConfig>(config.serverConfig.appUiConfigUri, {}, false);
export async function probe(config: RuntimeConfig) {
  const body = await request<{ data: string }>(
    config.serverConfig.userUri,
    { method: "POST", data: new URLSearchParams({ platform: "entgra" }) },
    false,
  );
  if (typeof body.data !== "string") throw new Error("Invalid session");
  return body.data;
}
export async function getScopes(config: RuntimeConfig) {
  const body = await request<{ data: { userScopes: string } }>(
    config.serverConfig.scopeUri,
    {},
    false,
  );
  if (typeof body.data?.userScopes !== "string")
    throw new Error("Invalid scopes");
  return body.data.userScopes.split(/\s+/).filter(Boolean);
}
export const getBranding = () =>
  invoke<Branding>("/device-mgt/v1.0/whitelabel");
export const getFeatures = (type: string) =>
  invoke<Feature[]>(
    `/device-mgt/v1.0/device-types/${encodeURIComponent(type.toLowerCase())}/features?featureType=operation`,
  );
export const login = (
  config: RuntimeConfig,
  username: string,
  password: string,
) =>
  request(
    config.serverConfig.loginUri,
    { method: "POST", data: new URLSearchParams({ username, password }) },
    false,
  );
export async function logout(config: RuntimeConfig, sso: boolean) {
  await request(config.serverConfig.logoutUri, { method: "POST" }, false);
  if (sso)
    await request(config.serverConfig.ssoLogoutUri, { method: "POST" }, false);
  location.assign("/endpoint-mgt/login");
}
export const changePassword = (oldPassword: string, newPassword: string) =>
  invoke("/device-mgt/v1.0/users/credentials", {
    method: "PUT",
    data: { oldPassword, newPassword },
  });
