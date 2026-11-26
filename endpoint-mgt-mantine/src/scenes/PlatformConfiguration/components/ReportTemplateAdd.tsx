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
  FileInput,
  Group,
  Modal,
  SegmentedControl,
  Select,
  Stack,
  Textarea,
  TextInput,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { useTranslation } from "react-i18next";
import {
  reportName,
  safeReportUrl,
} from "../../../services/platform/reportCatalogue";
import type { useReportTemplates } from "../hooks/useReportTemplates";
export default function ReportTemplateAdd({
  flow,
}: {
  flow: ReturnType<typeof useReportTemplates>;
}) {
  const { t } = useTranslation();
  const [source, setSource] = useState<"upload" | "url">("upload");
  const [file, setFile] = useState<File>();
  const [url, setUrl] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("Default");
  const [invalid, setInvalid] = useState(false);
  const name =
    source === "upload"
      ? (file?.name.replace(/\.rptdesign$/, "") ?? "")
      : reportName(url);
  return (
    <Modal
      opened
      onClose={() => flow.setOpened(false)}
      title={t("rtAddTitle")}
      size="xl"
      closeOnClickOutside={false}
      closeButtonProps={{ "aria-label": t("close") }}
    >
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          setInvalid(true);
          if (source === "url" && !safeReportUrl(url)) return;
          const dialog = (title: string, message: string) =>
            flow.setDialog({ title, message });
          if (
            flow.categories.some((c) =>
              c.reports.some((r) => r.report_name === name),
            )
          )
            return dialog("rtDuplicateTitle", "rtDuplicate");
          if (!name) return dialog("rtMissingTitle", "rtMissing");
          if (source === "url" && !url)
            return dialog("rtMissingUrlTitle", "rtMissingUrl");
          if (source === "upload" && !file)
            return dialog("rtMissingFileTitle", "rtMissingFile");
          void flow.create(source, file, url, name, description, category);
        }}
      >
        <Stack>
          <SegmentedControl
            value={source}
            onChange={(v) => {
              setSource(v as "upload" | "url");
              setFile(undefined);
              setUrl("");
              setInvalid(false);
            }}
            data={[
              { value: "upload", label: t("upload") },
              { value: "url", label: "URL:" },
            ]}
          />
          {source === "upload" ? (
            <FileInput
              label={t("rtUploadDesign")}
              aria-label={t("rtUploadDesign")}
              value={file ?? null}
              onChange={(file) => {
                if (file && !file.name.endsWith(".rptdesign")) {
                  notifications.show({
                    title: t("rtInvalidFileTitle"),
                    message: t("rtInvalidFile"),
                    color: "red",
                  });
                  setFile(undefined);
                  return;
                }
                setFile(file ?? undefined);
              }}
            />
          ) : (
            <TextInput
              label="URL:"
              placeholder="https://example.com/device_log.rptdesign"
              value={url}
              onChange={(e) => setUrl(e.currentTarget.value)}
              error={
                invalid && !safeReportUrl(url)
                  ? t(url ? "rtInvalidUrl" : "rtUrlRequired")
                  : undefined
              }
            />
          )}
          <Textarea
            label={t("description")}
            placeholder={t("rtDescriptionPlaceholder")}
            value={description}
            onChange={(e) => setDescription(e.currentTarget.value)}
          />
          <Select
            label={t("raCategory")}
            data={flow.categories.map((c) => ({
              value: c.name,
              label: c.name === "Default" ? t("rtDefaultSystem") : c.name,
            }))}
            value={category}
            onChange={(v) => setCategory(v ?? "Default")}
          />
          <Group justify="end">
            <Button variant="default" onClick={() => flow.setOpened(false)}>
              {t("cancel")}
            </Button>
            <Button type="submit" loading={flow.busy}>
              {t("save")}
            </Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  );
}
