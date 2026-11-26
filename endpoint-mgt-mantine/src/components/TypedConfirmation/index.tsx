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
import { Button, Group, Modal, Stack, Text, TextInput } from "@mantine/core";
import { useTranslation } from "react-i18next";
export default function TypedConfirmation({
  title,
  body,
  extra,
  phrase,
  confirmLabel,
  onClose,
  onConfirm,
  busy = false,
}: {
  title: string;
  body: string;
  extra?: string;
  phrase: string;
  confirmLabel: string;
  onClose: () => void;
  onConfirm: () => void;
  busy?: boolean;
}) {
  const { t } = useTranslation();
  const [typed, setTyped] = useState("");
  const [touched, setTouched] = useState(false);
  return (
    <Modal opened onClose={onClose} title={title} centered>
      <Stack>
        <Text size="sm">{body}</Text>
        {extra && <Text size="sm">{extra}</Text>}
        <Text size="sm">
          {t("typedUsernameLabel")}{" "}
          <Text span c="red">
            {phrase}
          </Text>
        </Text>
        <TextInput
          withAsterisk
          label={t("typedUsernameLabel")}
          placeholder={t("typedUsernameLabel")}
          value={typed}
          onChange={(event) => {
            setTouched(true);
            setTyped(event.currentTarget.value);
          }}
          error={touched && !typed ? t("required") : undefined}
          disabled={busy}
          autoFocus
        />
        <Group justify="flex-end">
          <Button variant="default" onClick={onClose}>
            {t("cancel")}
          </Button>
          <Button
            color="red"
            loading={busy}
            disabled={typed !== phrase}
            onClick={onConfirm}
          >
            {confirmLabel}
          </Button>
        </Group>
      </Stack>
    </Modal>
  );
}
