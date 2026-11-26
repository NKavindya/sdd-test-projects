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
  Checkbox,
  Group,
  MultiSelect,
  NumberInput,
  Select,
  Stack,
  Switch,
} from "@mantine/core";
import type { UseFormReturnType } from "@mantine/form";
import { useTranslation } from "react-i18next";
import {
  archiveMax,
  type NotificationDraft,
  type NotificationKind,
} from "../../../services/platform/notificationConfiguration";
export default function NotificationSettingsFields({
  form,
  type,
}: {
  form: UseFormReturnType<NotificationDraft>;
  type: NotificationKind;
}) {
  const { t } = useTranslation();
  return (
    <Stack>
      <Switch
        label={t("ncCriticalOnly")}
        {...form.getInputProps("critical", { type: "checkbox" })}
      />
      {form.values.critical && (
        <MultiSelect
          label={t("ncCriticalCriteria")}
          withAsterisk
          placeholder={t("ncSelectStatuses")}
          data={[
            "IN_PROGRESS",
            "PENDING",
            "COMPLETED",
            "ERROR",
            "REPEATED",
            "NOTNOW",
            "REQUIRED_CONFIRMATION",
            "CONFIRMED",
          ]}
          {...form.getInputProps("criteria")}
        />
      )}
      <Switch
        label={t("ncBatchEnabled")}
        {...form.getInputProps("batch", { type: "checkbox" })}
      />
      {form.values.batch && (
        <Checkbox
          label={t("ncIncludeDevices")}
          {...form.getInputProps("includeDeviceList", { type: "checkbox" })}
        />
      )}
      <Switch
        label={t("ncCustomArchive")}
        {...form.getInputProps("customArchive", { type: "checkbox" })}
      />
      {form.values.customArchive && (
        <>
          <Select
            label={t("ncArchiveType")}
            data={["DB"]}
            {...form.getInputProps("archiveType")}
          />
          <Group grow>
            <NumberInput
              label={t("ncArchiveAfter")}
              min={1}
              max={archiveMax(form.values.archiveUnit)}
              {...form.getInputProps("archiveValue")}
            />
            <Select
              label={t("ncArchiveUnit")}
              data={["days", "weeks", "months", "years"].map((value) => ({
                value,
                label: t("nc" + value),
              }))}
              value={form.values.archiveUnit || null}
              onChange={(value) => {
                form.setFieldValue("archiveUnit", value ?? "");
                if (form.values.archiveValue)
                  form.setFieldValue(
                    "archiveValue",
                    Math.min(
                      Number(form.values.archiveValue),
                      archiveMax(value ?? ""),
                    ),
                  );
              }}
            />
          </Group>
        </>
      )}
      {type === "operation" && (
        <MultiSelect
          label={t("ncTriggerPoints")}
          withAsterisk
          placeholder={t("ncSelectTriggers")}
          data={[
            { value: "immediate", label: t("ncImmediate") },
            { value: "postSync", label: t("ncPostSync") },
          ]}
          {...form.getInputProps("triggers")}
        />
      )}
    </Stack>
  );
}
