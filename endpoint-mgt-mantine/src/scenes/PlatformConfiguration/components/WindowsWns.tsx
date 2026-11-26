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
  Box,
  Button,
  Checkbox,
  Group,
  Loader,
  PasswordInput,
  Stack,
  Text,
  TextInput,
  Tooltip,
} from "@mantine/core";
import { useTranslation } from "react-i18next";
import { useWnsConfiguration } from "../hooks/useWnsConfiguration";
import { wnsFields, wnsPayload } from "../../../services/platform/windowsWns";
export default function WindowsWns() {
  const flow = useWnsConfiguration();
  if (flow.loading) return <Loader />;
  return <WnsForm flow={flow} />;
}
function WnsForm({ flow }: { flow: ReturnType<typeof useWnsConfiguration> }) {
  const { t } = useTranslation();
  const [values, setValues] = useState<Record<string, unknown>>(() => ({
    ...Object.fromEntries(
      wnsFields.map((f) => [f.name, flow.value?.[f.name] ?? ""]),
    ),
    agentConfigEnabled: !!flow.value?.agentConfigEnabled,
  }));
  const [invalid, setInvalid] = useState(false);
  const change = (name: string, value: unknown) =>
    setValues((v) => ({ ...v, [name]: value }));
  return (
    <Stack maw={760} mx="auto">
      {flow.busy && <Loader mx="auto" />}
      <Box style={{ display: flow.busy ? "none" : undefined }}>
        <form
          noValidate
          className="directory-form"
          onSubmit={(e) => {
            e.preventDefault();
            setInvalid(true);
            if (
              wnsFields
                .filter((f) => !f.agent || values.agentConfigEnabled)
                .every((f) => values[f.name])
            )
              void flow.save(wnsPayload(values));
          }}
        >
          <Stack>
            {wnsFields.map((f, i) => {
              const Input = f.secret ? PasswordInput : TextInput;
              return (
                <Stack key={f.name}>
                  {i === 3 && (
                    <Tooltip label={t("wnsAgentHelp")}>
                      <Checkbox
                        label={t("wnsAgentEnabled")}
                        checked={!!values.agentConfigEnabled}
                        onChange={(e) =>
                          change("agentConfigEnabled", e.currentTarget.checked)
                        }
                      />
                    </Tooltip>
                  )}
                  <Box
                    style={{
                      display:
                        f.agent && !values.agentConfigEnabled
                          ? "none"
                          : undefined,
                    }}
                  >
                    <Input
                      label={t(f.label)}
                      aria-label={t(f.label)}
                      required
                      placeholder={f.placeholder}
                      value={String(values[f.name])}
                      onChange={(e) => change(f.name, e.currentTarget.value)}
                      error={
                        invalid &&
                        (!f.agent || values.agentConfigEnabled) &&
                        !values[f.name]
                          ? t(f.required)
                          : undefined
                      }
                      rightSection={
                        <Tooltip label={t(f.help)}>
                          <Text size="xs">ⓘ</Text>
                        </Tooltip>
                      }
                    />
                  </Box>
                </Stack>
              );
            })}
            <Group justify="end">
              <Button type="submit">{t("save")}</Button>
            </Group>
          </Stack>
        </form>
      </Box>
    </Stack>
  );
}
