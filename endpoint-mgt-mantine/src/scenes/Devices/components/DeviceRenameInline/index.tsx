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
import { ActionIcon, Group, TextInput, Tooltip } from "@mantine/core";
import { IconCheck, IconX } from "@tabler/icons-react";
import { notifications } from "@mantine/notifications";
import { useTranslation } from "react-i18next";
import { renameDevice, type Device } from "../../../../services/api/devices";
import { actionFailure } from "../../../../services/utils/errors";
export default function DeviceRenameInline({
  device,
  onDone,
  onCancel,
}: {
  device: Device;
  onDone: () => void;
  onCancel: () => void;
}) {
  const { t } = useTranslation();
  const [name, setName] = useState(device.name.trim());
  const [busy, setBusy] = useState(false);
  async function confirm() {
    setBusy(true);
    try {
      await renameDevice(device, name);
      notifications.show({
        title: t("done"),
        message: "",
        color: "green",
        autoClose: 4000,
      });
      onCancel();
      onDone();
    } catch (error) {
      setName(device.name.trim());
      onCancel();
      notifications.show({
        title: t("error"),
        ...actionFailure(error, t("renameError")),
        autoClose: 10000,
      });
    } finally {
      setBusy(false);
    }
  }
  return (
    <Group gap={4} wrap="nowrap">
      <TextInput
        aria-label={t("deviceName")}
        value={name}
        onChange={(event) => setName(event.currentTarget.value)}
        size="xs"
        autoFocus
        disabled={busy}
        onKeyDown={(event) => {
          if (event.key === "Enter") void confirm();
          if (event.key === "Escape") onCancel();
        }}
      />
      <Tooltip label={t("confirm")}>
        <ActionIcon
          aria-label={t("confirm")}
          loading={busy}
          onClick={() => {
            void confirm();
          }}
        >
          <IconCheck size={14} />
        </ActionIcon>
      </Tooltip>
      <ActionIcon
        aria-label={t("cancel")}
        variant="subtle"
        onClick={() => {
          setName(device.name.trim());
          onCancel();
        }}
      >
        <IconX size={14} />
      </ActionIcon>
    </Group>
  );
}
