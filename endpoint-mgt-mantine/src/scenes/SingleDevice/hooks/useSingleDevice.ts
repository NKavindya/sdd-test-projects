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
import { notifications } from "@mantine/notifications";
import { useTranslation } from "react-i18next";
import { useSession } from "../../../contexts/SessionContext";
import { useAsyncResource } from "../../../hooks/useAsyncResource";
import { getDevice } from "../../../services/api/singleDevice";
export function useSingleDevice(type: string, id: string) {
  const { t } = useTranslation();
  const { config } = useSession();
  const [revision, setRevision] = useState(0);
  const load = useCallback(
    (signal: AbortSignal) => {
      void revision;
      return getDevice(type, id, signal);
    },
    [type, id, revision],
  );
  const resource = useAsyncResource(load);
  const reload = useCallback(() => setRevision((value) => value + 1), []);
  useEffect(() => {
    if (resource.error)
      notifications.show({
        title: t("error"),
        message: t("deviceDetailsError"),
        color: "red",
        autoClose: 10000,
      });
  }, [resource.error, t]);
  useEffect(() => {
    if (!config.refreshSingleDeviceView) return;
    const timer = setInterval(reload, config.singleDeviceViewRefreshInterval);
    return () => clearInterval(timer);
  }, [
    config.refreshSingleDeviceView,
    config.singleDeviceViewRefreshInterval,
    reload,
  ]);
  return { ...resource, reload };
}
