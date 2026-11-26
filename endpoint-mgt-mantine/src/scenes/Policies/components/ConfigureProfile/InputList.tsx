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
import { useId, useState } from "react";
import {
  ActionIcon,
  Box,
  Text,
  Alert,
  Button,
  Group,
  Paper,
  Stack,
  TextInput,
} from "@mantine/core";
import { IconTrash } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { validateRules } from "../../../../services/policies/engine";
import type { WidgetProps } from "./Widget";
export default function InputList({
  item,
  disabled,
  error,
  onChange,
}: WidgetProps) {
  const { t } = useTranslation();
  const errorPrefix = useId();
  const [draft, setDraft] = useState<string[]>(
    Array.isArray(item.value) && item.value.length
      ? item.value.map(String)
      : [""],
  );
  const [errors, setErrors] = useState<Record<number, string>>({});
  function commit(index: number, event: React.FocusEvent<HTMLInputElement>) {
    const failure = validateRules(draft[index], item.inputList);
    const next = { ...errors };
    if (failure) {
      next[index] = failure;
      event.currentTarget.focus();
    } else delete next[index];
    setErrors(next);
    onChange(draft, Object.values(next)[0]);
  }
  return (
    <Paper withBorder p="md">
      <Stack>
        <Button disabled={disabled} onClick={() => setDraft([...draft, ""])}>
          {t("add")}
        </Button>
        {draft.map((value, index) => (
          <Group key={index} wrap="nowrap" align="start">
            <Stack gap={0} style={{ flex: 1 }}>
              <TextInput
                aria-label={t(item.label ?? item.key) + " " + (index + 1)}
                type={item.inputList?.type}
                placeholder={t(item.inputList?.placeholderValue ?? "")}
                value={value}
                error={errors[index] ? t(errors[index]) : undefined}
                errorProps={{ style: { display: "none" } }}
                aria-describedby={
                  errors[index] ? errorPrefix + index : undefined
                }
                disabled={disabled}
                onChange={(e) =>
                  setDraft(
                    draft.map((v, i) =>
                      i === index ? e.currentTarget.value : v,
                    ),
                  )
                }
                onBlur={(e) => commit(index, e)}
              />
              <Text
                id={errorPrefix + index}
                size="xs"
                c="red"
                mih={18}
                lh="18px"
                aria-live="polite"
              >
                {errors[index] ? t(errors[index]) : ""}
              </Text>
            </Stack>
            {!disabled && (
              <ActionIcon
                aria-label={t("deleteRow", { number: index + 1 })}
                color="red"
                onClick={() => {
                  const next = draft.filter((_, i) => i !== index);
                  setDraft(next);
                  const issues: Record<number, string> = {};
                  next.forEach((value, index) => {
                    const failure = validateRules(value, item.inputList);
                    if (failure) issues[index] = failure;
                  });
                  setErrors(issues);
                  onChange(next, Object.values(issues)[0]);
                }}
              >
                <IconTrash size={16} />
              </ActionIcon>
            )}
          </Group>
        ))}
        <Box mih={disabled ? 0 : 56}>
          {error && <Alert color="red">{t(error)}</Alert>}
        </Box>
      </Stack>
    </Paper>
  );
}
