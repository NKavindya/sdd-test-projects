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
  Divider,
  Group,
  Stack,
  Text,
  TextInput,
  Textarea,
  Tooltip,
} from "@mantine/core";
import { Dropzone } from "@mantine/dropzone";
import { useTranslation } from "react-i18next";
import {
  zeroTouchFields,
  zeroTouchValues,
  zeroTouchCsvError,
  zeroTouchPayload,
} from "../../../services/platform/zeroTouch";
import {
  storedValue,
  type ConfigurationEntry,
} from "../../../services/platform/configuration";
import { directoryFailure } from "../../../components/Directory/feedback";
export default function AndroidZeroTouch({
  entries,
  busy,
  save,
}: {
  entries: ConfigurationEntry[];
  busy: boolean;
  save: (values: Record<string, unknown>) => Promise<boolean>;
}) {
  const { t } = useTranslation();
  const [values, setValues] = useState(() => zeroTouchValues(entries));
  const [content, setContent] = useState(
    String(
      storedValue(entries, "Android_Zero_Touch_Config_Service_Account", ""),
    ),
  );
  const [fileName, setFileName] = useState(() =>
    content ? String(storedValue(entries, "zeroTouchEsaFileName", "")) : "",
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const read = async (file: File) => {
    if (!file.name.endsWith(".json")) {
      setErrors((v) => ({ ...v, file: "ztInvalidFile" }));
      return;
    }
    try {
      const text = JSON.stringify(JSON.parse(await file.text()))
        .replace(/\n/g, "\\n")
        .replace(/\r/g, "\\r");
      setContent(text);
      setFileName(file.name);
      setErrors((v) => ({ ...v, file: "" }));
    } catch (e) {
      setFileName("");
      directoryFailure(e, "ztReadError");
    }
  };
  const submit = () => {
    const e: Record<string, string> = {};
    if (!fileName) e.file = "ztFileRequired";
    for (const f of zeroTouchFields)
      if (!values[f.name].trim()) e[f.name] = f.required;
    if (
      values.companyEmail &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.companyEmail)
    )
      e.companyEmail = "ztEmailInvalid";
    if (
      values.tokenExpiry &&
      !/^(0*[0-9][0-9]*):[0-5][0-9]$/.test(values.tokenExpiry)
    )
      e.tokenExpiry = "ztExpiryInvalid";
    const csv = zeroTouchCsvError(values.deviceUserCSV);
    if (csv) e.deviceUserCSV = csv;
    setErrors(e);
    if (Object.keys(e).length || !content || !fileName) return;
    void save(zeroTouchPayload(values, content, fileName));
  };
  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <Stack>
        <Divider label={t("ztEsaHeading")} labelPosition="center" />
        <Tooltip label={t("ztFileHelp")}>
          <Text fw={500}>{t("ztFile")}</Text>
        </Tooltip>
        <Dropzone
          multiple={false}
          onDrop={(files) => {
            if (files[0]) void read(files[0]);
          }}
          disabled={busy}
        >
          <Text ta="center" p="xl">
            {t("ztDrop")}
          </Text>
        </Dropzone>
        {fileName && (
          <Group>
            <Text>{fileName}</Text>
            <Button variant="subtle" onClick={() => setFileName("")}>
              {t("remove")}
            </Button>
          </Group>
        )}
        {errors.file && (
          <Text c="red" size="sm">
            {t(errors.file)}
          </Text>
        )}
        <Divider label={t("ztOtherHeading")} labelPosition="center" />
        {zeroTouchFields.map((f) => {
          const props = {
            label: t(f.label),
            placeholder: t(f.placeholder),
            value: values[f.name],
            error: errors[f.name] ? t(errors[f.name]) : undefined,
            required: true,
            onChange: (
              e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
            ) => {
              const value = e.currentTarget.value;
              setValues((v) => ({ ...v, [f.name]: value }));
            },
            description:
              f.name === "tokenExpiry" ? t("ztExpiryHelp") : undefined,
            rightSection: (
              <Tooltip label={t(f.help)}>
                <Text size="xs">ⓘ</Text>
              </Tooltip>
            ),
          };
          return f.name === "deviceUserCSV" ? (
            <Textarea key={f.name} {...props} rows={6} />
          ) : (
            <TextInput key={f.name} {...props} />
          );
        })}
        <Group justify="end">
          <Button type="submit" loading={busy}>
            {t("save")}
          </Button>
        </Group>
      </Stack>
    </form>
  );
}
