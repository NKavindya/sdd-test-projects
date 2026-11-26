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
  Alert,
  Pagination,
  Stack,
  Table,
  Text,
  Tooltip,
} from "@mantine/core";
import { IconTrash } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import ConfirmAction from "../../../components/Directory/ConfirmAction";
import { useManageTenants } from "../hooks/useManageTenants";
import TenantDelete from "./TenantDelete";
export default function ManageTenants() {
  const { t } = useTranslation();
  const flow = useManageTenants();
  const [page, setPage] = useState(1);
  return (
    <Stack>
      {!flow.canRemove && <Alert color="yellow">{t("mtPermission")}</Alert>}
      <Table withTableBorder withColumnBorders>
        <Table.Thead>
          <Table.Tr>
            <Table.Th>{t("tenantDomain")}</Table.Th>
            <Table.Th>{t("actions")}</Table.Th>
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {flow.rows.slice((page - 1) * 10, page * 10).map((row) => (
            <Table.Tr key={row.domain}>
              <Table.Td>{row.domain}</Table.Td>
              <Table.Td>
                <ConfirmAction
                  title={t("mtDeleteThis")}
                  confirmLabel={t("mtDeleteThis")}
                  onConfirm={async () => flow.setSelected(row.domain)}
                >
                  {(open) => (
                    <Tooltip label={t("mtDanger")}>
                      <ActionIcon
                        color="red"
                        variant="subtle"
                        aria-label={t("mtDeleteTenant")}
                        onClick={open}
                      >
                        <IconTrash size={16} />
                      </ActionIcon>
                    </Tooltip>
                  )}
                </ConfirmAction>
              </Table.Td>
            </Table.Tr>
          ))}
          {!flow.rows.length && (
            <Table.Tr>
              <Table.Td colSpan={2}>
                <Text ta="center" p="xl" c="dimmed">
                  {t("noData")}
                </Text>
              </Table.Td>
            </Table.Tr>
          )}
        </Table.Tbody>
      </Table>
      <Pagination
        value={page}
        total={Math.max(1, Math.ceil(flow.rows.length / 10))}
        onChange={setPage}
      />
      {flow.selected && <TenantDelete key={flow.selected} flow={flow} />}
    </Stack>
  );
}
