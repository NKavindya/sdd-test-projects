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
import { invoke, request } from "./client";
import type { ThemeForm, ThemeResponse } from "../platform/theme";
import { themePayload } from "../platform/theme";
export const loadTheme = () =>
  invoke<ThemeResponse>("/device-mgt/v1.0/whitelabel");
export const saveTheme = (form: ThemeForm) =>
  invoke("/device-mgt/v1.0/whitelabel", {
    method: "PUT",
    data: themePayload(form),
  });
export const resetTheme = () =>
  invoke("/device-mgt/v1.0/whitelabel/reset", { method: "PUT" });
// Explicit public whitelabel image resources; same asset paths used by the shell.
export const themeImage = (domain: string, name: string) =>
  request<Blob>(
    "/api/device-mgt/v1.0/whitelabel/" +
      encodeURIComponent(domain) +
      "/" +
      name,
    { responseType: "blob" },
  );
