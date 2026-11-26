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
  Divider,
  Group,
  Stack,
  Text,
  TextInput,
  PasswordInput,
  Select,
  Tooltip,
} from "@mantine/core";
import { Dropzone } from "@mantine/dropzone";
import { useTranslation } from "react-i18next";
import { iosMdmFields } from "../../../services/platform/iosMdm";
import {
  storedValue,
  type ConfigurationEntry,
} from "../../../services/platform/configuration";
export default function IosMdmProfile({
  entries,
  busy,
  save,
}: {
  entries: ConfigurationEntry[];
  busy: boolean;
  save: (v: Record<string, unknown>) => Promise<boolean>;
}) {
  const { t } = useTranslation();
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      [
        ...iosMdmFields.map((f) => f.name),
        "MDMCert",
        "MDMCertName",
        "iOSConfigMDMMode",
      ].map((name) => [
        name,
        String(
          storedValue(entries, name, name === "iOSConfigMDMMode" ? "1" : ""),
        ),
      ]),
    ),
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const change = (name: string, value: string) =>
    setValues((v) => ({ ...v, [name]: value }));
  const read = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      change("MDMCert", String(reader.result));
      change("MDMCertName", file.name);
    };
    reader.readAsDataURL(file);
  };
  const file = (
    <Stack>
      <Tooltip label={t("mdmUpload")}>
        <Text fw={500}>{t("mdmCertificate")}</Text>
      </Tooltip>
      <Dropzone
        multiple={false}
        onDrop={(files) => {
          if (files.at(-1)) read(files.at(-1)!);
        }}
      >
        <Text p="xl" ta="center">
          {t("mdmDrop")}
        </Text>
      </Dropzone>
      {values.MDMCertName && (
        <Group>
          <Text>{values.MDMCertName}</Text>
          <Button
            variant="subtle"
            onClick={() => {
              change("MDMCertName", "");
              change("MDMCert", "");
            }}
          >
            {t("remove")}
          </Button>
        </Group>
      )}
      {errors.MDMCertName && <Text c="red">{t("mdmCertificateRequired")}</Text>}
    </Stack>
  );
  return (
    <form
      noValidate
      className="directory-form"
      onSubmit={(e) => {
        e.preventDefault();
        const errors: Record<string, string> = {};
        for (const f of iosMdmFields)
          if (!values[f.name]) errors[f.name] = f.required;
        if (!values.MDMCertName) errors.MDMCertName = "mdmCertificateRequired";
        setErrors(errors);
        if (!Object.keys(errors).length) void save(values);
      }}
    >
      <Stack maw={760} mx="auto">
        {iosMdmFields.map((f) => {
          const Input =
            f.name === "MDMCertPassword" ? PasswordInput : TextInput;
          return (
            <Fragment key={f.name}>
              {f.section && (
                <Divider
                  label={t("mdmSection" + f.section)}
                  labelPosition="center"
                />
              )}
              {f.name === "MDMCertPassword" && file}
              <Input
                label={t(f.label)}
                aria-label={t(f.label)}
                required
                value={values[f.name]}
                error={errors[f.name] ? t(errors[f.name]) : undefined}
                onChange={(e) => change(f.name, e.currentTarget.value)}
                rightSection={
                  <Tooltip label={t(f.help)}>
                    <Text size="xs">ⓘ</Text>
                  </Tooltip>
                }
              />
            </Fragment>
          );
        })}
        <Select
          label={t("mdmMode")}
          description={t("mdmModeHelp")}
          data={[
            { value: "1", label: t("mdmProduction") },
            { value: "2", label: t("mdmDeveloper") },
          ]}
          value={values.iOSConfigMDMMode}
          onChange={(v) => change("iOSConfigMDMMode", v ?? "1")}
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
