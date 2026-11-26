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
import { Center, Paper, Stack, Text, Title } from "@mantine/core";
import { IconFileUnknown } from "@tabler/icons-react";
import { useLocation, useNavigationType } from "react-router-dom";
import { useTranslation } from "react-i18next";
import PageHeader from "../../components/PageHeader";
import { Permission } from "../../components/feedback";
import { useSession } from "../../contexts/SessionContext";
import type { ReportDefinition } from "../../services/platform/reportCatalogue";
import { formattedReportName } from "../../services/reports/format";
export default function DynamicReport() {
  const session = useSession();
  const { t } = useTranslation();
  const navigationType = useNavigationType();
  const state = useLocation().state as ReportDefinition | null;
  if (!session.can(["dm:devices:details"])) return <Permission />;
  if (
    navigationType === "POP" ||
    !state ||
    typeof state.report_name !== "string"
  )
    return (
      <Center mih="55vh">
        <Stack align="center">
          <IconFileUnknown size={64} />
          <Title order={3}>{t("reportMissingTitle")}</Title>
          <Text>{t("reportMissingDescription")}</Text>
        </Stack>
      </Center>
    );
  const title = formattedReportName(state.report_name);
  return (
    <>
      <PageHeader
        title={title}
        breadcrumbs={[
          { label: t("reports"), to: "/reports" },
          { label: title },
        ]}
        description={state.report_description || t("reportViewer")}
      />
      <Paper p="xl"></Paper>
    </>
  );
}
