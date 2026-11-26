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
  Button,
  Group,
  LoadingOverlay,
  Pagination,
  Paper,
  Stack,
  Table,
  Text,
} from "@mantine/core";
import { IconPlus } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { useAdmx } from "../hooks/useAdmx";
import AdmxImport from "./AdmxImport";
export default function WindowsAdmx() {
  const { t } = useTranslation();
  const flow = useAdmx();
  const [page, setPage] = useState(1);
  return (
    <Stack>
      <Group justify="end">
        <Button
          variant="subtle"
          leftSection={<IconPlus size={16} />}
          onClick={() => flow.setOpened(true)}
        >
          {t("admxImport")}
        </Button>
      </Group>
      <Paper pos="relative">
        <LoadingOverlay visible={flow.resource.loading} />
        <Table withTableBorder>
          <Table.Thead>
            <Table.Tr>
              {["admxNamespace", "admxFeatureCode", "created"].map((k) => (
                <Table.Th key={k}>{t(k)}</Table.Th>
              ))}
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {flow.rows.slice((page - 1) * 10, page * 10).map((row) => (
              <Table.Tr key={row.namespace}>
                <Table.Td>{row.namespace}</Table.Td>
                <Table.Td>{row.featureCode}</Table.Td>
                <Table.Td>{row.createDate}</Table.Td>
              </Table.Tr>
            ))}
            {!flow.rows.length && (
              <Table.Tr>
                <Table.Td colSpan={3}>
                  <Text ta="center" p="xl" c="dimmed">
                    {t("noData")}
                  </Text>
                </Table.Td>
              </Table.Tr>
            )}
          </Table.Tbody>
        </Table>
      </Paper>
      <Pagination
        total={Math.max(1, Math.ceil(flow.rows.length / 10))}
        value={page}
        onChange={setPage}
      />
      <AdmxImport flow={flow} />
    </Stack>
  );
}
