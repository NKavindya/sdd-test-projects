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
  Anchor,
  Alert,
  Button,
  Box,
  Group,
  ScrollArea,
  Stack,
  Table,
  Text,
  Tooltip,
} from "@mantine/core";
import { IconTrash, IconPlus } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import {
  editTableCell,
  record,
  tableDefaults,
} from "../../../../services/policies/engine";
import { useSession } from "../../../../contexts/SessionContext";
import { resolveDocumentation } from "../../../../components/docs/resolveDocumentation";
import Widget, { type WidgetProps } from "./Widget";
export default function PolicyTable(props: WidgetProps) {
  const { item, disabled, error, onChange } = props;
  const { t } = useTranslation();
  const { branding, config } = useSession();
  const [cellErrors, setCellErrors] = useState<Record<string, string>>({});
  const rows = Array.isArray(item.value) ? item.value : [];
  const columns = item.table?.columns ?? [];
  return (
    <Stack gap="sm" role="group" aria-label={t(item.label ?? item.key)}>
      <Group justify="space-between">
        <Text fw={500}>
          {t(item.label ?? item.key)}
          {item.isRequired || item.isNoneEmptyTable ? (
            <Text component="span" c="red">
              {" "}
              *
            </Text>
          ) : null}
        </Text>
        {
          <Button
            disabled={disabled}
            leftSection={<IconPlus size={16} />}
            onClick={() => onChange([...rows, tableDefaults(item)])}
          >
            {t("add")}
          </Button>
        }
      </Group>
      <ScrollArea mah={rows.length ? 600 : undefined}>
        <Table miw={Math.max(450, columns.length * 180)}>
          <Table.Thead>
            <Table.Tr>
              {columns.map((column) => {
                const help = column.docLink
                  ? resolveDocumentation(
                      column.docLink,
                      branding.docUrl,
                      config.documents,
                      location.origin,
                    )
                  : undefined;
                return (
                  <Table.Th key={column.key}>
                    <Tooltip
                      label={column.tooltip ? t(column.tooltip) : ""}
                      disabled={!column.tooltip}
                    >
                      <span>
                        {t(column.name ?? column.key)}
                        {column.isRequired || column.isNoneEmptyTable ? (
                          <Text component="span" c="red">
                            {" "}
                            *
                          </Text>
                        ) : null}
                      </span>
                    </Tooltip>
                    {help && (
                      <Anchor
                        href={help}
                        target="_blank"
                        rel="noopener noreferrer"
                        size="xs"
                      >
                        {t("seeMoreDetails")}
                      </Anchor>
                    )}
                  </Table.Th>
                );
              })}
              {!disabled && <Table.Th />}
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {rows.map((row, index) => (
              <Table.Tr key={index}>
                {columns.map((column) => (
                  <Table.Td key={column.key}>
                    <Widget
                      {...props}
                      item={{
                        ...column,
                        label: column.name ?? column.key,
                        tooltip: undefined,
                        value:
                          item.key === "restricted-applications" &&
                          (column.searchInput || column.packageSearchInput)
                            ? row
                            : record(row)[column.key],
                        isRequired: false,
                      }}
                      error={
                        cellErrors[index + "/" + column.key] ??
                        (error && column.isRequired && !record(row)[column.key]
                          ? "allTableFields"
                          : undefined)
                      }
                      onChange={(value, failure) => {
                        const next = { ...cellErrors };
                        const key = index + "/" + column.key;
                        if (failure) next[key] = failure;
                        else delete next[key];
                        setCellErrors(next);
                        onChange(
                          rows.map((r, i) =>
                            i === index
                              ? editTableCell(item, record(row), column, value)
                              : r,
                          ),
                          Object.values(next)[0],
                        );
                      }}
                    />
                  </Table.Td>
                ))}
                {!disabled && (
                  <Table.Td>
                    <ActionIcon
                      color="red"
                      radius="xl"
                      variant="light"
                      aria-label={t("deleteRow", { number: index + 1 })}
                      onClick={() =>
                        onChange(rows.filter((_, i) => i !== index))
                      }
                    >
                      <IconTrash size={16} />
                    </ActionIcon>
                  </Table.Td>
                )}
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      </ScrollArea>
      {!rows.length && (
        <Text ta="center" c="dimmed" p="lg">
          {t("noData")}
        </Text>
      )}
      <Box mih={disabled ? 0 : 56}>
        {error && <Alert color="red">{t(error)}</Alert>}
      </Box>
    </Stack>
  );
}
