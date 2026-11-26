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
  Badge,
  Group,
  MultiSelect,
  NumberInput,
  Switch,
  Table,
  Text,
} from "@mantine/core";
import { useTranslation } from "react-i18next";
import type { DynamicTask } from "../../../services/platform/dynamicTasks";
export default function DynamicTaskTable({
  rows,
  onChange,
  disabled,
}: {
  rows: DynamicTask[];
  onChange: (rows: DynamicTask[]) => void;
  disabled: boolean;
}) {
  const { t } = useTranslation();
  const change = (index: number, patch: Partial<DynamicTask>) =>
    onChange(rows.map((row, i) => (i === index ? { ...row, ...patch } : row)));
  return (
    <Table withTableBorder>
      <Table.Thead>
        <Table.Tr>
          {[
            "name",
            "dtOperationCodes",
            "dtDeviceTypes",
            "dtFrequency",
            "pcEnableDisable",
          ].map((label) => (
            <Table.Th key={label}>{t(label)}</Table.Th>
          ))}
        </Table.Tr>
      </Table.Thead>
      <Table.Tbody>
        {rows.map((row, index) => (
          <Table.Tr key={row.categoryCode}>
            <Table.Td>{t(row.name)}</Table.Td>
            <Table.Td>
              <Group gap={4}>
                {row.operationCodes.map((code) => (
                  <Badge key={code.operationCode} color="gray" variant="light">
                    {code.operationCode}
                  </Badge>
                ))}
              </Group>
            </Table.Td>
            <Table.Td>
              <MultiSelect
                aria-label={t("dtDeviceTypes") + " " + t(row.name)}
                disabled={disabled}
                data={row.configurableDeviceTypes}
                value={row.deviceTypes}
                onChange={(value) => change(index, { deviceTypes: value })}
                error={
                  !row.deviceTypes.length ? t("dtTypesRequired") : undefined
                }
              />
            </Table.Td>
            <Table.Td>
              <NumberInput
                aria-label={t("dtFrequency") + " " + t(row.name)}
                disabled={disabled}
                value={row.frequency}
                onChange={(value) => change(index, { frequency: value })}
                error={
                  row.frequency === "" || Number(row.frequency) <= 0
                    ? t("dtFrequencyRequired")
                    : undefined
                }
              />
            </Table.Td>
            <Table.Td>
              <Switch
                aria-label={t("pcEnableDisable") + " " + t(row.name)}
                disabled={disabled}
                checked={row.enable}
                onChange={(event) =>
                  change(index, { enable: event.currentTarget.checked })
                }
              />
            </Table.Td>
          </Table.Tr>
        ))}
        {!rows.length && (
          <Table.Tr>
            <Table.Td colSpan={5}>
              <Text c="dimmed" ta="center" p="xl">
                {t("noData")}
              </Text>
            </Table.Td>
          </Table.Tr>
        )}
      </Table.Tbody>
    </Table>
  );
}
