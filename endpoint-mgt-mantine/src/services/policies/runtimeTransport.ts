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
import type { AxiosRequestConfig } from "axios";
import { invoke } from "../api/client";
// Runtime widget URLs must remain within mapped managed resources. Unmapped
// plugin/store paths are GAP-2/GAP-19 surfaces; schema cannot bypass that boundary.
const allowed = [
  /^\/application-mgt-store\/v1\.0\/applications\/(apps|firmwares|favourite)$/,
  /^\/application-mgt-publisher\/v1\.0\/applications$/,
  /^\/device-mgt\/v1\.0\/(configuration|metadata(?:\/[^/]+)?|roles(?:\/[^/]+)?|users\/search\/usernames|groups(?:\/hierarchy)?|devices\/search-devices|devices\/[^/]+\/[^/]+\/applications|device-types\/[^/]+\/features)$/,
  /^\/device-mgt\/(android|ios|windows)\/v1\.0\/configuration(?:\/policy-ui)?$/,
];
export class UnmappedWidgetEndpoint extends Error {
  constructor() {
    super("unmappedWidgetEndpoint");
  }
}
export function invokeWidget<T>(
  url: string,
  options: AxiosRequestConfig = {},
): Promise<T> {
  const method = String(options.method ?? "GET").toUpperCase();
  const path = url.replace(/^\/api(?=\/)/, "");
  if (
    (method !== "GET" &&
      !(
        method === "POST" &&
        (path.split("?")[0] === "/device-mgt/v1.0/devices/search-devices" ||
          /^\/application-mgt-store\/v1\.0\/applications\/(apps|firmwares|favourite)$/.test(
            path.split("?")[0],
          ) ||
          path.split("?")[0] === "/application-mgt-publisher/v1.0/applications")
      )) ||
    !path.startsWith("/") ||
    path.startsWith("//") ||
    path.includes("..") ||
    !allowed.some((pattern) => pattern.test(path.split("?")[0]))
  )
    return Promise.reject(new UnmappedWidgetEndpoint());
  return invoke<T>(path, options);
}
