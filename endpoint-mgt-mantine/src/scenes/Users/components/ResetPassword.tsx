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
import { Button, Divider, Group, PasswordInput, Stack } from "@mantine/core";
import { useForm } from "@mantine/form";
import { useTranslation } from "react-i18next";
import { resetUserPassword } from "../../../services/api/users";
import {
  directoryFailure,
  directorySuccess,
} from "../../../components/Directory/feedback";
export default function ResetPassword({ username }: { username: string }) {
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);
  const form = useForm({
    initialValues: { password: "", confirm: "" },
    validate: {
      password: (v) =>
        !v
          ? t("fieldRequired")
          : v.length < 5 || /\s/.test(v)
            ? t("userPasswordRule")
            : null,
      confirm: (v, values) =>
        !v
          ? t("fieldRequired")
          : v !== values.password
            ? t("resetUserMismatch")
            : null,
    },
  });
  return (
    <form
      className="directory-form"
      noValidate
      onSubmit={form.onSubmit(async (v) => {
        setBusy(true);
        try {
          await resetUserPassword(username, v.password);
          directorySuccess("userPasswordReset");
          form.reset();
        } catch (e) {
          directoryFailure(e, "userPasswordResetError");
        } finally {
          setBusy(false);
        }
      })}
    >
      <Stack mt="lg">
        <Divider label={t("resetUserPassword")} />
        <PasswordInput
          required
          label={t("userNewPasswordLabel")}
          {...form.getInputProps("password")}
        />
        <PasswordInput
          required
          label={t("retypeNewPassword")}
          {...form.getInputProps("confirm")}
        />
        <Group justify="end">
          <Button type="submit" loading={busy}>
            {t("resetPassword")}
          </Button>
        </Group>
      </Stack>
    </form>
  );
}
