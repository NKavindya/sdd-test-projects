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
  NumberInput,
  PasswordInput,
  Select,
  Switch,
  Text,
  TextInput,
  Tooltip,
} from "@mantine/core";
import { useTranslation } from "react-i18next";
import type { CeaEntry } from "../../../services/platform/cea";
export default function CeaWidget({
  entry,
  value,
  onChange,
}: {
  entry: CeaEntry;
  value: unknown;
  onChange: (value: unknown) => void;
}) {
  const { t } = useTranslation();
  if (entry.hidden)
    return (
      <input type="hidden" name={entry.code} value={String(value ?? "")} />
    );
  if (entry.supportability?.support === false)
    return (
      <>
        <Text size="sm">{t(entry.supportability.infoText)}</Text>
        <input
          type="hidden"
          name={entry.code}
          value={String(entry.supportability.defaultValue ?? "")}
        />
      </>
    );
  const common = { label: t(entry.label), withAsterisk: entry.required };
  let widget;
  if (entry.input) {
    const field = {
      ...common,
      placeholder: t(entry.input.placeholder ?? ""),
      value: String(value ?? ""),
      onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
        onChange(e.currentTarget.value),
    };
    widget =
      entry.input.type === "password" ? (
        <PasswordInput {...field} />
      ) : entry.input.type === "number" ? (
        <NumberInput
          {...common}
          placeholder={t(entry.input.placeholder ?? "")}
          value={typeof value === "number" ? value : String(value ?? "")}
          onChange={onChange}
        />
      ) : (
        <TextInput
          {...field}
          type={entry.input.type === "url" ? "text" : entry.input.type}
        />
      );
  } else if (entry.select)
    widget = (
      <Select
        {...common}
        placeholder={t(entry.select.placeholder ?? "")}
        data={entry.select.options.map((option) => ({
          ...option,
          label: t(option.label),
        }))}
        value={value ? String(value) : null}
        onChange={onChange}
      />
    );
  else if (entry.checkboxGroup)
    widget = (
      <Checkbox.Group
        {...common}
        value={Array.isArray(value) ? value : []}
        onChange={onChange}
      >
        <Group>
          {entry.checkboxGroup.checkboxes.map((option) => (
            <Checkbox
              key={option.value}
              value={option.value}
              label={t(option.label)}
            />
          ))}
        </Group>
      </Checkbox.Group>
    );
  else if (entry.inputSwitch)
    widget = (
      <Switch
        label={t(entry.label)}
        checked={value === true}
        onLabel={t(entry.inputSwitch.toggle.toggleOnLabel)}
        offLabel={t(entry.inputSwitch.toggle.toggleOffLabel)}
        onChange={(e) => onChange(e.currentTarget.checked)}
      />
    );
  return (
    <Tooltip
      label={t(entry.tooltip ?? "") + " " + (entry.docLink ?? "")}
      multiline
      w={400}
    >
      {widget ?? <Text>{t(entry.label)}</Text>}
    </Tooltip>
  );
}
