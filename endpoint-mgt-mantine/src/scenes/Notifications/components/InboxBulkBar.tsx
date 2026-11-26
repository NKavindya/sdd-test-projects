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
  ActionIcon,
  Button,
  Checkbox,
  Group,
  Popover,
  Stack,
  Text,
  Tooltip,
} from "@mantine/core";
import {
  IconArchive,
  IconTrash,
  IconEye,
  IconEyeOff,
} from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import type { NotificationAction } from "../../../services/notifications/types";
import type { useInbox } from "../hooks/useInbox";
export default function InboxBulkBar({
  flow,
}: {
  flow: ReturnType<typeof useInbox>;
}) {
  const { t } = useTranslation();
  const [open, setOpen] = useState<NotificationAction>();
  const entries = [
    { action: "archive", icon: <IconArchive size={19} /> },
    { action: "delete", icon: <IconTrash size={19} /> },
    { action: "read", icon: <IconEye size={19} /> },
    { action: "unread", icon: <IconEyeOff size={19} /> },
  ] as const;
  return (
    <Group justify="space-between" mb="lg">
      <Group>
        <Checkbox
          aria-label={t("selectPageNotifications")}
          checked={flow.all}
          indeterminate={
            !flow.all &&
            flow.items.some((n) => flow.selected.includes(n.notificationId))
          }
          onChange={(e) => flow.selectPage(e.currentTarget.checked)}
        />
        <Text size="sm" c={flow.selected.length ? "blue" : undefined}>
          {t(
            flow.selected.length
              ? "notificationsSelected"
              : "noNotificationsSelected",
            { count: flow.selected.length },
          )}
        </Text>
      </Group>
      <Group gap="xs">
        {entries
          .filter((e) => flow.can(e.action))
          .map((entry) => {
            const destructive =
              entry.action === "archive" || entry.action === "delete";
            const label = t(
              destructive
                ? "inboxTooltip_" +
                    entry.action +
                    (flow.selected.length ? "Selected" : "All")
                : "inboxConfirm_" + entry.action,
            );
            return (
              <Popover
                key={entry.action}
                opened={open === entry.action}
                onChange={(value) => {
                  if (!value) setOpen(undefined);
                }}
                position="bottom-end"
                withArrow
              >
                <Popover.Target>
                  <Tooltip label={label}>
                    <ActionIcon
                      variant="subtle"
                      aria-label={label}
                      disabled={
                        flow.busy || (!destructive && !flow.selected.length)
                      }
                      onClick={() => setOpen(entry.action)}
                    >
                      {entry.icon}
                    </ActionIcon>
                  </Tooltip>
                </Popover.Target>
                <Popover.Dropdown>
                  <Stack gap="xs" maw={340}>
                    <Text fw={600} size="sm">
                      {t(destructive ? "dangerZone" : "areYouSure")}
                    </Text>
                    <Text size="sm">
                      {t(
                        destructive
                          ? "inboxDanger_" + entry.action
                          : "inboxConfirm_" + entry.action,
                      )}
                    </Text>
                    <Group justify="end">
                      <Button
                        variant="default"
                        size="xs"
                        onClick={() => setOpen(undefined)}
                      >
                        {t("cancel")}
                      </Button>
                      <Button
                        size="xs"
                        onClick={() => {
                          setOpen(undefined);
                          if (
                            entry.action === "archive" ||
                            entry.action === "delete"
                          )
                            flow.setConfirmation({
                              action: entry.action,
                              ids: [...flow.selected],
                            });
                          else void flow.act(entry.action, [...flow.selected]);
                        }}
                      >
                        {t(
                          destructive
                            ? "continue"
                            : entry.action === "read"
                              ? "markAsRead"
                              : "markAsUnread",
                        )}
                      </Button>
                    </Group>
                  </Stack>
                </Popover.Dropdown>
              </Popover>
            );
          })}
      </Group>
    </Group>
  );
}
