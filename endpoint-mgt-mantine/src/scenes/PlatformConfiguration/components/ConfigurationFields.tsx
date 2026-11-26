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
import { useState, Fragment } from "react";
import {
  Button,
  Checkbox,
  Group,
  PasswordInput,
  Select,
  Stack,
  TextInput,
  Tooltip,
  Divider,
} from "@mantine/core";
import { IconHelpCircle } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import {
  hydrateConfigurationFields,
  type ConfigurationField,
} from "../../../services/platform/fields";
import type { ConfigurationEntry } from "../../../services/platform/configuration";
export default function ConfigurationFields({
  entries,
  fields,
  busy,
  save,
  button = "save",
}: {
  entries: ConfigurationEntry[];
  fields: ConfigurationField[];
  busy: boolean;
  save: (values: Record<string, unknown>) => Promise<boolean>;
  button?: string;
}) {
  const { t } = useTranslation();
  const [values, setValues] = useState(() =>
    hydrateConfigurationFields(entries, fields),
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const change = (name: string, value: unknown) =>
    setValues((old) => ({ ...old, [name]: value }));
  const label = (field: ConfigurationField) => (
    <Group gap={4}>
      <span>{t(field.label)}</span>
      {field.tooltip && (
        <Tooltip label={t(field.tooltip)} multiline w={400}>
          <IconHelpCircle size={15} />
        </Tooltip>
      )}
    </Group>
  );
  return (
    <form
      noValidate
      className="directory-form"
      onSubmit={(e) => {
        e.preventDefault();
        const next: Record<string, string> = {};
        for (const f of fields) {
          const value = String(values[f.name] ?? "");
          if (f.requiredMessage && !value.trim())
            next[f.name] = f.requiredMessage;
          else if (f.pattern && value && !new RegExp(f.pattern).test(value))
            next[f.name] = f.patternMessage ?? f.requiredMessage ?? "";
        }
        setErrors(next);
        if (!Object.keys(next).length) void save(values);
      }}
    >
      <Stack maw={760} mx="auto">
        {fields.map((field) => (
          <Fragment key={field.name}>
            {field.section && (
              <Divider label={t(field.section)} labelPosition="center" />
            )}
            {field.kind === "checkbox" ? (
              <Group key={field.name}>
                <span>{label(field)}</span>
                <Checkbox
                  label={t(field.checkboxLabel ?? field.label)}
                  checked={values[field.name] as boolean}
                  onChange={(e) => change(field.name, e.currentTarget.checked)}
                />
              </Group>
            ) : field.kind === "select" ? (
              <Select
                key={field.name}
                label={label(field)}
                aria-label={t(field.label)}
                required={!!field.requiredMessage}
                error={errors[field.name] ? t(errors[field.name]) : undefined}
                description={
                  field.description ? t(field.description) : undefined
                }
                data={
                  field.options?.map((option) => ({
                    ...option,
                    label: t(option.label),
                  })) ?? []
                }
                value={String(values[field.name] ?? "")}
                onChange={(value) => change(field.name, value ?? "")}
              />
            ) : field.kind === "password" ? (
              <PasswordInput
                key={field.name}
                label={label(field)}
                aria-label={t(field.label)}
                required={!!field.requiredMessage}
                error={errors[field.name] ? t(errors[field.name]) : undefined}
                description={
                  field.description ? t(field.description) : undefined
                }
                value={String(values[field.name] ?? "")}
                onChange={(e) => change(field.name, e.currentTarget.value)}
              />
            ) : (
              <TextInput
                key={field.name}
                label={label(field)}
                aria-label={t(field.label)}
                required={!!field.requiredMessage}
                error={errors[field.name] ? t(errors[field.name]) : undefined}
                description={
                  field.description ? t(field.description) : undefined
                }
                placeholder={t(field.placeholder ?? "")}
                value={String(values[field.name] ?? "")}
                onChange={(e) => change(field.name, e.currentTarget.value)}
              />
            )}
          </Fragment>
        ))}
        <Group justify="end">
          <Button type="submit" loading={busy}>
            {t(button)}
          </Button>
        </Group>
      </Stack>
    </form>
  );
}
