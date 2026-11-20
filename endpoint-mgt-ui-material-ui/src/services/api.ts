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
import type { Config } from "./config";
import { record, text } from "./model";
export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
export function createApi(config: Config, expired: () => void) {
  const client = axios.create({
    withCredentials: true,
    timeout: 30000,
    paramsSerializer: { indexes: null },
  });
  client.interceptors.response.use(
    (response) => response,
    (error) => {
      if (axios.isAxiosError(error) && error.response?.status === 401)
        expired();
      return Promise.reject(error);
    },
  );
  async function request<T = unknown>(
    method: string,
    path: string,
    data?: unknown,
    options: AxiosRequestConfig = {},
  ): Promise<T> {
    try {
      const response = await client.request({
        method,
        url: path,
        data,
        ...options,
      });
      const payload: unknown = response.data;
      return (
        payload && typeof payload === "object" && Object.hasOwn(payload, "data")
          ? record(payload).data
          : payload
      ) as T;
    } catch (error) {
      if (axios.isCancel(error)) throw error;
      const failure = error as AxiosError;
      const wrapped = record(failure.response?.data);
      const backend = record(wrapped.data);
      throw new ApiError(
        failure.response?.status ?? 0,
        text(
          backend.message ??
            wrapped.message ??
            (typeof wrapped.data === "string" ? wrapped.data : undefined),
        ),
      );
    }
  }
  return {
    handler: request,
    get: <T = unknown>(
      path: string,
      params?: Record<string, unknown>,
      signal?: AbortSignal,
    ) =>
      request<T>("GET", config.serverConfig.invoker.uri + path, undefined, {
        params,
        signal,
      }),
    send: <T = unknown>(
      method: string,
      path: string,
      data?: unknown,
      params?: Record<string, unknown>,
    ) =>
      request<T>(method, config.serverConfig.invoker.uri + path, data, {
        params,
      }),
    direct: request,
  };
}
export type Api = ReturnType<typeof createApi>;
export const dm = "/device-mgt/v1.0";
