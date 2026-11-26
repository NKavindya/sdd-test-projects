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
import { notifications } from "@mantine/notifications";
import { useState } from "react";
import {
  Alert,
  Badge,
  Button,
  Group,
  Modal,
  Select,
  Stack,
  TextInput,
} from "@mantine/core";
import { useTranslation } from "react-i18next";
import {
  upsertReport,
  type ReportDefinition,
} from "../../../services/platform/reportCatalogue";
import type { useReportTemplates } from "../hooks/useReportTemplates";
export default function ReportTemplateMove({
  flow,
  report,
  category,
  onClose,
}: {
  flow: ReturnType<typeof useReportTemplates>;
  report: ReportDefinition;
  category: string;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const [target, setTarget] = useState(category);
  return (
    <Modal opened onClose={onClose} title={t("rtMoveTitle")}>
      <Stack>
        <TextInput label={t("rtReport")} value={report.report_name} readOnly />
        <Group>
          {t("rtCurrentCategory")}
          <Badge>{category}</Badge>
        </Group>
        <Select
          label={t("rtMoveTo")}
          data={flow.categories.map((c) => ({
            value: c.name,
            label: c.name === "Default" ? t("rtDefaultSystem") : c.name,
          }))}
          value={target}
          onChange={(v) => setTarget(v ?? category)}
        />
        {target === category && (
          <Alert color="yellow">{t("rtDifferentCategory")}</Alert>
        )}
        <Group justify="end">
          <Button
            disabled={target === category}
            loading={flow.busy}
            onClick={() =>
              void flow
                .mutate((c) => upsertReport(c, target, report))
                .then((saved) => {
                  if (saved) {
                    notifications.show({
                      title: t("rtCategoryUpdated"),
                      message: t("rtMoved", {
                        report: report.report_name,
                        category: target,
                      }),
                      color: "green",
                    });
                    onClose();
                  }
                })
            }
          >
            {t("rtMove")}
          </Button>
        </Group>
      </Stack>
    </Modal>
  );
}
