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
import { useServiceProviders } from "../hooks/useServiceProviders";
import ServiceProviderForm from "./ServiceProviderForm";
export default function ServiceProviders() {
  return useSession().can(["dm:metadata:view"]) ? <Content /> : <Permission />;
}
function Content() {
  const { t } = useTranslation();
  const flow = useServiceProviders();
  return (
    <Stack>
      {!flow.canUpdate && (
        <Alert color="yellow">{t("pcProvidersPermission")}</Alert>
      )}
      <Group justify="end">
        <Button
          disabled={!flow.canUpdate || flow.busy}
          onClick={() => flow.setOpened(true)}
        >
          {t("pcAddProvider")}
        </Button>
      </Group>
      <Table withTableBorder>
        <Table.Thead>
          <Table.Tr>
            <Table.Th>{t("name")}</Table.Th>
            <Table.Th>{t("description")}</Table.Th>
            <Table.Th>{t("action")}</Table.Th>
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {flow.rows
            .slice((flow.page - 1) * 10, flow.page * 10)
            .map((row, index) => (
              <Table.Tr key={index}>
                <Table.Td>{row.name}</Table.Td>
                <Table.Td>{row.description}</Table.Td>
                <Table.Td>
                  <ConfirmAction
                    onConfirm={async () => {
                      await flow.remove(row);
                    }}
                  >
                    {(open) => (
                      <ActionIcon
                        variant="subtle"
                        color="red"
                        disabled={!flow.canUpdate || flow.busy}
                        aria-label={t("pcRemoveProvider")}
                        onClick={open}
                      >
                        <IconTrash size={16} />
                      </ActionIcon>
                    )}
                  </ConfirmAction>
                </Table.Td>
              </Table.Tr>
            ))}
          {!flow.rows.length && (
            <Table.Tr>
              <Table.Td colSpan={3}>
                <Text ta="center" c="dimmed" p="xl">
                  {t("noData")}
                </Text>
              </Table.Td>
            </Table.Tr>
          )}
        </Table.Tbody>
      </Table>
      <Group justify="end">
        <Pagination
          total={Math.max(1, Math.ceil(flow.rows.length / 10))}
          value={flow.page}
          onChange={flow.setPage}
        />
      </Group>
      <ServiceProviderForm
        opened={flow.opened}
        onClose={() => flow.setOpened(false)}
        onSave={flow.add}
      />
    </Stack>
  );
}
