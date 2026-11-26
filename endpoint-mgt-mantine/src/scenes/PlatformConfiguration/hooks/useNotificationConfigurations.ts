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
import {
  listNotificationConfigurations,
  deleteNotificationConfiguration,
  saveNotificationConfiguration,
} from "../../../services/api/notificationConfiguration";
import type {
  NotificationConfiguration,
  NotificationKind,
} from "../../../services/platform/notificationConfiguration";
import { directoryFailure } from "../../../components/Directory/feedback";
export function useNotificationConfigurations() {
  const { t } = useTranslation();
  const [type, setType] = useState<NotificationKind>("operation");
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(10);
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [version, setVersion] = useState(0);
  const [edit, setEdit] = useState<
    NotificationConfiguration | null | undefined
  >();
  const [details, setDetails] = useState<NotificationConfiguration>();
  const [recipients, setRecipients] = useState<NotificationConfiguration>();
  const [remove, setRemove] = useState<NotificationConfiguration>();
  const [busy, setBusy] = useState(false);
  const resource = useAsyncResource(
    useCallback(
      (signal: AbortSignal) =>
        listNotificationConfigurations(type, page, size, filters, signal),
      [type, page, size, filters],
    ),
    version,
  );
  useEffect(() => {
    if (resource.error) directoryFailure(resource.error, "ncLoadError");
  }, [resource.error]);
  const notify = (key: string) =>
    notifications.show({ title: t("ncDone"), message: t(key), color: "green" });
  const save = async (config: NotificationConfiguration) => {
    const existing = !!edit;
    setEdit(undefined);
    try {
      await saveNotificationConfiguration(config, existing);
      notify(existing ? "ncUpdated" : "ncAdded");
      setVersion((v) => v + 1);
    } catch (e) {
      directoryFailure(e, existing ? "ncUpdateError" : "ncAddError");
    }
  };
  const confirmRemove = async () => {
    if (!remove) return;
    setBusy(true);
    try {
      await deleteNotificationConfiguration(remove.id);
      notify("ncDeleted");
      setRemove(undefined);
      setVersion((v) => v + 1);
    } catch (e) {
      directoryFailure(e, "ncDeleteError");
    } finally {
      setBusy(false);
    }
  };
  return {
    type,
    setType: (value: NotificationKind) => {
      setType(value);
      setPage(1);
      setFilters({});
    },
    page,
    size,
    setPage,
    setSize,
    search: (values: Record<string, string>) => {
      setFilters(
        Object.fromEntries(
          Object.entries(values).map(([key, value]) => [
            key === "operationCode" ? "code" : key,
            value,
          ]),
        ),
      );
      setPage(1);
    },
    resource,
    edit,
    setEdit,
    details,
    setDetails,
    recipients,
    setRecipients,
    remove,
    setRemove,
    busy,
    save,
    confirmRemove,
  };
}
