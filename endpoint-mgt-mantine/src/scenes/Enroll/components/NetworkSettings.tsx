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
  Alert,
  Button,
  Modal,
  PasswordInput,
  Select,
  Stack,
  Text,
  TextInput,
  Title,
} from "@mantine/core";
import { useForm } from "@mantine/form";
import { notifications } from "@mantine/notifications";
import { useTranslation } from "react-i18next";
import { useSession } from "../../../contexts/SessionContext";
import {
  saveMetadata,
  deleteMetadata,
  type MetadataEntry,
} from "../../../services/api/metadata";
import { tokenSeconds } from "../../../services/api/enrollment";
import { actionFailure } from "../../../services/utils/errors";
export default function NetworkSettings({
  close,
  wifi,
  token,
  onSaved,
}: {
  close: () => void;
  wifi: MetadataEntry | null;
  token: MetadataEntry | null;
  onSaved: () => void;
}) {
  const { t } = useTranslation();
  const session = useSession();
  let seconds = 3600;
  try {
    seconds = Number(
      JSON.parse(token?.metaValue ?? "{}")["android.app.extra.TOKEN_EXPIRY"] ??
        3600,
    );
  } catch {
    /* Invalid metadata remains untouched. */
  }
  const form = useForm({
    initialValues: {
      mode: token && !wifi ? "Mobile" : "Wifi",
      ssid: "",
      security: "",
      password: "",
      expiry: `${Math.floor(seconds / 3600)}:${String(Math.floor((seconds % 3600) / 60)).padStart(2, "0")}`,
    },
    validate: {
      mode: (v) => (v ? null : t("provisionModeRequired")),
      ssid: (v, x) => (x.mode === "Wifi" && !v ? t("fieldRequired") : null),
      security: (v, x) => (x.mode === "Wifi" && !v ? t("fieldRequired") : null),
      password: (v, x) => (x.mode === "Wifi" && !v ? t("fieldRequired") : null),
      expiry: (v) => (tokenSeconds(v) === null ? t("expiryInvalid") : null),
    },
  });
  const [busy, setBusy] = useState(false);
  const allowed =
    session.can([
      token || wifi ? "dm:metadata:update" : "dm:metadata:create",
    ]) &&
    (form.values.mode !== "Mobile" ||
      !wifi ||
      session.can(["dm:metadata:remove"]));
  async function save() {
    if (form.values.mode === "Wifi") {
      notifications.show({
        color: "yellow",
        message: t("error"),
      });
      return;
    }
    setBusy(true);
    const key = `${session.username.replace(/@[^@]+$/, "")}_${session.domain}_`;
    try {
      await saveMetadata(
        key + "Token_Configuration",
        { "android.app.extra.TOKEN_EXPIRY": tokenSeconds(form.values.expiry) },
        !!token,
      );
      if (wifi) await deleteMetadata(key + "WiFi_Configuration");
      notifications.show({
        title: t("success"),
        message: t(token ? "networkUpdated" : "networkSaved", {
          label: t("tokenExpiryConfigurations"),
        }),
      });
      onSaved();
      close();
    } catch (error) {
      notifications.show({
        title: t("error"),
        ...actionFailure(error, t("loadError")),
      });
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal
      opened
      onClose={close}
      title={t("qrConfigurations")}
      closeOnClickOutside={false}
      withCloseButton={!busy}
    >
      <form noValidate onSubmit={form.onSubmit(() => void save())}>
        <Stack>
          <Select
            label={t("provisionMode")}
            placeholder={t("provisionModeRequired")}
            data={["Wifi", "Mobile"]}
            required
            {...form.getInputProps("mode")}
          />
          {form.values.mode === "Wifi" ? (
            <>
              <Title order={5}>{t("wifiConfiguration")}</Title>

              <TextInput
                label={t("wifiSsid")}
                placeholder="Entgra"
                description={t("wifiSsidHint")}
                required
                {...form.getInputProps("ssid")}
              />
              <Select
                label={t("wifiSecurity")}
                data={["WPA/WPA2-psk"]}
                required
                {...form.getInputProps("security")}
              />
              <PasswordInput
                label={t("wifiPassword")}
                required
                {...form.getInputProps("password")}
              />
            </>
          ) : (
            <Alert color="yellow">{t("mobileQrWarning")}</Alert>
          )}
          <Title order={5}>{t("tokenExpiryConfigurations")}</Title>
          <TextInput
            label={t("tokenExpiration")}
            description={t("expiryHint")}
            required
            {...form.getInputProps("expiry")}
          />
          {!allowed && (
            <Text c="dimmed" size="sm">
              {t("permissionSubtitle")}
            </Text>
          )}
          <Button type="submit" loading={busy} disabled={!allowed}>
            {t(token || wifi ? "update" : "save")}
          </Button>
        </Stack>
      </form>
    </Modal>
  );
}
