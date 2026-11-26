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
  Checkbox,
  Divider,
  Group,
  Stack,
  Text,
  TextInput,
  Tooltip,
} from "@mantine/core";
import { Dropzone } from "@mantine/dropzone";
import { useTranslation } from "react-i18next";
import {
  windowsAgentFields,
  windowsAgentValues,
  certificateBody,
} from "../../../services/platform/windowsAgent";
import type { ConfigurationEntry } from "../../../services/platform/configuration";
import { directoryFailure } from "../../../components/Directory/feedback";
import WindowsPolling from "./WindowsPolling";
export default function WindowsAgent({
  entries,
  busy,
  save,
}: {
  entries: ConfigurationEntry[];
  busy: boolean;
  save: (v: Record<string, unknown>) => Promise<boolean>;
}) {
  const { t } = useTranslation();
  const [values, setValues] = useState<Record<string, unknown>>(() =>
    windowsAgentValues(entries),
  );
  const [fileName, setFileName] = useState(
    values.appxCertificate ? "appxCertificate.crt" : "",
  );
  const [invalid, setInvalid] = useState(false);
  const change = (name: string, value: unknown) =>
    setValues((v) => ({ ...v, [name]: value }));
  const read = async (file: File) => {
    try {
      const text = await file.text();
      if (!text.includes("-----BEGIN CERTIFICATE-----")) {
        directoryFailure(undefined, "waInvalidCertificate");
        return;
      }
      change("appxCertificate", text);
      setFileName(file.name);
    } catch (e) {
      directoryFailure(e, "waReadError");
    }
  };
  return (
    <Stack maw={760} mx="auto" gap="xl">
      <form
        noValidate
        className="directory-form"
        onSubmit={(e) => {
          e.preventDefault();
          setInvalid(true);
          if (
            windowsAgentFields.every((f) => String(values[f.name]).trim()) &&
            values.appxCertificate
          )
            void save({
              ...values,
              appxCertificate: certificateBody(String(values.appxCertificate)),
            });
        }}
      >
        <Stack>
          <Checkbox
            label={t("waEnable")}
            checked={values.agentInstallEnable === true}
            onChange={(e) =>
              change("agentInstallEnable", e.currentTarget.checked)
            }
          />
          <Stack
            style={{ display: values.agentInstallEnable ? "flex" : "none" }}
          >
            {windowsAgentFields.map((f, i) => (
              <Stack key={f.name}>
                {i === 2 && (
                  <>
                    <Tooltip label={t("waCertificateHelp")}>
                      <Text>{t("waCertificate")}</Text>
                    </Tooltip>
                    <Dropzone
                      multiple={false}
                      onDrop={(files) => {
                        if (files.at(-1)) void read(files.at(-1)!);
                      }}
                    >
                      <Text p="xl" ta="center">
                        {t("waCertificateDrop")}
                      </Text>
                    </Dropzone>
                    {fileName && (
                      <Group>
                        <Text>{fileName}</Text>
                        <Button
                          variant="subtle"
                          onClick={() => {
                            setFileName("");
                            change("appxCertificate", "");
                          }}
                        >
                          {t("remove")}
                        </Button>
                      </Group>
                    )}
                    {invalid && !values.appxCertificate && (
                      <Text c="red">{t("waCertificateRequired")}</Text>
                    )}
                  </>
                )}
                <TextInput
                  label={t(f.label)}
                  aria-label={t(f.label)}
                  required
                  placeholder={f.placeholder}
                  value={String(values[f.name])}
                  onChange={(e) => change(f.name, e.currentTarget.value)}
                  error={invalid && !values[f.name] ? t(f.required) : undefined}
                  rightSection={
                    <Tooltip label={t(f.help)}>
                      <Text size="xs">ⓘ</Text>
                    </Tooltip>
                  }
                />
              </Stack>
            ))}
          </Stack>
          <Group justify="end">
            <Button type="submit" loading={busy}>
              {t("save")}
            </Button>
          </Group>
        </Stack>
      </form>
      <Divider />
      <WindowsPolling entries={entries} busy={busy} save={save} />
    </Stack>
  );
}
