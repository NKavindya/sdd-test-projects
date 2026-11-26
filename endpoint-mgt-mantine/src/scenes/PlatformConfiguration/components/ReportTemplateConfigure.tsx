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
import { useCallback, useState } from "react";
import {
  Button,
  Divider,
  Group,
  Modal,
  Stack,
  Text,
  Textarea,
  TextInput,
  Title,
} from "@mantine/core";
import { useTranslation } from "react-i18next";
import { useAsyncResource } from "../../../hooks/useAsyncResource";
import {
  reportTemplateParameters,
  reportTemplatePreview,
} from "../../../services/api/reporting";
import type { useReportTemplates } from "../hooks/useReportTemplates";
export default function ReportTemplateConfigure({
  flow,
}: {
  flow: ReturnType<typeof useReportTemplates>;
}) {
  const { t } = useTranslation();
  const initial = flow.configuration!;
  const [name, setName] = useState(initial.report_name);
  const [description, setDescription] = useState(initial.report_description);
  useAsyncResource(
    useCallback(
      (signal: AbortSignal) =>
        Promise.all([
          reportTemplateParameters(signal),
          reportTemplatePreview(initial.report_name, signal),
        ]),
      [initial.report_name],
    ),
  );
  return (
    <Modal
      opened
      onClose={() => void flow.remove(initial.report_name, true)}
      title={t("rtConfigureTitle")}
      size="85%"
      closeOnClickOutside={false}
      closeButtonProps={{ "aria-label": t("close") }}
    >
      <Stack>
        <Divider label={t("rtDetails")} />
        <TextInput
          label={t("rtName")}
          value={name}
          onChange={(e) => setName(e.currentTarget.value)}
        />
        <Textarea
          label={t("rtDescription")}
          value={description}
          onChange={(e) => setDescription(e.currentTarget.value)}
        />
        <Divider label={t("rtFilters")} />

        <Text c="dimmed">{t("rtNoFilters")}</Text>
        <Divider label={t("rtActions")} />
        <Group>
          <TextInput label={t("rtFetch")} value={t("rtFetch")} disabled />
          <TextInput label={t("rtDownload")} value={t("rtDownload")} disabled />
        </Group>
        <Divider label={t("rtPreview")} />
        <Title order={4}>{name}</Title>
        <Text>{t("rtNoPreview")}</Text>
        <Group justify="end">
          <Button
            variant="default"
            loading={flow.busy}
            onClick={() => void flow.remove(initial.report_name, true)}
          >
            {t("cancel")}
          </Button>
          <Button
            loading={flow.busy}
            onClick={() =>
              void flow
                .mutate((categories) =>
                  categories.map((c) => ({
                    ...c,
                    reports: c.reports.map((r) =>
                      r.report_name === name
                        ? {
                            ...r,
                            report_description: description,
                            designFile: name + ".rptdesign",
                          }
                        : r,
                    ),
                  })),
                )
                .then((saved) => {
                  if (saved) flow.setConfiguration(undefined);
                })
            }
          >
            {t("save")}
          </Button>
        </Group>
      </Stack>
    </Modal>
  );
}
