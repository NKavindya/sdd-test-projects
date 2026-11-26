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
import {
  ActionIcon,
  Alert,
  Button,
  Group,
  Loader,
  Pagination,
  Stack,
  Table,
  Text,
} from "@mantine/core";
import { IconTrash } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { useSession } from "../../../contexts/SessionContext";
import { Permission } from "../../../components/feedback";
import ConfirmAction from "../../../components/Directory/ConfirmAction";
import { useEvaluateTenants } from "../hooks/useEvaluateTenants";
import EvaluateTenantForm from "./EvaluateTenantForm";
export default function EvaluateTenants() {
  const session = useSession();
  return session.domain === "carbon.super" &&
    session.can(["admin:tenant:view"]) ? (
    <Content />
  ) : (
    <Permission />
  );
}
function Content() {
  const { t } = useTranslation();
  const session = useSession();
  const flow = useEvaluateTenants();
  const rows = flow.resource.value ?? [];
  if (flow.resource.forbidden) return <Permission />;
  return (
    <Stack>
      {!session.can([
        ["dm:metadata:view", "dm:metadata:create", "dm:metadata:update"],
      ]) && <Alert color="yellow">{t("evPermission")}</Alert>}
      <Group justify="end">
        <Button onClick={() => flow.setOpened(true)}>{t("evAddButton")}</Button>
      </Group>
      {flow.resource.loading ? (
        <Loader />
      ) : (
        <Table withTableBorder>
          <Table.Thead>
            <Table.Tr>
              <Table.Th>{t("bcTenantDomain")}</Table.Th>
              <Table.Th>{t("actions")}</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {rows.slice((flow.page - 1) * 10, flow.page * 10).map((row) => (
              <Table.Tr key={row.tenantDomain}>
                <Table.Td>{row.tenantDomain}</Table.Td>
                <Table.Td>
                  <ConfirmAction onConfirm={() => flow.remove(row)}>
                    {(open) => (
                      <ActionIcon
                        aria-label={t("evDeleteTenant")}
                        color="red"
                        variant="subtle"
                        onClick={open}
                      >
                        <IconTrash size={16} />
                      </ActionIcon>
                    )}
                  </ConfirmAction>
                </Table.Td>
              </Table.Tr>
            ))}
            {!rows.length && (
              <Table.Tr>
                <Table.Td colSpan={2}>
                  <Text p="xl" ta="center" c="dimmed">
                    {t("noData")}
                  </Text>
                </Table.Td>
              </Table.Tr>
            )}
          </Table.Tbody>
        </Table>
      )}
      <Group justify="end">
        <Pagination
          total={Math.max(1, Math.ceil(rows.length / 10))}
          value={flow.page}
          onChange={flow.setPage}
        />
      </Group>
      {flow.opened && (
        <EvaluateTenantForm
          rows={rows}
          onClose={() => flow.setOpened(false)}
          onSave={flow.add}
        />
      )}
    </Stack>
  );
}
