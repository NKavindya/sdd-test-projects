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
  PasswordInput,
  Radio,
  Select,
  Stack,
  Textarea,
  TextInput,
  Alert,
} from "@mantine/core";
import { DateTimePicker } from "@mantine/dates";
import { useTranslation } from "react-i18next";
import type { OperationParameter } from "../../services/api/operations";
export default function OperationFields({
  parameters,
  values,
  errors,
  change,
}: {
  parameters: OperationParameter[];
  values: Record<string, unknown>;
  errors: Record<string, string>;
  change: (key: string, value: unknown) => void;
}) {
  const { t } = useTranslation();
  const seen = new Set<string>();
  return (
    <Stack>
      {parameters.map((parameter, index) => {
        const key = parameter.payloadKey ?? parameter.key ?? parameter.name;
        if (!key || seen.has(key)) return null;
        seen.add(key);
        const label = t(parameter.label ?? parameter.id ?? key);
        const required =
          parameter.required ||
          parameter.isRequired ||
          parameter.optional === false;
        const props = {
          label,
          required,
          error: errors[key],
          value: String(values[key] ?? ""),
        };
        if (parameter.type === "checkbox")
          return (
            <Checkbox
              key={key}
              label={label}
              required={required}
              checked={String(values[key]) === "true"}
              onChange={(event) => change(key, event.currentTarget.checked)}
            />
          );
        if (parameter.type === "radio")
          return (
            <Radio.Group
              key={key}
              {...props}
              onChange={(value) => change(key, value)}
            >
              <Stack>
                {parameters
                  .filter(
                    (other) =>
                      (other.payloadKey ?? other.key ?? other.name) === key,
                  )
                  .flatMap((other) =>
                    (other.value ?? []).map((value, index) => (
                      <Radio
                        key={value}
                        value={other.payloadValue?.[index] ?? value}
                        label={t(value)}
                      />
                    )),
                  )}
              </Stack>
            </Radio.Group>
          );
        if (parameter.type === "select")
          return (
            <Select
              key={key}
              {...props}
              data={(parameter.value ?? []).map((value, index) => ({
                value: parameter.payloadValue?.[index] ?? value,
                label: t(value),
              }))}
              onChange={(value) => change(key, value)}
            />
          );
        if (parameter.type === "password")
          return (
            <PasswordInput
              key={key}
              {...props}
              onChange={(event) => change(key, event.currentTarget.value)}
            />
          );
        if (parameter.type === "script" || parameter.type === "textarea")
          return (
            <Textarea
              key={key}
              {...props}
              minRows={6}
              onChange={(event) => change(key, event.currentTarget.value)}
            />
          );
        if (parameter.type === "datetime")
          return (
            <DateTimePicker
              key={key}
              {...props}
              value={String(values[key] ?? "") || null}
              onChange={(value) => change(key, value)}
            />
          );
        if (parameter.type === "info")
          return parameter.display ? <Alert key={index}>{label}</Alert> : null;
        if (!parameter.type || parameter.type === "text")
          return (
            <TextInput
              key={key}
              {...props}
              placeholder={label}
              onChange={(event) => change(key, event.currentTarget.value)}
            />
          );
        return null;
      })}
    </Stack>
  );
}
