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
import { useCallback, useEffect, useState } from "react";
import {
  Anchor,
  Button,
  Group,
  Modal,
  Paper,
  Select,
  Stack,
  Table,
  Text,
  Tooltip,
} from "@mantine/core";
import { DatePickerInput } from "@mantine/dates";
import dayjs from "dayjs";
import { Link, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import PageHeader from "../../components/PageHeader";
import { Permission } from "../../components/feedback";
import EmptyRecords from "../../components/feedback/EmptyRecords";
import { useSession } from "../../contexts/SessionContext";
import { useAsyncResource } from "../../hooks/useAsyncResource";
import { tenantOptions } from "../../services/api/tenantConfiguration";
import { directoryFailure } from "../../components/Directory/feedback";
import { getMetadata } from "../../services/api/metadata";
function rememberedRange(): [string | null, string | null] {
  try {
    const stored = JSON.parse(
      localStorage.getItem("endpoint-mgt-usage-range") ?? "null",
    );
    if (Array.isArray(stored) && stored.length === 2)
      return [stored[0], stored[1]];
  } catch {
    /* use the specified default */
  }
  return [
    dayjs().subtract(1, "month").subtract(1, "day").format("YYYY-MM-DD"),
    dayjs().subtract(1, "day").format("YYYY-MM-DD"),
  ];
}
export default function Billing() {
  const session = useSession();
  const { t } = useTranslation();
  const { year } = useParams();
  const [range, setRange] =
    useState<[string | null, string | null]>(rememberedRange);
  const [tenant, setTenant] = useState(
    () => localStorage.getItem("endpoint-mgt-usage-tenant") ?? session.domain,
  );
  const [documents, setDocuments] = useState(false);
  const [invalid, setInvalid] = useState(false);
  const superTenant = session.domain === "carbon.super";
  const eligible =
    session.can(["dm:admin:devices:usage:view"]) &&
    !session.config.excludedBillingTenants.includes(tenant);
  const canReadCost = session.can(["admin:tenant:view"]);
  const load = useCallback(
    async (signal: AbortSignal) => {
      if (!eligible || !canReadCost) return [];
      const [tenants] = await Promise.all([
        superTenant ? tenantOptions(signal) : Promise.resolve([]),
        getMetadata(tenant + "_PER_DEVICE_COST", signal),
      ]);
      return tenants;
    },
    [eligible, superTenant, tenant, canReadCost],
  );
  const resource = useAsyncResource(load);
  useEffect(() => {
    if (resource.error) directoryFailure(resource.error, "usageLoadError");
  }, [resource.error]);
  if (!eligible) return <Permission />;
  if (year)
    return (
      <>
        <PageHeader
          title={t("usageDetailTitle", { period: "" })}
          breadcrumb={t("usage")}
        />
        <Paper p="xl">
          <Stack>
            <Text>{t("usageDeviceCount", { count: 0 })}</Text>
            <Button component={Link} to="/billing" w="fit-content">
              {t("back")}
            </Button>
            <Table.ScrollContainer minWidth={760}>
              <Table>
                <Table.Thead>
                  <Table.Tr>
                    {[
                      "Device Identification",
                      "Name",
                      "Description",
                      "Date of Enrolment",
                      "Status",
                      "Days Used",
                      ...(superTenant ? ["Cost"] : []),
                    ].map((c) => (
                      <Table.Th key={c}>{c}</Table.Th>
                    ))}
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  <Table.Tr>
                    <Table.Td colSpan={superTenant ? 7 : 6}>
                      <EmptyRecords title={t("noData")} />
                    </Table.Td>
                  </Table.Tr>
                </Table.Tbody>
              </Table>
            </Table.ScrollContainer>
          </Stack>
        </Paper>
      </>
    );
  const documentEntry = session.config.documents[session.domain];
  const files = Array.isArray(documentEntry)
    ? documentEntry
    : documentEntry
      ? [documentEntry]
      : [];
  const view = () => setInvalid(!range[0] || !range[1]);
  return (
    <>
      <PageHeader title={t("usage")} breadcrumb={t("usage")} />
      <Paper p="xl" px={{ base: 16, sm: 64 }} mih={600}>
        <Stack gap="xl">
          <Group align="end">
            <Stack gap={2}>
              <Group justify="space-between">
                <Text size="sm">{t("usageStartDate")}</Text>
                <Text size="sm">{t("usageEndDate")}</Text>
              </Group>
              <Tooltip
                label={t("usagePeriodRequired")}
                opened={invalid}
                color="red"
              >
                <DatePickerInput
                  aria-label={t("usagePeriod")}
                  type="range"
                  value={range}
                  clearable
                  maxDate={dayjs().subtract(1, "day").format("YYYY-MM-DD")}
                  onChange={(v) => {
                    setRange(v);
                    setInvalid(false);
                    localStorage.setItem(
                      "endpoint-mgt-usage-range",
                      JSON.stringify(v),
                    );
                  }}
                  w={400}
                />
              </Tooltip>
            </Stack>
            {superTenant && (
              <Select
                label={t("tenantDomain")}
                searchable
                data={(resource.value ?? []).map((v) => v.domain)}
                value={tenant}
                onChange={(v) => {
                  if (v) {
                    setTenant(v);
                    localStorage.setItem("endpoint-mgt-usage-tenant", v);
                  }
                }}
              />
            )}
            <Button onClick={view}>{t("viewUsage")}</Button>
            <Button onClick={view} disabled>
              {t("exportUsage")}
            </Button>
            <Button onClick={() => setDocuments(true)}>
              {t("myDocuments")}
            </Button>
          </Group>
        </Stack>
      </Paper>
      <Modal
        opened={documents}
        onClose={() => setDocuments(false)}
        title={t("myDocuments")}
      >
        {files.length ? (
          <Stack>
            {files.map((file) => (
              <Anchor
                key={file.path}
                href={
                  "/endpoint-mgt/public/documents/" +
                  encodeURIComponent(session.domain) +
                  "/" +
                  file.path.replace(/^\/+/, "")
                }
                download
              >
                {file.name ?? file.path}
              </Anchor>
            ))}
          </Stack>
        ) : (
          <EmptyRecords title={t("noData")} />
        )}
      </Modal>
    </>
  );
}
