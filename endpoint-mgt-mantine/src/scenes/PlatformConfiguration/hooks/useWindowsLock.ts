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
import { useCallback, useEffect, useState } from "react";
import { useAsyncResource } from "../../../hooks/useAsyncResource";
import { useSession } from "../../../contexts/SessionContext";
import {
  loadWindowsLock,
  saveWindowsLock,
} from "../../../services/api/windowsLock";
import {
  directoryFailure,
  directorySuccess,
} from "../../../components/Directory/feedback";
export function useWindowsLock() {
  const session = useSession();
  const view = session.can(["dm:metadata:view"]);
  const resource = useAsyncResource(
    useCallback(
      (signal: AbortSignal) =>
        view
          ? loadWindowsLock(signal)
          : Promise.resolve({ exists: false, values: {} }),
      [view],
    ),
  );
  const [exists, setExists] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (resource.value) setExists(resource.value.exists);
  }, [resource.value]);
  useEffect(() => {
    if (resource.error) directoryFailure(resource.error, "wlLoadError");
  }, [resource.error]);
  const save = async (values: Record<string, unknown>) => {
    if (!session.can([exists ? "dm:metadata:update" : "dm:metadata:create"]))
      return false;
    setBusy(true);
    try {
      await saveWindowsLock(values, exists);
      directorySuccess(exists ? "wlUpdated" : "wlCreated");
      setExists(true);
      return true;
    } catch (e) {
      directoryFailure(e, "wlSaveError");
      return false;
    } finally {
      setBusy(false);
    }
  };
  return { ...resource, busy, save };
}
