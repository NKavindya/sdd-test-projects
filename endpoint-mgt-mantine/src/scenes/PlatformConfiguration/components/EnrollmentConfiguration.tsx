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
  ActionIcon,
  Button,
  Group,
  Menu,
  Stack,
  Text,
  Tooltip,
} from "@mantine/core";
import { Dropzone } from "@mantine/dropzone";
import { IconDownload, IconTrash, IconUpload } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import {
  storedValue,
  type ConfigurationEntry,
} from "../../../services/platform/configuration";
import {
  parseEnrollment,
  downloadText,
} from "../../../services/platform/enrollment";
import { directoryFailure } from "../../../components/Directory/feedback";
export default function EnrollmentConfiguration({
  entries,
  busy,
  save,
}: {
  entries: ConfigurationEntry[];
  busy: boolean;
  save: (v: Record<string, unknown>) => Promise<boolean>;
}) {
  const { t } = useTranslation();
  const [file, setFile] = useState({
    enrollmentConfigFileName: String(
      storedValue(entries, "enrollmentConfigFileName", ""),
    ),
    enrollmentConfigOriginalFile: String(
      storedValue(entries, "enrollmentConfigOriginalFile", ""),
    ),
    enrollmentConfiguration: String(
      storedValue(entries, "enrollmentConfiguration", ""),
    ),
  });
  const [error, setError] = useState("");
  const upload = async (selected: File) => {
    let text: string;
    try {
      text = await selected.text();
    } catch (e) {
      directoryFailure(e, "pcEnrollmentReadError");
      return;
    }
    try {
      const parsed = parseEnrollment(text);
      setFile({
        enrollmentConfigFileName: selected.name,
        enrollmentConfigOriginalFile: text,
        enrollmentConfiguration: JSON.stringify(parsed),
      });
      setError("");
    } catch {
      setError("pcEnrollmentInvalid");
    }
  };
  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        void save(file);
      }}
    >
      <Stack maw={650} mx="auto">
        <Text size="sm" fw={500}>
          {t("pcEnrollmentFile")}
        </Text>
        <Tooltip label={t("pcEnrollmentUpload")}>
          <Dropzone
            disabled={busy}
            multiple={false}
            onDrop={(files) => {
              if (files[0]) void upload(files[0]);
            }}
          >
            <Stack align="center" p="lg">
              <IconUpload />
              <Text size="sm">{t("pcEnrollmentDrop")}</Text>
            </Stack>
          </Dropzone>
        </Tooltip>
        {file.enrollmentConfigFileName && (
          <Group justify="space-between">
            <Text size="sm">{file.enrollmentConfigFileName}</Text>
            <ActionIcon
              aria-label={t("remove")}
              variant="subtle"
              color="red"
              onClick={() => {
                setFile({
                  enrollmentConfigFileName: "",
                  enrollmentConfigOriginalFile: "",
                  enrollmentConfiguration: "",
                });
                setError("");
              }}
            >
              <IconTrash size={16} />
            </ActionIcon>
          </Group>
        )}
        {error && (
          <Text size="xs" c="red">
            {t(error)}
          </Text>
        )}
        <Group justify="space-between">
          <Menu>
            <Menu.Target>
              <Button
                variant="default"
                disabled={!file.enrollmentConfigFileName}
                leftSection={<IconDownload size={16} />}
              >
                {t("pcEnrollmentDownload")}
              </Button>
            </Menu.Target>
            <Menu.Dropdown>
              {["original", "json"].map((kind) => (
                <Menu.Item
                  key={kind}
                  onClick={() => {
                    const basename = file.enrollmentConfigFileName.replace(
                      /\.[^.]+$/,
                      "",
                    );
                    downloadText(
                      kind === "json"
                        ? file.enrollmentConfiguration
                        : file.enrollmentConfigOriginalFile,
                      kind === "json"
                        ? basename + ".json"
                        : file.enrollmentConfigFileName,
                      kind === "json" ? "application/json" : "text/plain",
                    );
                  }}
                >
                  {t(kind === "json" ? "pcJson" : "pcOriginalFile")}
                </Menu.Item>
              ))}
            </Menu.Dropdown>
          </Menu>
          <Button type="submit" loading={busy} disabled={!!error}>
            {t("save")}
          </Button>
        </Group>
      </Stack>
    </form>
  );
}
