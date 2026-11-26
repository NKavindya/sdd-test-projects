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
import axios, { AxiosError, type AxiosRequestConfig } from "axios";
import type { RuntimeConfig } from "./types";
export class ApiError extends Error {
  constructor(
    public status: number,
    public detail: unknown,
  ) {
    super(`HTTP ${status}`);
    this.name = "ApiError";
  }
}
let runtime: RuntimeConfig;
let onUnauthorized: (() => void) | undefined;
export function configureClient(
  config: RuntimeConfig,
  unauthorized: () => void,
) {
  runtime = config;
  onUnauthorized = unauthorized;
}
export async function request<T>(
  url: string,
  options: AxiosRequestConfig = {},
  intercept = true,
): Promise<T> {
  try {
    const response = await axios({ url, withCredentials: true, ...options });
    return response.data as T;
  } catch (error) {
    if (axios.isCancel(error)) throw error;
    const failure = error as AxiosError;
    const status = failure.response?.status ?? 0;
    if (status === 401 && intercept && !location.pathname.endsWith("/login")) {
      onUnauthorized?.();
      return new Promise<T>(() => {});
    }
    throw new ApiError(status, failure.response?.data);
  }
}
export async function invoke<T>(
  path: string,
  options: AxiosRequestConfig = {},
): Promise<T> {
  const response = await request<{ data: T }>(
    runtime.serverConfig.invoker.uri + path,
    options,
  );
  return response.data;
}
export async function loadConfig(): Promise<RuntimeConfig> {
  const config = await request<RuntimeConfig>(
    "/endpoint-mgt/public/conf/config.json",
    {},
    false,
  );
  if (
    !config.serverConfig?.invoker?.uri ||
    !config.serverConfig.userUri ||
    !Array.isArray(config.analyticEnabledDomains)
  )
    throw new Error("Invalid configuration");
  return config;
}

export function recoverUnauthorized() {
  onUnauthorized?.();
}

export const invokeBlob = (path: string, signal?: AbortSignal) =>
  request<Blob>(runtime.serverConfig.invoker.uri + path, {
    responseType: "blob",
    signal,
  });
