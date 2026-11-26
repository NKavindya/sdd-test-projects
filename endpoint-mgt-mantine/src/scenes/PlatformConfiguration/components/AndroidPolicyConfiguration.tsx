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
  Stack,
  Textarea,
  Tooltip,
} from "@mantine/core";
import { IconHelpCircle } from "@tabler/icons-react";
import { useForm } from "@mantine/form";
import { useTranslation } from "react-i18next";
import {
  storedValue,
  type ConfigurationEntry,
} from "../../../services/platform/configuration";
export default function AndroidPolicyConfiguration({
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
    initialValues: {
      deviceAppList: String(storedValue(entries, "deviceAppList", "")),
      isCustomDeviceNameRequired: storedValue(
        entries,
        "isCustomDeviceNameRequired",
        false,
      ) as boolean,
    },
  });
  const label = (text: string, hint: string) => (
    <Group gap={4}>
      <span>{t(text)}</span>
      <Tooltip label={t(hint)} multiline w={400}>
        <IconHelpCircle size={15} />
      </Tooltip>
    </Group>
  );
  return (
    <form
      noValidate
      className="directory-form"
      onSubmit={form.onSubmit((values) => void save(values))}
    >
      <Stack maw={740} mx="auto">
        <Textarea
          label={label("andRestrictableApps", "andRestrictableHint")}
          aria-label={t("andRestrictableApps")}
          rows={5}
          {...form.getInputProps("deviceAppList")}
        />
        <Checkbox
          label={label("andForceRename", "andForceRenameHint")}
          {...form.getInputProps("isCustomDeviceNameRequired", {
            type: "checkbox",
          })}
        />
        <Group justify="end">
          <Button type="submit" loading={busy}>
            {t("andConfigure")}
          </Button>
        </Group>
      </Stack>
    </form>
  );
}
