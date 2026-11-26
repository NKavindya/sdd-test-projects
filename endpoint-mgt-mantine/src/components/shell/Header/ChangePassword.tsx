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
import { Button, Group, Modal, PasswordInput, Stack } from "@mantine/core";
import { useForm } from "@mantine/form";
import { notifications } from "@mantine/notifications";
import { useTranslation } from "react-i18next";
import { useSession } from "../../../contexts/SessionContext";
import { ApiError } from "../../../services/api/client";
import { changePassword, logout } from "../../../services/session";
export default function ChangePassword({
  opened,
  onClose,
}: {
  opened: boolean;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const { config, uiConfig } = useSession();
  const [busy, setBusy] = useState(false);
  const form = useForm({
    initialValues: { current: "", next: "", confirm: "" },
    validate: {
      current: (value) => (value ? null : t("required")),
      next: (value) =>
        value.length >= 5 && !/\s/.test(value) ? null : t("passwordRule"),
      confirm: (value, values) =>
        value && value === values.next ? null : t("passwordMismatch"),
    },
  });
  async function submit() {
    setBusy(true);
    try {
      await changePassword(form.values.current, form.values.next);
      notifications.show({
        title: t("success"),
        message: t("passwordChanged"),
        color: "green",
      });
      onClose();
      setTimeout(() => {
        void logout(config, !!uiConfig.isSsoEnable);
      }, 4000);
    } catch (error) {
      let message = t("passwordChangeError");
      if (error instanceof ApiError && [400, 409, 500].includes(error.status)) {
        const detail = error.detail as { data?: string | { message?: string } };
        if (typeof detail?.data === "object" && detail.data?.message)
          message = detail.data.message;
        else if (typeof detail?.data === "string") {
          try {
            const parsed = JSON.parse(detail.data) as { message?: string };
            if (parsed.message) message = parsed.message;
          } catch {
            if (error.status === 400 || error.status === 409)
              message = detail.data;
          }
        }
      }
      if (
        error instanceof ApiError &&
        error.status === 500 &&
        !/^(Password Invalid[.:]?\s*)?Old credential does not match with the existing credentials\.?$/i.test(
          message.trim(),
        )
      )
        message = t("passwordChangeError");
      notifications.show({ title: t("error"), message, color: "red" });
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={t("changePassword")}
      centered
    >
      <form onSubmit={form.onSubmit(submit)}>
        <Stack>
          <PasswordInput
            disabled={busy}
            label={t("currentPassword")}
            {...form.getInputProps("current")}
          />
          <PasswordInput
            disabled={busy}
            label={t("newPassword")}
            {...form.getInputProps("next")}
          />
          <PasswordInput
            disabled={busy}
            label={t("confirmPassword")}
            {...form.getInputProps("confirm")}
          />
          <Group justify="flex-end">
            <Button variant="default" onClick={onClose}>
              {t("cancel")}
            </Button>
            <Button type="submit" loading={busy}>
              {t("change")}
            </Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  );
}
