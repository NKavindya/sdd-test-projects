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
  ActionIcon,
  Badge,
  Button,
  Group,
  Modal,
  Stack,
  Text,
  Tooltip,
} from "@mantine/core";
import { IconBell } from "@tabler/icons-react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useNotificationStream } from "../../../hooks/useNotificationStream";
export default function LiveNotifications() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const stream = useNotificationStream();
  return (
    <>
      <Group gap={0} pos="relative">
        <Tooltip label={t("deviceNotifications")}>
          <ActionIcon
            onClick={() => navigate("/notifications")}
            variant="transparent"
            c="gray"
            aria-label={t("deviceNotifications")}
          >
            <IconBell size={23} />
          </ActionIcon>
        </Tooltip>
        {stream.unread > 0 && (
          <Badge
            size="xs"
            color="red"
            aria-label={t("unreadNotificationCount", { count: stream.unread })}
            style={{
              position: "absolute",
              right: -8,
              top: -5,
              pointerEvents: "none",
            }}
          >
            {stream.unread > 99 ? "99+" : stream.unread}
          </Badge>
        )}
      </Group>
      <Modal
        opened={stream.refreshPrompt}
        onClose={stream.dismiss}
        closeButtonProps={{ "aria-label": t("close") }}
        title={t("newNotificationTitle")}
      >
        <Stack>
          <Text>{t("notificationRefreshHint")}</Text>
          <Group justify="end">
            <Button variant="default" onClick={stream.dismiss}>
              {t("dismiss")}
            </Button>
            <Button onClick={() => window.location.reload()}>
              {t("refresh")}
            </Button>
          </Group>
        </Stack>
      </Modal>
    </>
  );
}
