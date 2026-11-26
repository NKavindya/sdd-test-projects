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
import { useAsyncResource } from "../../../hooks/useAsyncResource";
import { useSession } from "../../../contexts/SessionContext";
import {
  loadFirmwareConfiguration,
  saveFirmwareConfiguration,
  firmwareRoleSearch,
} from "../../../services/api/firmware";
import type { FirmwareConfig } from "../../../services/platform/firmware";
import { directoryFailure } from "../../../components/Directory/feedback";
export function useFirmwareConfiguration() {
  const session = useSession();
  const { t } = useTranslation();
  const resource = useAsyncResource(
    useCallback(
      (signal: AbortSignal) =>
        loadFirmwareConfiguration(session.domain, signal),
      [session.domain],
    ),
  );
  const [busy, setBusy] = useState(false);
  const [query, setQuery] = useState("");
  const [roles, setRoles] = useState<string[]>([]);
  const rolesView = session.can(["rm:roles:view"]);
  useEffect(() => {
    if (resource.error)
      notifications.show({
        title: t("error"),
        message: t("error"),
        color: "red",
      });
  }, [resource.error, t]);
  useEffect(() => {
    if (!query || !rolesView) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      void firmwareRoleSearch(query, controller.signal)
        .then((v) => {
          if (!controller.signal.aborted) setRoles(v.roles);
        })
        .catch((e) => {
          if (!controller.signal.aborted) directoryFailure(e, "fwRoleError");
        });
    }, 512);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, rolesView]);
  const save = async (values: FirmwareConfig) => {
    if (!session.can(["dm:metadata:update"])) return;
    setBusy(true);
    try {
      await saveFirmwareConfiguration(session.domain, values);
      notifications.show({
        title: t("success"),
        message: t("fwSaved"),
        color: "green",
        autoClose: 10000,
      });
    } catch {
      notifications.show({
        title: t("error"),
        message: t("error"),
        color: "red",
      });
    } finally {
      setBusy(false);
    }
  };
  return {
    ...resource,
    busy,
    query,
    setQuery,
    roles,
    save,
    canUpdate: session.can(["dm:metadata:update"]),
  };
}
