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
import { useEffect, useState } from "react";
import { ApiError } from "../services/api/client";
export function useAsyncResource<T>(
  load: (signal: AbortSignal) => Promise<T>,
  refreshKey: number = 0,
) {
  const [result, setResult] = useState<{
    value?: T;
    loading: boolean;
    error?: unknown;
  }>({ loading: true });
  useEffect(() => {
    const controller = new AbortController();
    setResult((previous) => ({ ...previous, loading: true, error: undefined }));
    load(controller.signal)
      .then((value) => {
        if (!controller.signal.aborted) setResult({ value, loading: false });
      })
      .catch((error) => {
        if (!controller.signal.aborted)
          setResult((previous) => ({ ...previous, loading: false, error }));
      });
    return () => controller.abort();
  }, [load, refreshKey]);
  return {
    ...result,
    forbidden: result.error instanceof ApiError && result.error.status === 403,
  };
}
