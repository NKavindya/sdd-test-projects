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
import { useCallback, useEffect } from "react";
import {
  Anchor,
  Card,
  Group,
  Paper,
  SimpleGrid,
  Skeleton,
  Stack,
  Text,
  Title,
} from "@mantine/core";
import { IconArrowLeft, IconFolder, IconReport } from "@tabler/icons-react";
import { Link, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import PageHeader from "../../components/PageHeader";
import EmptyRecords from "../../components/feedback/EmptyRecords";
import ReportCategoryIcon from "../../components/ReportCategoryIcon";
import { useSession } from "../../contexts/SessionContext";
import { useAsyncResource } from "../../hooks/useAsyncResource";
import { loadReportCatalogue } from "../../services/api/reporting";
import { directoryFailure } from "../../components/Directory/feedback";
import { formattedReportName } from "../../services/reports/format";
export default function Reports() {
  const { t } = useTranslation();
  const { domain } = useSession();
  const { categoryId } = useParams();
  const load = useCallback(
    (signal: AbortSignal) => loadReportCatalogue(domain, signal),
    [domain],
  );
  const resource = useAsyncResource(load);
  useEffect(() => {
    if (resource.error) directoryFailure(resource.error, "reportsLoadError");
  }, [resource.error]);
  const categories = resource.error
    ? []
    : (resource.value ?? []).filter(
        (c) => Array.isArray(c.reports) && c.reports.length > 0,
      );
  const category = categories.find(
    (c) => c.name.trim().toLowerCase() === categoryId?.trim().toLowerCase(),
  );
  const title = categoryId
    ? formattedReportName(category?.name ?? categoryId)
    : t("home");
  return (
    <>
      <PageHeader
        title={title}
        breadcrumbs={[
          { label: t("reports"), to: categoryId ? "/reports" : undefined },
          ...(categoryId ? [{ label: title }] : []),
        ]}
        description={
          categoryId
            ? t("reportsCategoryDescription")
            : t("reportsHubDescription")
        }
      />
      <Paper p="xl" px={{ base: 16, sm: 64 }} mih={500}>
        {categoryId && (
          <Anchor component={Link} to="/reports">
            <Group gap={4}>
              <IconArrowLeft size={16} />
              {t("back")}
            </Group>
          </Anchor>
        )}
        {resource.loading ? (
          <SimpleGrid cols={{ base: 1, xl: 3 }}>
            {[0, 1, 2].map((n) => (
              <Skeleton key={n} height={160} />
            ))}
          </SimpleGrid>
        ) : categoryId ? (
          category?.reports.length ? (
            <SimpleGrid cols={{ base: 1, xl: 3 }} mt="lg">
              {category.reports.map((report) => (
                <Card
                  key={report.report_name}
                  component={Link}
                  to={
                    "/reports/dynamic/" + encodeURIComponent(report.report_name)
                  }
                  state={report}
                  withBorder
                  shadow="sm"
                  p="xl"
                  style={{ color: "inherit", textDecoration: "none" }}
                >
                  <Stack>
                    <IconReport />
                    <Title order={4}>
                      {formattedReportName(report.report_name)}
                    </Title>
                    <Text size="sm">{report.report_description}</Text>
                  </Stack>
                </Card>
              ))}
            </SimpleGrid>
          ) : (
            <EmptyRecords title="label_no_reports_in_category" />
          )
        ) : categories.length ? (
          <SimpleGrid cols={{ base: 1, xl: 3 }}>
            {categories.map((c) => (
              <Card
                key={c.name}
                component={Link}
                to={"/reports/" + encodeURIComponent(c.name)}
                withBorder
                shadow="sm"
                p="xl"
                style={{ color: "inherit", textDecoration: "none" }}
              >
                <Stack>
                  <ReportCategoryIcon
                    value={c.icon}
                    name={c.name}
                    quiet
                    fallback={<IconFolder size={36} />}
                  />
                  <Title order={4}>{c.name}</Title>
                  <Text size="sm">{c.description}</Text>
                  <Text size="sm">
                    {c.reports.length}{" "}
                    {c.reports.length === 1
                      ? t("reportSingular")
                      : t("reports").toLowerCase()}
                  </Text>
                </Stack>
              </Card>
            ))}
          </SimpleGrid>
        ) : (
          <EmptyRecords title="label_no_categories" />
        )}
      </Paper>
    </>
  );
}
