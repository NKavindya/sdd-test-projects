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
import { useState, type ReactNode } from "react";
import { Button, Group, Popover, Stack, Text } from "@mantine/core";
import { useTranslation } from "react-i18next";
export default function ConfirmAction({
  children,
  onConfirm,
  title,
  body,
  confirmLabel,
  cancelLabel,
}: {
  children: (open: () => void) => ReactNode;
  onConfirm: () => Promise<void>;
  title?: string;
  body?: string;
  confirmLabel?: string;
  cancelLabel?: string;
}) {
  const { t } = useTranslation();
  const [opened, setOpened] = useState(false);
  const [busy, setBusy] = useState(false);
  return (
    <Popover opened={opened} onChange={setOpened} position="top" withArrow>
      <Popover.Target>{children(() => setOpened((v) => !v))}</Popover.Target>
      <Popover.Dropdown>
        <Stack gap="xs">
          <Text size="sm" fw={title ? 600 : undefined}>
            {title ?? t("areYouSure")}
          </Text>
          {body && <Text size="sm">{body}</Text>}
          <Group justify="end">
            <Button
              size="xs"
              variant="default"
              onClick={() => setOpened(false)}
            >
              {cancelLabel ?? t("cancel")}
            </Button>
            <Button
              size="xs"
              loading={busy}
              onClick={() => {
                setBusy(true);
                void onConfirm().finally(() => {
                  setBusy(false);
                  setOpened(false);
                });
              }}
            >
              {confirmLabel ?? t("ok")}
            </Button>
          </Group>
        </Stack>
      </Popover.Dropdown>
    </Popover>
  );
}
