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
  Anchor,
  Badge,
  Button,
  Card,
  Group,
  Modal,
  SimpleGrid,
  Stack,
  Text,
} from "@mantine/core";
import { IconPencil, IconPlus, IconTrash } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { useReportTemplates } from "../hooks/useReportTemplates";
import {
  safeReportUrl,
  type ReportDefinition,
} from "../../../services/platform/reportCatalogue";
import ConfirmAction from "../../../components/Directory/ConfirmAction";
import ReportTemplateAdd from "./ReportTemplateAdd";
import ReportTemplateConfigure from "./ReportTemplateConfigure";
import ReportTemplateMove from "./ReportTemplateMove";
export default function ReportTemplates() {
  const { t } = useTranslation();
  const flow = useReportTemplates();
  const [move, setMove] = useState<{
    report: ReportDefinition;
    category: string;
  }>();
  return (
    <>
      <SimpleGrid cols={{ base: 1, lg: 2, xl: 3 }}>
        <Card
          withBorder
          style={{ borderStyle: "dashed" }}
          component="button"
          onClick={() => flow.setOpened(true)}
        >
          <Stack align="center" p="lg">
            <IconPlus />
            <Text fw={600}>{t("rtAddMore")}</Text>
            <Text size="sm">{t("rtAddHint")}</Text>
          </Stack>
        </Card>
        {flow.categories.flatMap((c) =>
          c.reports.map((report) => (
            <Card withBorder key={report.report_name}>
              <Stack>
                <Text fw={600}>{report.report_name}</Text>
                <Badge>{c.name}</Badge>
                <Text size="sm">
                  {report.report_description || t("rtNoDescription")}
                </Text>
                {report.report_url && safeReportUrl(report.report_url) ? (
                  <Anchor
                    href={safeReportUrl(report.report_url)!}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {report.report_url}
                  </Anchor>
                ) : (
                  <Text>—</Text>
                )}
                <Group justify="end">
                  <ActionIcon
                    variant="subtle"
                    aria-label={t("rtMoveTitle")}
                    onClick={() => setMove({ report, category: c.name })}
                  >
                    <IconPencil size={16} />
                  </ActionIcon>
                  <ConfirmAction
                    title={t("rtDeleteTitle")}
                    confirmLabel={t("yes")}
                    cancelLabel={t("no")}
                    body={t("rtDeleteQuestion")}
                    onConfirm={async () => {
                      await flow.remove(report.report_name);
                    }}
                  >
                    {(open) => (
                      <ActionIcon
                        color="red"
                        variant="subtle"
                        aria-label={t("delete")}
                        onClick={open}
                      >
                        <IconTrash size={16} />
                      </ActionIcon>
                    )}
                  </ConfirmAction>
                </Group>
              </Stack>
            </Card>
          )),
        )}
      </SimpleGrid>
      {flow.opened && <ReportTemplateAdd flow={flow} />}{" "}
      {flow.configuration && <ReportTemplateConfigure flow={flow} />}{" "}
      {move && (
        <ReportTemplateMove
          flow={flow}
          {...move}
          onClose={() => setMove(undefined)}
        />
      )}
      <Modal
        opened={!!flow.dialog}
        onClose={() => flow.setDialog(undefined)}
        title={flow.dialog ? t(flow.dialog.title) : ""}
      >
        <Text>{flow.dialog ? t(flow.dialog.message) : ""}</Text>
        <Button mt="md" onClick={() => flow.setDialog(undefined)}>
          {t("ok")}
        </Button>
      </Modal>
    </>
  );
}
