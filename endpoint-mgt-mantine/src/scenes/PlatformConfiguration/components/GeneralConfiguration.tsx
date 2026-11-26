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
  Group,
  Select,
  Stack,
  TextInput,
  Tooltip,
} from "@mantine/core";
import { useForm } from "@mantine/form";
import { useTranslation } from "react-i18next";
import {
  generalValues,
  generalPayload,
  type ConfigurationEntry,
} from "../../../services/platform/configuration";
export default function GeneralConfiguration({
  entries,
  busy,
  save,
}: {
  entries: ConfigurationEntry[];
  busy: boolean;
  save: (v: Record<string, unknown>) => Promise<boolean>;
}) {
  const { t } = useTranslation();
  const form = useForm({
    initialValues: generalValues(entries),
    validate: {
      notifierFrequency: (v) =>
        !v.trim()
          ? t("required")
          : !Number.isFinite(Number(v)) || Number(v) < 60
            ? t("pcMinimumFrequency")
            : null,
    },
  });
  return (
    <form
      className="directory-form"
      style={{ maxWidth: 640, margin: "0 auto" }}
      noValidate
      onSubmit={form.onSubmit((v) => void save(generalPayload(v)))}
    >
      <Stack>
        <Tooltip label={t("pcFrequencyTooltip")}>
          <TextInput
            required
            label={t("pcMonitoringFrequency")}
            placeholder={t("pcFrequencyPlaceholder")}
            {...form.getInputProps("notifierFrequency")}
          />
        </Tooltip>
        <Select
          label={t("pcPublishAnalytics")}
          data={[
            { value: "false", label: t("pcFalse") },
            { value: "true", label: t("pcTrue") },
          ]}
          {...form.getInputProps("isEventPublishingEnabled")}
        />
        <Group justify="end">
          <Button type="submit" loading={busy}>
            {t("save")}
          </Button>
        </Group>
      </Stack>
    </form>
  );
}
