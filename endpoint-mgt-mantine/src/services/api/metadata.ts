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
import { invoke, ApiError } from "./client";
export interface MetadataEntry {
  metaKey: string;
  metaValue: string;
  dataType?: string;
}
export async function getMetadata(
  key: string,
  signal?: AbortSignal,
): Promise<MetadataEntry | null> {
  try {
    return await invoke<MetadataEntry | null>(
      `/device-mgt/v1.0/metadata/${encodeURIComponent(key)}`,
      { signal },
    );
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}
export function saveMetadata(key: string, value: unknown, existing: boolean) {
  return invoke("/device-mgt/v1.0/metadata", {
    method: existing ? "PUT" : "POST",
    data: {
      metaKey: key,
      metaValue: JSON.stringify(value),
      dataType: "STRING",
    },
  });
}
export function deleteMetadata(key: string) {
  return invoke(`/device-mgt/v1.0/metadata/${encodeURIComponent(key)}`, {
    method: "DELETE",
  });
}
export function parseMetadata<T>(
  entry: MetadataEntry | null | undefined,
  fallback: T,
): T {
  if (!entry?.metaValue) return fallback;
  return JSON.parse(entry.metaValue) as T;
}
