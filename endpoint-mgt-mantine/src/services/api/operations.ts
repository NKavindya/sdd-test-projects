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
import type { Feature } from "./types";
export interface OperationParameter {
  id?: string;
  optional?: boolean;
  value?: string[];
  payloadValue?: string[];
  payloadKey?: string;
  display?: boolean;
  name?: string;
  key?: string;
  label?: string;
  type?: string;
  defaultValue?: unknown;
  required?: boolean;
  isRequired?: boolean;
}
export interface OperationMetadata {
  uri?: string;
  method?: string;
  scope?: string;
  uiParams?: OperationParameter[];
  [key: string]: unknown;
}
export function operationMetadata(feature: Feature): OperationMetadata {
  const entries = Array.isArray(feature.metadataEntries)
    ? feature.metadataEntries
    : [];
  const entry = entries.find((entry) => entry?.name === "operationMeta");
  let value = entry?.value ?? entries[0]?.value ?? feature.metadata;
  if (typeof value === "string") {
    try {
      value = JSON.parse(value);
    } catch {
      return {};
    }
  }
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as OperationMetadata)
    : {};
}
export function operationParameters(feature: Feature): OperationParameter[] {
  const parameters = operationMetadata(feature).uiParams ?? feature.uiParams;
  return Array.isArray(parameters) ? parameters : [];
}
export function operationDefaults(feature: Feature): Record<string, unknown> {
  const values: Record<string, unknown> = {};
  for (const parameter of operationParameters(feature)) {
    const key = parameter.payloadKey ?? parameter.key ?? parameter.name;
    if (!key) continue;
    if (parameter.defaultValue !== undefined)
      values[key] =
        parameter.type === "checkbox"
          ? String(parameter.defaultValue) === "true"
          : parameter.defaultValue;
    else if (!(key in values))
      values[key] =
        parameter.type === "checkbox"
          ? false
          : parameter.type === "select"
            ? (parameter.payloadValue?.[0] ?? parameter.value?.[0] ?? "")
            : "";
  }
  return values;
}
export function sendOperation(
  feature: Feature,
  target: Record<string, unknown>,
  type: "group",
  values: Record<string, unknown> = {},
) {
  const metadata = operationMetadata(feature);
  const uri = metadata.uri?.replace(/^\/api(?=\/)/, "");
  if (
    !uri ||
    !uri.startsWith("/") ||
    uri.startsWith("//") ||
    uri.includes("..")
  )
    return Promise.reject(new Error("Missing operation URI"));
  return invoke(uri, {
    method: metadata.method ?? "POST",
    params: { type },
    data: { ...values, ...target },
  });
}

export function deviceOperationBody(
  target: Record<string, unknown>,
  deviceType: string,
  uri: string,
  values: Record<string, unknown>,
) {
  const operation = { ...values };
  if (uri.includes("/secure-folder")) operation.command = "COMMAND_WIPE_FOLDER";
  if ("paginationRequest" in target) return { operation, ...target };
  const usesDeviceIDs =
    deviceType !== "windows" &&
    (Object.keys(operation).length > 0 ||
      uri.includes("/wipe") ||
      uri.includes("/secure-folder"));
  return {
    operation,
    [usesDeviceIDs ? "deviceIDs" : "otherIdentifiers"]: target.deviceIDs,
  };
}

export function sendDeviceOperation(
  feature: Feature,
  target: Record<string, unknown>,
  deviceType: string,
  values: Record<string, unknown>,
) {
  const uri = operationMetadata(feature).uri?.replace(/^\/api(?=\/)/, "");
  if (
    !uri ||
    !uri.startsWith("/") ||
    uri.startsWith("//") ||
    uri.includes("..")
  )
    return Promise.reject(new Error("Missing operation URI"));
  return invoke(uri, {
    method: "POST",
    params: { type: "device" },
    data: deviceOperationBody(target, deviceType, uri, values),
    validateStatus: (status) => status === 201,
  });
}
