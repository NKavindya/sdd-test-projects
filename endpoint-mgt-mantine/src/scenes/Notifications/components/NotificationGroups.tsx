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
import {
  Accordion,
  ActionIcon,
  Checkbox,
  Group,
  Menu,
  Paper,
  Stack,
  Text,
} from "@mantine/core";
import { IconDotsVertical, IconExclamationCircle } from "@tabler/icons-react";
import dayjs from "dayjs";
import { useTranslation } from "react-i18next";
import {
  newNotification,
  unreadNotification,
} from "../../../services/notifications/types";
import { relativeTime } from "../../../services/utils/dates";
import type { useInbox } from "../hooks/useInbox";
export default function NotificationGroups({
  flow,
}: {
  flow: ReturnType<typeof useInbox>;
}) {
  const { t, i18n } = useTranslation();
  const groups = flow.items.reduce<Record<string, typeof flow.items>>(
    (result, item) => {
      const key = dayjs(item.createdTimestamp).format("YYYY-MM-DD");
      (result[key] ??= []).push(item);
      return result;
    },
    {},
  );
  return (
    <Accordion multiple defaultValue={Object.keys(groups)} variant="default">
      {Object.entries(groups).map(([date, items]) => (
        <Accordion.Item key={date} value={date}>
          <Accordion.Control>
            {dayjs(date)
              .locale(i18n.language.slice(0, 2))
              .format("MMM DD, YYYY ddd")}
          </Accordion.Control>
          <Accordion.Panel>
            <Stack gap="sm">
              {items?.map((item) => (
                <Paper
                  key={item.notificationId}
                  p="md"
                  radius="sm"
                  bg={
                    flow.selected.includes(item.notificationId)
                      ? "blue.1"
                      : unreadNotification(item)
                        ? "blue.0"
                        : undefined
                  }
                >
                  <Group justify="space-between" wrap="nowrap" align="start">
                    <Stack gap="sm" style={{ flex: 1 }}>
                      <Text size="sm" fw={unreadNotification(item) ? 600 : 400}>
                        {item.description}
                      </Text>
                      <Group gap="md">
                        <Text size="xs" c="dimmed">
                          {Date.now() -
                            new Date(item.createdTimestamp).getTime() <
                          60000
                            ? t("inboxLessThanMinute")
                            : relativeTime(
                                new Date(item.createdTimestamp).getTime(),
                                i18n.language,
                              )}
                        </Text>
                        {newNotification(item) && (
                          <Group gap={4}>
                            <IconExclamationCircle
                              size={13}
                              color="var(--mantine-color-blue-6)"
                            />
                            <Text size="xs" c="blue">
                              {t("newNotificationTitle")}
                            </Text>
                          </Group>
                        )}
                      </Group>
                    </Stack>
                    <Group gap="xs">
                      <Checkbox
                        radius="xl"
                        aria-label={t("selectNotification", {
                          id: item.notificationId,
                        })}
                        checked={flow.selected.includes(item.notificationId)}
                        onChange={() => flow.toggle(item.notificationId)}
                      />
                      <Menu position="bottom-end">
                        <Menu.Target>
                          <ActionIcon
                            variant="subtle"
                            aria-label={t("notificationMenu", {
                              id: item.notificationId,
                            })}
                          >
                            <IconDotsVertical size={17} />
                          </ActionIcon>
                        </Menu.Target>
                        <Menu.Dropdown>
                          {flow.can("read") && (
                            <Menu.Item
                              onClick={() =>
                                void flow.act(
                                  unreadNotification(item) ? "read" : "unread",
                                  [item.notificationId],
                                )
                              }
                            >
                              {t(
                                unreadNotification(item)
                                  ? "markAsRead"
                                  : "markAsUnread",
                              )}
                            </Menu.Item>
                          )}
                          {flow.can("archive") && (
                            <Menu.Item
                              onClick={() =>
                                flow.setConfirmation({
                                  action: "archive",
                                  ids: [item.notificationId],
                                })
                              }
                            >
                              {t("inboxArchiveAction")}
                            </Menu.Item>
                          )}
                          {flow.can("delete") && (
                            <Menu.Item
                              color="red"
                              onClick={() =>
                                flow.setConfirmation({
                                  action: "delete",
                                  ids: [item.notificationId],
                                })
                              }
                            >
                              {t("inboxDeleteAction")}
                            </Menu.Item>
                          )}
                        </Menu.Dropdown>
                      </Menu>
                    </Group>
                  </Group>
                </Paper>
              ))}
            </Stack>
          </Accordion.Panel>
        </Accordion.Item>
      ))}
    </Accordion>
  );
}
