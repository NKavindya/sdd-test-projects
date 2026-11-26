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
import { ApiError } from "../api/client";
export function actionFailure(
  error: unknown,
  fallback: string,
): { message: string; color: string } {
  if (!(error instanceof ApiError) || ![400, 409].includes(error.status))
    return { message: fallback, color: "red" };
  let detail = error.detail;
  if (detail && typeof detail === "object" && "data" in detail)
    detail = detail.data;
  if (typeof detail === "string") {
    try {
      const parsed: unknown = JSON.parse(detail);
      if (
        parsed &&
        typeof parsed === "object" &&
        "message" in parsed &&
        typeof parsed.message === "string"
      )
        detail = parsed.message;
    } catch {
      /* Contract permits plain text error bodies. */
    }
  }
  if (detail && typeof detail === "object" && "message" in detail)
    detail = detail.message;
  return {
    message: typeof detail === "string" ? detail : fallback,
    color: error.status === 409 ? "yellow" : "red",
  };
}
