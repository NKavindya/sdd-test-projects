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
  Group,
  PasswordInput,
  Select,
  Stack,
  TextInput,
  Title,
  Tooltip,
} from "@mantine/core";
import { useForm } from "@mantine/form";
import { useTranslation } from "react-i18next";
import {
  locationValues,
  locationPayload,
} from "../../../services/platform/location";
import type { ConfigurationEntry } from "../../../services/platform/configuration";
export default function LocationConfiguration({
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
    initialValues: locationValues(entries),
    validate: {
      traccarServer: (v, values) =>
        values.isTrackerEnabled && !v.trim() ? t("required") : null,
      traccarLocationPublishUri: (v, values) =>
        values.isTrackerEnabled && !v.trim() ? t("required") : null,
      traccarUsername: (v, values) =>
        values.isTrackerEnabled && !v.trim() ? t("required") : null,
      traccarPassword: (v, values) =>
        values.isTrackerEnabled && !v ? t("required") : null,
    },
  });
  return (
    <form
      className="directory-form"
      noValidate
      onSubmit={form.onSubmit((v) => void save(locationPayload(v)))}
    >
      <Stack maw={680} mx="auto">
        <Checkbox
          label={t("pcEnableLocationTracker")}
          {...form.getInputProps("isTrackerEnabled", { type: "checkbox" })}
        />
        {form.values.isTrackerEnabled && (
          <>
            <Select
              label={t("pcPublishTraccar")}
              data={[
                { value: "false", label: t("pcFalse") },
                { value: "true", label: t("pcTrue") },
              ]}
              {...form.getInputProps("isLocationPublishingEnabled")}
            />
            <Title order={5}>{t("pcLocationServerConfigurations")}</Title>
            <TextInput
              required
              label={t("pcTraccarServer")}
              placeholder={t("pcEnterUri")}
              {...form.getInputProps("traccarServer")}
            />
            <TextInput
              required
              label={t("pcTraccarPublishUrl")}
              placeholder={t("pcEnterUri")}
              {...form.getInputProps("traccarLocationPublishUri")}
            />
            <TextInput
              required
              label={t("pcTraccarUsername")}
              placeholder={t("username")}
              {...form.getInputProps("traccarUsername")}
            />
            <PasswordInput
              required
              label={t("pcTraccarPassword")}
              {...form.getInputProps("traccarPassword")}
            />
          </>
        )}
        <Group justify="end">
          <Tooltip label={t("pcTraccarUnavailable")}>
            <Button disabled variant="default">
              {t("pcResyncDevices")}
            </Button>
          </Tooltip>
          <Tooltip label={t("pcTraccarUnavailable")}>
            <Button disabled variant="default">
              {t("pcResyncUsers")}
            </Button>
          </Tooltip>
          <Button type="submit" loading={busy}>
            {t("save")}
          </Button>
        </Group>
      </Stack>
    </form>
  );
}
