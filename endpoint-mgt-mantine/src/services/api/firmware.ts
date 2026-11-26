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
import { getMetadata, parseMetadata } from "./metadata";
import { firmwareDefaults, type FirmwareConfig } from "../platform/firmware";
export const loadFirmwareConfiguration = async (
  domain: string,
  signal?: AbortSignal,
) =>
  parseMetadata<FirmwareConfig>(
    await getMetadata(domain + "_FIRMWARE_CONFIGS", signal),
    firmwareDefaults,
  );
export const saveFirmwareConfiguration = (
  domain: string,
  values: FirmwareConfig,
) =>
  invoke("/device-mgt/v1.0/metadata", {
    method: "PUT",
    data: {
      metaKey: domain + "_FIRMWARE_CONFIGS",
      metaValue: JSON.stringify(values),
    },
  });
export const firmwareRoleSearch = (filter: string, signal?: AbortSignal) =>
  invoke<{ roles: string[] }>("/device-mgt/v1.0/roles", {
    params: { filter },
    signal,
  });

// GAP-31: list response envelope is not defined in the scene or owning REST contract.
export const loadFirmwareModels = (type: string, signal?: AbortSignal) =>
  invoke<unknown>(
    "/device-mgt/v1.0/device-firmware-models/device-types/" +
      encodeURIComponent(type),
    { signal },
  );
export const createFirmwareModel = (data: {
  firmwareModelName: string;
  description: string;
  deviceType: string;
}) =>
  invoke("/device-mgt/v1.0/admin/device-firmware-models", {
    method: "POST",
    data,
  });
