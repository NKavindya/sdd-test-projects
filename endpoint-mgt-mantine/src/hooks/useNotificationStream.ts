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
import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { notifications } from "@mantine/notifications";
import { useTranslation } from "react-i18next";
import { useSession } from "../contexts/SessionContext";
import { subscribeNotifications } from "../services/api/notificationStream";
import { request } from "../services/api/client";
export function useNotificationStream() {
  const session = useSession();
  const { t } = useTranslation();
  const location = useLocation();
  const route = useRef(location.pathname);
  const translate = useRef(t);
  const [unread, setUnread] = useState(0);
  const [refreshPrompt, setRefreshPrompt] = useState(false);
  const enabled = session.can(["dm:notifications:view"]);
  const username = session.username;
  const userUri = session.config.serverConfig.userUri;
  useEffect(() => {
    route.current = location.pathname;
    if (location.pathname !== "/notifications") setRefreshPrompt(false);
  }, [location.pathname]);
  useEffect(() => {
    translate.current = t;
  }, [t]);
  useEffect(() => {
    setUnread(0);
    if (!enabled) return;
    let checking = false;
    return subscribeNotifications(
      (payload) => {
        if (typeof payload.unreadCount === "number")
          setUnread(payload.unreadCount);
        if (payload.message) {
          notifications.show({
            title: translate.current("newNotificationTitle"),
            message: payload.message,
            color: "blue",
            position: "bottom-right",
            autoClose: 5000,
            style: { background: "var(--mantine-color-blue-0)" },
          });
          if (
            payload.message !== "Connected to notification service." &&
            route.current === "/notifications"
          )
            setRefreshPrompt(true);
        }
      },
      () =>
        notifications.show({
          title: translate.current("error"),
          message: translate.current("notificationStreamParseError"),
          color: "red",
        }),
      () => {
        if (checking) return;
        checking = true;
        void request(userUri, {
          method: "POST",
          data: new URLSearchParams({ platform: "entgra" }),
        })
          .catch(() => {})
          .finally(() => {
            checking = false;
          });
      },
    );
  }, [enabled, username, userUri]);
  return { unread, refreshPrompt, dismiss: () => setRefreshPrompt(false) };
}
