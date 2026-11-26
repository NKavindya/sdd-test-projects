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
  Anchor,
  Button,
  Card,
  Group,
  Popover,
  Stack,
  Text,
  Title,
  Tooltip,
} from "@mantine/core";
import { IconPencil, IconSettings, IconTrash } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import type { NotificationConfiguration } from "../../../services/platform/notificationConfiguration";
export default function NotificationConfigCard({
  config,
  onEdit,
  onDetails,
  onRecipients,
  onDelete,
}: {
  config: NotificationConfiguration;
  onEdit: () => void;
  onDetails: () => void;
  onRecipients: () => void;
  onDelete: () => void;
}) {
  const { t } = useTranslation();
  const [confirm, setConfirm] = useState(false);
  return (
    <Card withBorder p="lg">
      <Stack>
        <Title order={4}>{config.code}</Title>
        <Text size="sm">{config.name}</Text>
        <Text size="sm" c="dimmed">
          {config.description}
        </Text>
        <Text size="xs">
          {t("ncConfiguredBy")} : {config.configuredBy?.user ?? "-"}
        </Text>
        <Group justify="space-between">
          <Anchor component="button" size="sm" onClick={onRecipients}>
            {t("ncRecipients")}
          </Anchor>
          <Group gap="xs">
            <Tooltip label={t("ncConfigSettings")}>
              <ActionIcon
                variant="subtle"
                aria-label={t("ncConfigSettings")}
                onClick={onDetails}
              >
                <IconSettings size={17} />
              </ActionIcon>
            </Tooltip>
            <Tooltip label={t("ncEditConfig")}>
              <ActionIcon
                variant="subtle"
                aria-label={t("ncEditConfig")}
                onClick={onEdit}
              >
                <IconPencil size={17} />
              </ActionIcon>
            </Tooltip>
            <Popover opened={confirm} onChange={setConfirm} withArrow>
              <Popover.Target>
                <ActionIcon
                  variant="subtle"
                  color="red"
                  aria-label={t("ncDeleteConfig")}
                  onClick={() => setConfirm((v) => !v)}
                >
                  <IconTrash size={17} />
                </ActionIcon>
              </Popover.Target>
              <Popover.Dropdown>
                <Stack>
                  <Text size="sm">{t("ncDeleteConfirm")}</Text>
                  <Group justify="end">
                    <Button
                      variant="default"
                      size="xs"
                      onClick={() => setConfirm(false)}
                    >
                      {t("cancel")}
                    </Button>
                    <Button
                      size="xs"
                      onClick={() => {
                        setConfirm(false);
                        onDelete();
                      }}
                    >
                      {t("continue")}
                    </Button>
                  </Group>
                </Stack>
              </Popover.Dropdown>
            </Popover>
          </Group>
        </Group>
      </Stack>
    </Card>
  );
}
