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
  ConfigurationEntry,
  PlatformGroup,
} from "../platform/configuration";
export const platformPath = (group: PlatformGroup) =>
  "/device-mgt/" +
  (["android", "ios", "windows"].includes(group) ? group + "/" : "") +
  "v1.0/configuration";
export const loadPlatform = (group: PlatformGroup, signal?: AbortSignal) =>
  invoke<{ configuration: ConfigurationEntry[] }>(platformPath(group), {
    signal,
  });
export const savePlatform = (
  group: PlatformGroup,
  configuration: ConfigurationEntry[],
) =>
  invoke(platformPath(group), {
    method: "PUT",
    data: {
      ...(["android", "ios"].includes(group) ? { type: group } : {}),
      configuration,
    },
  });
