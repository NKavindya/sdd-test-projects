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
import {
  listInbox,
  changeNotifications,
} from "../../../services/api/notifications";
import type { NotificationAction } from "../../../services/notifications/types";
export function useInbox() {
  const { t } = useTranslation();
  const session = useSession();
  const [page, setPage] = useState(1);
  const [unread, setUnread] = useState(false);
  const [selected, setSelected] = useState<number[]>([]);
  const [revision, setRevision] = useState(0);
  const [busy, setBusy] = useState(false);
  const [confirmation, setConfirmation] = useState<{
    action: "archive" | "delete";
    ids: number[];
  }>();
  const username = session.username;
  const load = useCallback(
    (signal: AbortSignal) => listInbox(username, page, unread, signal),
    [username, page, unread],
  );
  const resource = useAsyncResource(load, revision);
  useEffect(() => {
    if (resource.error)
      notifications.show({
        title: t("error"),
        message: t("inboxLoadError"),
        color: "red",
        autoClose: 10000,
      });
  }, [resource.error, t]);
  const items = resource.error ? [] : (resource.value?.notifications ?? []);
  const all =
    !!items.length && items.every((n) => selected.includes(n.notificationId));
  async function act(action: NotificationAction, ids: number[]) {
    setBusy(true);
    const kind = action === "read" || action === "unread" ? "mark" : action;
    try {
      await changeNotifications(username, ids, action);
      notifications.show({
        title: t("success"),
        message: t("inboxSuccess_" + kind),
        color: "green",
        autoClose: 3000,
      });
      setSelected([]);
      if (kind !== "mark") setPage(1);
      setRevision((v) => v + 1);
      setConfirmation(undefined);
    } catch {
      notifications.show({
        title: t("error"),
        message: t("inboxError_" + kind),
        color: "red",
        autoClose: 10000,
      });
    } finally {
      setBusy(false);
    }
  }
  const can = (action: NotificationAction) =>
    session.can([
      action === "read" || action === "unread"
        ? "dm:notif:mark-checked"
        : action === "archive"
          ? "dm:notif:archive"
          : "dm:notif:delete",
    ]);
  return {
    page,
    setPage,
    unread,
    filter: (value: boolean) => {
      setUnread(value);
      setPage(1);
    },
    selected,
    all,
    items,
    resource,
    busy,
    confirmation,
    setConfirmation,
    username,
    can,
    act,
    toggle: (id: number) =>
      setSelected((old) =>
        old.includes(id) ? old.filter((n) => n !== id) : [...old, id],
      ),
    selectPage: (value: boolean) =>
      setSelected((old) =>
        value
          ? [...new Set([...old, ...items.map((n) => n.notificationId)])]
          : old.filter((id) => !items.some((n) => n.notificationId === id)),
      ),
  };
}
