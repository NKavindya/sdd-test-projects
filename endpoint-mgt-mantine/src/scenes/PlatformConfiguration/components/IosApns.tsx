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
  Group,
  Stack,
  Text,
  PasswordInput,
  Select,
  Tooltip,
} from "@mantine/core";
import { Dropzone } from "@mantine/dropzone";
import { useTranslation } from "react-i18next";
import {
  storedValue,
  type ConfigurationEntry,
} from "../../../services/platform/configuration";
import { fileData } from "../../../services/platform/theme";
export default function IosApns({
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
      ["APNSCert", "APNSCertName", "APNSCertPassword", "iOSConfigAPNSMode"].map(
        (name) => [
          name,
          String(
            storedValue(entries, name, name === "iOSConfigAPNSMode" ? "1" : ""),
          ),
        ],
      ),
    ),
  );
  const [invalid, setInvalid] = useState(false);
  const change = (name: string, value: string) =>
    setValues((v) => ({ ...v, [name]: value }));
  return (
    <form
      noValidate
      className="directory-form"
      onSubmit={(e) => {
        e.preventDefault();
        setInvalid(true);
        if (values.APNSCertName && values.APNSCertPassword) void save(values);
      }}
    >
      <Stack maw={760} mx="auto">
        <Tooltip label={t("apnsUpload")}>
          <Text fw={500}>{t("apnsCertificate")}</Text>
        </Tooltip>
        <Dropzone
          multiple={false}
          onDrop={(files) => {
            const file = files.at(-1);
            if (file)
              void fileData(file).then((content) => {
                change("APNSCert", content);
                change("APNSCertName", file.name);
              });
          }}
        >
          <Text p="xl" ta="center">
            {t("apnsDrop")}
          </Text>
        </Dropzone>
        {values.APNSCertName && (
          <Group>
            <Text>{values.APNSCertName}</Text>
            <Button
              variant="subtle"
              onClick={() => {
                change("APNSCertName", "");
                change("APNSCert", "");
              }}
            >
              {t("remove")}
            </Button>
          </Group>
        )}
        {invalid && !values.APNSCertName && (
          <Text c="red">{t("apnsFileRequired")}</Text>
        )}
        <PasswordInput
          label={t("apnsPassword")}
          aria-label={t("apnsPassword")}
          required
          value={values.APNSCertPassword}
          error={
            invalid && !values.APNSCertPassword
              ? t("apnsPasswordRequired")
              : undefined
          }
          onChange={(e) => change("APNSCertPassword", e.currentTarget.value)}
        />
        <Select
          w={120}
          label={t("mdmMode")}
          description={t("mdmModeHelp")}
          data={[
            { value: "1", label: t("mdmProduction") },
            { value: "2", label: t("mdmDeveloper") },
          ]}
          value={values.iOSConfigAPNSMode}
          onChange={(v) => change("iOSConfigAPNSMode", v ?? "1")}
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
