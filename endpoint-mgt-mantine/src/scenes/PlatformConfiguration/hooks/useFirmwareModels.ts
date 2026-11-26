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
import { ApiError } from "../../../services/api/client";
import {
  loadFirmwareModels,
  createFirmwareModel,
} from "../../../services/api/firmware";
import {
  directoryFailure,
  directorySuccess,
} from "../../../components/Directory/feedback";
export function useFirmwareModels() {
  const session = useSession();
  const [platform, setPlatform] = useState("ANDROID");
  const [opened, setOpened] = useState(false);
  const [busy, setBusy] = useState(false);
  const [revision, setRevision] = useState(0);
  const view = session.can(["dm:device-firmware-models:view"]);
  const resource = useAsyncResource(
    useCallback(
      (signal: AbortSignal) =>
        view
          ? loadFirmwareModels(platform, signal)
          : Promise.resolve(undefined),
      [view, platform],
    ),
    revision,
  );
  useEffect(() => {
    if (resource.error) directoryFailure(resource.error, "fmLoadError");
  }, [resource.error]);
  const create = async (firmwareModelName: string, description: string) => {
    setBusy(true);
    try {
      await createFirmwareModel({
        firmwareModelName,
        description,
        deviceType: platform,
      });
      directorySuccess("fmCreated");
      setOpened(false);
      setRevision((v) => v + 1);
      return true;
    } catch (e) {
      directoryFailure(
        e,
        e instanceof ApiError && e.status === 409
          ? "fmExists"
          : "fmCreateError",
      );
      return false;
    } finally {
      setBusy(false);
    }
  };
  return { platform, setPlatform, opened, setOpened, busy, resource, create };
}
