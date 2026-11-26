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
import { Button, Divider, Group, Stack, TextInput } from "@mantine/core";
import { useTranslation } from "react-i18next";
import {
  storedValue,
  type ConfigurationEntry,
} from "../../../services/platform/configuration";
export default function WindowsPolling({
  entries,
  busy,
  save,
}: {
  entries: ConfigurationEntry[];
  busy: boolean;
  save: (v: Record<string, unknown>) => Promise<boolean>;
}) {
  const { t } = useTranslation();
  const [value, setValue] = useState(
    String(storedValue(entries, "pollingInterval", "60")),
  );
  const [invalid, setInvalid] = useState(false);
  const error = !value
    ? "waInputValue"
    : !Number.isFinite(Number(value)) || Number(value) < 60
      ? "waMinimumPolling"
      : null;
  return (
    <form
      noValidate
      className="directory-form"
      onSubmit={(e) => {
        e.preventDefault();
        setInvalid(true);
        if (!error) void save({ pollingInterval: value });
      }}
    >
      <Stack>
        <Divider label={t("waPollingHeading")} labelPosition="center" />
        <TextInput
          label={t("winPollingInterval")}
          aria-label={t("winPollingInterval")}
          required
          placeholder={t("waSeconds")}
          description={t("waSeconds")}
          value={value}
          onChange={(e) => setValue(e.currentTarget.value)}
          error={invalid && error ? t(error) : undefined}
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
