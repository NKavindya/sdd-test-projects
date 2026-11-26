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
  Button,
  Checkbox,
  Divider,
  Group,
  Select,
  Stack,
  Text,
  TextInput,
  Tooltip,
} from "@mantine/core";
import { useForm } from "@mantine/form";
import { useTranslation } from "react-i18next";
import {
  androidGeneralValues,
  androidGeneralPayload,
} from "../../../services/platform/androidGeneral";
import type { ConfigurationEntry } from "../../../services/platform/configuration";
import ThemeEditor from "../../../components/ThemeEditor";
export default function AndroidGeneralConfiguration({
  entries,
  busy,
  save,
}: {
  entries: ConfigurationEntry[];
  busy: boolean;
  save: (values: Record<string, unknown>) => Promise<boolean>;
}) {
  const { t } = useTranslation();
  const form = useForm({
    initialValues: androidGeneralValues(entries),
    validate: {
      notifierType: (v) => (v ? null : t("andCommunicationRequired")),
      notifierFrequency: (value, values) =>
        values.notifierType !== "1"
          ? null
          : !value
            ? t("required")
            : !Number.isFinite(Number(value)) || Number(value) < 60
              ? t("andMinimumPolling")
              : null,
      fcmAPIKey: (value, values) =>
        values.notifierType === "2" && !value.trim()
          ? t("andInputValue")
          : null,
    },
  });
  return (
    <form
      noValidate
      className="directory-form"
      onSubmit={form.onSubmit(
        (values) => void save(androidGeneralPayload(values)),
      )}
    >
      <Stack maw={760} mx="auto">
        <Tooltip label={t("andCommunicationHint")}>
          <Select
            label={t("andCommunicationType")}
            required
            data={[
              { value: "1", label: t("andLocalPolling") },
              { value: "2", label: t("andFcm") },
            ]}
            {...form.getInputProps("notifierType")}
          />
        </Tooltip>
        {form.values.notifierType === "1" && (
          <TextInput
            label={t("andPollingInterval")}
            required
            {...form.getInputProps("notifierFrequency")}
          />
        )}
        {form.values.notifierType === "2" && (
          <TextInput
            label={t("andApiKey")}
            required
            {...form.getInputProps("fcmAPIKey")}
          />
        )}
        <Text size="sm" fw={500}>
          {t("andEula")}
        </Text>
        <ThemeEditor
          label={t("andEula")}
          placeholder={t("andLicensePlaceholder")}
          value={form.values.androidEula}
          onChange={(value) => form.setFieldValue("androidEula", value)}
        />
        <Divider
          label={t("andLocationConfigurations")}
          labelPosition="center"
        />
        <Checkbox
          label={t("andContinuousLocation")}
          {...form.getInputProps("isContinuousLocationEnabled", {
            type: "checkbox",
          })}
        />
        {form.values.isContinuousLocationEnabled && (
          <Select
            label={t("andLocationFrequency")}
            data={["3", "5", "10", "15", "30"]}
            {...form.getInputProps("locationPublishFrequency")}
          />
        )}
        <Divider label={t("andFirewallConfiguration")} labelPosition="center" />
        <Tooltip label={t("andFirewallHint")}>
          <Checkbox
            label={t("andFirewallEnabled")}
            {...form.getInputProps("isFirewallEnabled", { type: "checkbox" })}
          />
        </Tooltip>
        <Group justify="end">
          <Button type="submit" loading={busy}>
            {t("save")}
          </Button>
        </Group>
      </Stack>
    </form>
  );
}
