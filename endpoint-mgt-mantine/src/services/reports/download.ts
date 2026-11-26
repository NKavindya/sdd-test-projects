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
import { request, ApiError } from "../api/client";
// GAP-5: retrieval follows Flow A; generation response field bindings remain GAP-2.
export async function pollReportFile(
  host: string,
  fileName: string,
  signal: AbortSignal,
  timeout = 120000,
  interval = 1000,
): Promise<Blob> {
  const until = Date.now() + timeout;
  const url =
    host.replace(/\/$/, "") + "/report/" + encodeURIComponent(fileName);
  while (true) {
    signal.throwIfAborted();
    try {
      return await request<Blob>(url, { responseType: "blob", signal }, false);
    } catch (error) {
      if (
        !(error instanceof ApiError) ||
        error.status !== 404 ||
        Date.now() >= until
      )
        throw error;
      await new Promise<void>((resolve, reject) => {
        const done = () => {
          signal.removeEventListener("abort", abort);
          resolve();
        };
        const timer = setTimeout(done, interval);
        const abort = () => {
          clearTimeout(timer);
          signal.removeEventListener("abort", abort);
          reject(signal.reason);
        };
        signal.addEventListener("abort", abort, { once: true });
      });
    }
  }
}
