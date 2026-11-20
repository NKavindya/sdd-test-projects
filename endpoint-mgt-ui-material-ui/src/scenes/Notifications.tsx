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
import { useState } from "react";
import {
  Box,
  Button,
  Checkbox,
  IconButton,
  Pagination,
  Stack,
  Tab,
  Tabs,
  Typography,
} from "@mui/material";
import {
  Archive,
  Delete,
  Visibility,
  VisibilityOff,
} from "@mui/icons-material";
import { useTranslation } from "react-i18next";
import dayjs from "dayjs";
import { useSession } from "../contexts/Session";
import { count, items, text } from "../services/model";
import { useResource } from "../hooks/useResource";
import {
  Confirm,
  Failure,
  Loading,
  Permission,
  useNotice,
} from "../components/Feedback";
import { Empty, Page } from "../components/Page";
export default function Notifications() {
  const { api, can, username } = useSession();
  const { t } = useTranslation();
  const notice = useNotice();
  const [tab, setTab] = useState(0);
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState<string[]>([]);
  const [action, setAction] = useState("");
  const [one, setOne] = useState<string>();
  const base = "/realtime-notification-mgt/v1.0/notifications";
  const resource = useResource(
    () =>
      can("dm:notifications:view")
        ? api.send("POST", base + "/user-notifications", {
            username,
            ...(tab ? { isRead: false } : {}),
            offset: page * 15,
            limit: 15,
          })
        : Promise.resolve(undefined),
    [tab, page],
  );
  const rows = items(resource.data);
  const mutate = async () => {
    const ids = one ? [Number(one)] : selected.map(Number);
    if (action === "read" || action === "unread")
      await api.send("PUT", base + "/action", {
        username,
        notificationIds: ids,
        isRead: action === "read",
      });
    else if (action === "archive")
      await api.send(
        "POST",
        base + (ids.length ? "/archive-selected" : "/archive-all"),
        { username, ...(ids.length ? { notificationIds: ids } : {}) },
      );
    else
      await api.send(
        "DELETE",
        base + "/user-notifications" + (ids.length ? "" : "/all"),
        { username, ...(ids.length ? { notificationIds: ids } : {}) },
      );
    setSelected([]);
    setOne(undefined);
    if (action === "archive" || action === "delete") setPage(0);
    resource.reload();
    notice(
      t(
        action === "archive"
          ? "Archived the notification successfully"
          : action === "delete"
            ? "Deleted the notification successfully"
            : "Marked the notification as 'READ'",
      ),
    );
  };
  if (!can("dm:notifications:view")) return <Permission />;
  return (
    <Page
      title="Notifications"
      actions={
        <Tabs
          value={tab}
          onChange={(_, tab) => {
            setTab(tab);
            setPage(0);
          }}
        >
          <Tab label={t("All Notifications")} />
          <Tab label={t("Unread Notifications")} />
        </Tabs>
      }
    >
      {resource.loading ? (
        <Loading />
      ) : resource.error ? (
        <Failure error={resource.error} />
      ) : !rows.length ? (
        <Empty title="There are no Notification to show" />
      ) : (
        <>
          <Stack direction="row" sx={{ alignItems: "center", gap: 1 }}>
            <Checkbox
              slotProps={{ input: { "aria-label": t("Select all") } }}
              checked={rows.every((row) =>
                selected.includes(text(row.notificationId)),
              )}
              onChange={(_, checked) =>
                setSelected(
                  checked ? rows.map((row) => text(row.notificationId)) : [],
                )
              }
            />
            <Typography sx={{ flex: 1 }}>
              {selected.length
                ? `${selected.length} ${t("Notification(s) Selected")}`
                : t("No Notifications Selected")}
            </Typography>
            {[
              ["archive", "dm:notif:archive", <Archive />],
              ["delete", "dm:notif:delete", <Delete />],
              ["read", "dm:notif:mark-checked", <Visibility />],
              ["unread", "dm:notif:mark-checked", <VisibilityOff />],
            ].map(
              ([action, scope, icon]) =>
                can(String(scope)) && (
                  <IconButton
                    key={String(action)}
                    aria-label={t(String(action))}
                    disabled={
                      ["read", "unread"].includes(String(action)) &&
                      !selected.length
                    }
                    onClick={() => {
                      setOne(undefined);
                      setAction(String(action));
                    }}
                  >
                    {icon}
                  </IconButton>
                ),
            )}
          </Stack>
          {rows.map((row) => (
            <Box
              key={text(row.notificationId)}
              sx={{
                p: 2,
                my: 1,
                borderRadius: 2,
                bgcolor: row.actionType === "UNREAD" ? "#f0f6fa" : "#fafafa",
                border: "1px solid #edf0f2",
              }}
            >
              <Stack direction="row" sx={{ gap: 2, alignItems: "center" }}>
                <Box sx={{ flex: 1 }}>
                  <Typography
                    sx={{ fontWeight: row.actionType === "UNREAD" ? 600 : 400 }}
                  >
                    {text(row.description)}
                  </Typography>
                  <Typography color="text.secondary" sx={{ fontSize: 12 }}>
                    {dayjs(text(row.createdTimestamp)).fromNow()}
                  </Typography>
                </Box>
                <Checkbox
                  slotProps={{ input: { "aria-label": t("Select") } }}
                  checked={selected.includes(text(row.notificationId))}
                  onChange={(_, checked) =>
                    setSelected(
                      checked
                        ? [...selected, text(row.notificationId)]
                        : selected.filter(
                            (id) => id !== text(row.notificationId),
                          ),
                    )
                  }
                />
                <Button
                  disabled={!can("dm:notif:mark-checked")}
                  onClick={() => {
                    setOne(text(row.notificationId));
                    setAction(row.actionType === "UNREAD" ? "read" : "unread");
                  }}
                >
                  {t(
                    row.actionType === "UNREAD"
                      ? "Mark as read"
                      : "Mark as unread",
                  )}
                </Button>
              </Stack>
            </Box>
          ))}
          <Pagination
            count={Math.max(1, Math.ceil(count(resource.data) / 15))}
            page={page + 1}
            onChange={(_, page) => setPage(page - 1)}
          />
        </>
      )}
      {action && (
        <Confirm
          title={
            action === "archive"
              ? "Archive"
              : action === "delete"
                ? "Delete"
                : action === "read"
                  ? "Mark as read"
                  : "Mark as unread"
          }
          body={
            action === "archive"
              ? "This action will archive the selected notifications"
              : action === "delete"
                ? "This action will permanently delete the selected notifications"
                : "Are you sure?"
          }
          phrase={["archive", "delete"].includes(action) ? username : undefined}
          onClose={() => setAction("")}
          onConfirm={mutate}
        />
      )}
    </Page>
  );
}
