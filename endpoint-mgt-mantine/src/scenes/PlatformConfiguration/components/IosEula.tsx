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
import { Button, Group, Stack } from "@mantine/core";
import { useTranslation } from "react-i18next";
import ThemeEditor from "../../../components/ThemeEditor";
import {
  storedValue,
  type ConfigurationEntry,
} from "../../../services/platform/configuration";
export default function IosEula({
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
    String(storedValue(entries, "iosEula", "")),
  );
  return (
    <Stack>
      <ThemeEditor
        full
        label={t("pcEula")}
        placeholder={t("licenseText")}
        value={value}
        onChange={setValue}
      />
      <Group justify="end">
        <Button loading={busy} onClick={() => void save({ iosEula: value })}>
          {t("save")}
        </Button>
      </Group>
    </Stack>
  );
}
