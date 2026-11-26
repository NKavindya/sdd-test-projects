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
  Button,
  Divider,
  Group,
  NumberInput,
  Stack,
  Text,
} from "@mantine/core";
import { useTranslation } from "react-i18next";
import ThemeEditor from "../../../components/ThemeEditor";
import {
  windowsGeneralValues,
  windowsGeneralPayload,
  windowsRetryFields,
} from "../../../services/platform/windowsGeneral";
import type { ConfigurationEntry } from "../../../services/platform/configuration";
export default function WindowsGeneral({
  entries,
  busy,
  save,
}: {
  entries: ConfigurationEntry[];
  busy: boolean;
  save: (v: Record<string, unknown>) => Promise<boolean>;
}) {
  const { t } = useTranslation();
  const [values, setValues] = useState(() => windowsGeneralValues(entries));
  const [invalid, setInvalid] = useState(false);
  const change = (name: string, value: unknown) =>
    setValues((v) => ({ ...v, [name]: value }));
  return (
    <form
      noValidate
      className="directory-form"
      onSubmit={(e) => {
        e.preventDefault();
        setInvalid(true);
        if (
          windowsRetryFields.every(
            (f) =>
              values[f.name] !== "" &&
              Number.isFinite(Number(values[f.name])) &&
              Number(values[f.name]) >= 0,
          )
        )
          void save(windowsGeneralPayload(values));
      }}
    >
      <Stack maw={760} mx="auto">
        <Divider label={t("winPollingInterval")} labelPosition="center" />
        {windowsRetryFields.map((f) => (
          <NumberInput
            key={f.name}
            label={t(f.label)}
            aria-label={t(f.label)}
            required
            min={0}
            allowNegative={false}
            placeholder={t(
              f.interval ? "winMinutesPlaceholder" : "winNumberPlaceholder",
            )}
            value={values[f.name] as number | string}
            onChange={(value) => change(f.name, value)}
            error={invalid && values[f.name] === "" ? t("required") : undefined}
          />
        ))}
        <Divider />
        <Text fw={500}>{t("winEula")}</Text>
        <ThemeEditor
          full
          label={t("winEula")}
          placeholder={t("licenseText")}
          value={String(values.windowsLicense)}
          onChange={(v) => change("windowsLicense", v)}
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
