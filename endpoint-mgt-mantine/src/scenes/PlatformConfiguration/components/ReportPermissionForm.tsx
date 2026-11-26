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
  Modal,
  MultiSelect,
  Select,
  Stack,
} from "@mantine/core";
import { IconTrash } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import type { useReportPermissions } from "../hooks/useReportPermissions";
let nextRow = 0;
export default function ReportPermissionForm({
  flow,
}: {
  flow: ReturnType<typeof useReportPermissions>;
}) {
  const { t } = useTranslation();
  const [tenant, setTenant] = useState(flow.edit ?? "");
  const initial = flow.edit ? flow.permissions[flow.edit] : {};
  const [rows, setRows] = useState(() =>
    Object.keys(initial).length
      ? Object.entries(initial).map(([category, reports]) => ({
          id: nextRow++,
          category,
          reports,
        }))
      : [{ id: nextRow++, category: "", reports: [] as string[] }],
  );
  const [invalid, setInvalid] = useState(false);
  return (
    <Modal
      opened
      onClose={() => flow.setEdit(undefined)}
      title={t(flow.edit ? "rpEdit" : "rpAdd")}
      size={580}
    >
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          setInvalid(true);
          if (tenant && rows.every((r) => r.category && r.reports.length))
            void flow.save(
              tenant,
              Object.fromEntries(rows.map((r) => [r.category, r.reports])),
            );
        }}
      >
        <Stack>
          <Select
            label={t("tenantDomain")}
            aria-label={t("tenantDomain")}
            searchable
            data={[
              ...new Set([...flow.tenants, ...(flow.edit ? [flow.edit] : [])]),
            ].map((domain) => ({
              value: domain,
              label: domain,
              disabled:
                domain !== flow.edit && Object.hasOwn(flow.permissions, domain),
            }))}
            value={tenant || null}
            onChange={(v) => setTenant(v ?? "")}
            error={invalid && !tenant ? t("rpTenantRequired") : undefined}
          />
          {rows.map((row) => {
            const reports =
              flow.categories.find((c) => c.name === row.category)?.reports ??
              [];
            return (
              <Group key={row.id} align="start" wrap="nowrap">
                <Stack style={{ flex: 1 }}>
                  <Select
                    label={t("raCategory")}
                    aria-label={t("raCategory")}
                    data={flow.categories.map((c) => ({
                      value: c.name,
                      label: c.name,
                      disabled: rows.some(
                        (r) => r.id !== row.id && r.category === c.name,
                      ),
                    }))}
                    value={row.category || null}
                    onChange={(v) =>
                      setRows((rows) =>
                        rows.map((r) =>
                          r.id === row.id
                            ? { ...r, category: v ?? "", reports: [] }
                            : r,
                        ),
                      )
                    }
                    error={
                      invalid && !row.category
                        ? t("rpCategoryRequired")
                        : undefined
                    }
                  />
                  <MultiSelect
                    label={t("rtName")}
                    aria-label={t("rtName")}
                    data={reports.map((r) => r.report_name)}
                    disabled={!row.category || !reports.length}
                    placeholder={t(
                      !row.category
                        ? "rpSelectCategory"
                        : !reports.length
                          ? "rpNoReports"
                          : "select",
                    )}
                    value={row.reports}
                    onChange={(v) =>
                      setRows((rows) =>
                        rows.map((r) =>
                          r.id === row.id ? { ...r, reports: v } : r,
                        ),
                      )
                    }
                    error={
                      invalid && !row.reports.length
                        ? t("rpReportRequired")
                        : undefined
                    }
                  />
                </Stack>
                <ActionIcon
                  mt={25}
                  variant="subtle"
                  color="red"
                  aria-label={t("remove")}
                  onClick={() =>
                    setRows((rows) => rows.filter((r) => r.id !== row.id))
                  }
                >
                  <IconTrash size={16} />
                </ActionIcon>
              </Group>
            );
          })}
          <Button
            variant="outline"
            style={{ borderStyle: "dashed" }}
            disabled={rows.length >= flow.categories.length}
            onClick={() =>
              setRows((rows) => [
                ...rows,
                { id: nextRow++, category: "", reports: [] },
              ])
            }
          >
            {t("rpAddCategory")}
          </Button>
          <Group justify="end">
            <Button variant="default" onClick={() => flow.setEdit(undefined)}>
              {t("cancel")}
            </Button>
            <Button type="submit" loading={flow.busy}>
              {t(flow.edit ? "update" : "add")}
            </Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  );
}
