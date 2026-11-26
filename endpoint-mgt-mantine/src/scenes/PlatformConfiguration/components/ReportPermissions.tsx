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
  Badge,
  Button,
  Group,
  Pagination,
  Stack,
  Table,
  Text,
} from "@mantine/core";
import { IconPencil, IconTrash } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import ConfirmAction from "../../../components/Directory/ConfirmAction";
import { useReportPermissions } from "../hooks/useReportPermissions";
import ReportPermissionForm from "./ReportPermissionForm";
export default function ReportPermissions() {
  const { t } = useTranslation();
  const flow = useReportPermissions();
  const [page, setPage] = useState(1);
  const rows = Object.entries(flow.permissions);
  return (
    <Stack>
      <Group justify="end">
        <Button onClick={() => flow.setEdit(null)}>{t("add")}</Button>
      </Group>
      <Table withTableBorder withColumnBorders>
        <Table.Thead>
          <Table.Tr>
            <Table.Th>{t("tenantDomain")}</Table.Th>
            <Table.Th>{t("rpCategoriesReports")}</Table.Th>
            <Table.Th>{t("action")}</Table.Th>
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {rows
            .slice((page - 1) * 10, page * 10)
            .map(([tenant, categories]) => (
              <Table.Tr key={tenant}>
                <Table.Td>{tenant}</Table.Td>
                <Table.Td>
                  <Stack gap="xs">
                    {Object.entries(categories).map(([category, reports]) => (
                      <Group key={category}>
                        <Text size="sm">{category}</Text>
                        {reports.length ? (
                          reports.map((report) => (
                            <Badge key={report} color="blue">
                              {report}
                            </Badge>
                          ))
                        ) : (
                          <Text size="sm">{t("rpNoReports")}</Text>
                        )}
                      </Group>
                    ))}
                  </Stack>
                </Table.Td>
                <Table.Td>
                  <Group>
                    <ActionIcon
                      variant="subtle"
                      aria-label={t("edit")}
                      onClick={() => flow.setEdit(tenant)}
                    >
                      <IconPencil size={16} />
                    </ActionIcon>
                    <ConfirmAction
                      title={t("rpDeleteQuestion")}
                      confirmLabel={t("yes")}
                      cancelLabel={t("no")}
                      onConfirm={() => flow.remove(tenant)}
                    >
                      {(open) => (
                        <ActionIcon
                          variant="subtle"
                          color="red"
                          aria-label={t("delete")}
                          onClick={open}
                        >
                          <IconTrash size={16} />
                        </ActionIcon>
                      )}
                    </ConfirmAction>
                  </Group>
                </Table.Td>
              </Table.Tr>
            ))}
          {!rows.length && (
            <Table.Tr>
              <Table.Td colSpan={3}>
                <Text p="xl" ta="center" c="dimmed">
                  {t("noData")}
                </Text>
              </Table.Td>
            </Table.Tr>
          )}
        </Table.Tbody>
      </Table>
      <Pagination
        value={page}
        total={Math.max(1, Math.ceil(rows.length / 10))}
        onChange={setPage}
      />
      {flow.edit !== undefined && (
        <ReportPermissionForm key={flow.edit ?? "add"} flow={flow} />
      )}
    </Stack>
  );
}
