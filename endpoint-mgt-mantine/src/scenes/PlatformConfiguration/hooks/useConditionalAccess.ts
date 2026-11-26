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
import { notifications } from "@mantine/notifications";
import { useTranslation } from "react-i18next";
import {
  ceaDefinition,
  getCeaPolicy,
  writeCeaPolicy,
  syncCea,
  deleteCea,
} from "../../../services/api/cea";
import type {
  CeaPolicy,
  CeaServer,
  CeaValues,
} from "../../../services/platform/cea";
export function useConditionalAccess() {
  const { t } = useTranslation();
  const [servers, setServers] = useState<CeaServer[]>();
  const [selected, setSelected] = useState("");
  const [policy, setPolicy] = useState<CeaPolicy | null>(null);
  const [busy, setBusy] = useState(false);
  const [version, setVersion] = useState(0);
  const notify = (key: string, error = false) =>
    notifications.show({
      title: t(error ? "error" : "success"),
      message: t(key),
      color: error ? "red" : "green",
      autoClose: 10000,
    });
  useEffect(() => {
    const controller = new AbortController();
    ceaDefinition(controller.signal)
      .then((result) => {
        setServers(result.serverUIConfigurations);
        setSelected(result.serverUIConfigurations[0]?.key ?? "");
      })
      .catch(() => {
        if (!controller.signal.aborted)
          notifications.show({
            title: t("error"),
            message: t("pcCeaUiError"),
            color: "red",
            autoClose: 10000,
          });
      });
    getCeaPolicy(controller.signal)
      .then((value) => {
        setPolicy(value);
        setVersion((v) => v + 1);
      })
      .catch(() => {
        if (!controller.signal.aborted)
          notifications.show({
            title: t("error"),
            message: t("pcCeaLoadError"),
            color: "red",
            autoClose: 10000,
          });
      });
    return () => controller.abort();
  }, [t]);
  const sync = async () => {
    setBusy(true);
    try {
      await syncCea();
      notify("pcCeaSyncSuccess");
    } catch {
      notify("pcCeaSyncError", true);
    } finally {
      setBusy(false);
    }
  };
  const save = async (values: CeaValues) => {
    const server = servers?.find((s) => s.key === selected);
    if (!server) return;
    const exists = !!policy;
    setBusy(true);
    try {
      const result = await writeCeaPolicy(server, values, exists);
      setPolicy(result);
      setVersion((v) => v + 1);
      notify(exists ? "pcCeaUpdated" : "pcCeaCreated");
      if (!exists) {
        try {
          await syncCea();
          notify("pcCeaSyncSuccess");
        } catch {
          notify("pcCeaSyncError", true);
        }
      }
    } catch {
      notify(exists ? "pcCeaUpdateError" : "pcCeaCreateError", true);
    } finally {
      setBusy(false);
    }
  };
  const remove = async () => {
    setBusy(true);
    try {
      await deleteCea();
      setPolicy(null);
      setVersion((v) => v + 1);
      notify("pcCeaDeleted");
    } catch {
      notify("pcCeaDeleteError", true);
    } finally {
      setBusy(false);
    }
  };
  return {
    servers,
    selected,
    setSelected,
    policy,
    busy,
    save,
    sync,
    remove,
    version,
  };
}
