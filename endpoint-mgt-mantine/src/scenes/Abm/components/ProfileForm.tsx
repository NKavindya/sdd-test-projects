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
  Checkbox,
  Modal,
  MultiSelect,
  Pill,
  Stack,
  TextInput,
} from "@mantine/core";
import { useForm } from "@mantine/form";
import { notifications } from "@mantine/notifications";
import { useTranslation } from "react-i18next";
import {
  abmProfilePayload,
  saveAbmProfile,
  type AbmProfile,
} from "../../../services/api/enrollment";
import { actionFailure } from "../../../services/utils/errors";
const setupItems = [
  "AppleID",
  "Biometric",
  "Diagnostics",
  "DisplayTone",
  "Location",
  "Passcode",
  "Payment",
  "Privacy",
  "Restore",
  "Siri",
  "TOS",
  "Zoom",
  "Android",
  "WatchMigration",
  "HomeButtonSensitivity",
];
export default function ProfileForm({
  profile,
  close,
}: {
  profile?: AbmProfile;
  close: () => void;
}) {
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);
  const form = useForm({
    initialValues: {
      profile_name: profile?.profile_name ?? "",
      url: profile?.url ?? "",
      org_magic: profile?.org_magic ?? "",
      department: profile?.department ?? "",
      support_phone_number: profile?.support_phone_number ?? "",
      support_email_address: profile?.support_email_address ?? "",
      anchor_certs: profile?.anchor_certs?.join(", ") ?? "",
      skip_setup_items: profile?.skip_setup_items ?? [],
      is_supervised: profile?.is_supervised ?? false,
      is_mdm_removable: profile?.is_mdm_removable ?? false,
      is_mandatory: profile?.is_mandatory ?? false,
    },
    validate: {
      profile_name: (v) => (v.trim() ? null : t("abmNameRequired")),
      url: (v) => (v.trim() ? null : t("abmUrlRequired")),
      org_magic: (v) => (v.trim() ? null : t("abmOrganizationRequired")),
    },
  });
  async function save() {
    setBusy(true);
    try {
      await saveAbmProfile(abmProfilePayload(form.values), profile?.uuid);
      notifications.show({
        title: t("success"),
        message: t(profile ? "abmProfileUpdated" : "abmProfileAdded"),
        autoClose: 4000,
      });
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
      title={t(profile ? "updateAbmProfile" : "addAbmProfile")}
      onClose={close}
      size="40%"
      miw={320}
      closeOnClickOutside={false}
      closeOnEscape={!busy}
      withCloseButton={!busy}
    >
      <form noValidate onSubmit={form.onSubmit(() => void save())}>
        <Stack>
          {(
            [
              "profile_name",
              "url",
              "org_magic",
              "department",
              "support_phone_number",
              "support_email_address",
              "anchor_certs",
            ] as const
          ).map((key) => (
            <TextInput
              key={key}
              label={t("abmField_" + key)}
              required={["profile_name", "url", "org_magic"].includes(key)}
              {...form.getInputProps(key)}
            />
          ))}
          <MultiSelect
            label={t("skipSetupItems")}
            placeholder={t("selectSetupItem")}
            searchable
            renderPill={({ option, onRemove }) => {
              const index = form.values.skip_setup_items.indexOf(
                String(option.value),
              );
              if (index > 5) return null;
              if (index === 5)
                return <Pill>+{form.values.skip_setup_items.length - 5}</Pill>;
              return (
                <Pill withRemoveButton onRemove={onRemove}>
                  {option.label}
                </Pill>
              );
            }}
            value={form.values.skip_setup_items}
            onChange={(values) =>
              form.setFieldValue(
                "skip_setup_items",
                values.includes("__ALL__")
                  ? form.values.skip_setup_items.length === setupItems.length
                    ? []
                    : setupItems
                  : values,
              )
            }
            data={[
              { value: "__ALL__", label: t("selectAllSetup") },
              ...setupItems.map((value) => ({
                value,
                label: t("setup_" + value),
              })),
            ]}
          />
          <Checkbox
            label={t("supervisionRequired")}
            {...form.getInputProps("is_supervised", { type: "checkbox" })}
          />
          {form.values.is_supervised ? (
            <>
              <Checkbox
                label={t("mdmRemovable")}
                {...form.getInputProps("is_mdm_removable", {
                  type: "checkbox",
                })}
              />
              <Alert color="blue">{t("supervisionHint")}</Alert>
            </>
          ) : (
            <Alert color="yellow">{t("mdmMandatory")}</Alert>
          )}
          <Checkbox
            label={t("mandatory")}
            {...form.getInputProps("is_mandatory", { type: "checkbox" })}
          />
          <Button type="submit" loading={busy}>
            {t("save")}
          </Button>
        </Stack>
      </form>
    </Modal>
  );
}
