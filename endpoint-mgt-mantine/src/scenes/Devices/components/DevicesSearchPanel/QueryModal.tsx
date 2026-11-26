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
  Pagination,
  ScrollArea,
  Select,
  Stack,
  Table,
  TextInput,
} from "@mantine/core";
import { IconTrash } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import type {
  SearchCondition,
  DeviceInfoField,
} from "../../../../services/api/devices";
export default function QueryModal({
  initial,
  fields,
  onConfirm,
  onClose,
}: {
  initial: SearchCondition[];
  fields: DeviceInfoField[];
  onConfirm: (rows: SearchCondition[]) => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const options = [
    { value: "DEVICE_MODEL", label: t("deviceModel") },
    ...fields
      .filter((field) => field.definedValue !== "DEVICE_MODEL")
      .map((field) => ({
        value: field.definedValue,
        label: t(field.displayValue, { defaultValue: field.displayValue }),
      })),
  ];
  const defaultRow: SearchCondition = {
    state: "AND",
    key: options[0]?.value ?? "",
    operator: "=",
    value: "",
  };
  const [rows, setRows] = useState<SearchCondition[]>(
    initial.length ? structuredClone(initial) : [defaultRow],
  );
  const [page, setPage] = useState(1);
  function update(index: number, patch: Partial<SearchCondition>) {
    setRows((previous) =>
      previous.map((row, n) => (n === index ? { ...row, ...patch } : row)),
    );
  }
  return (
    <Modal
      opened
      onClose={onClose}
      title={t("setSearchQueries")}
      size="lg"
      centered
      closeOnClickOutside={false}
    >
      <Stack>
        <Group>
          <Button
            onClick={() =>
              setRows((previous) => [...previous, { ...defaultRow }])
            }
          >
            {t("addSearchParameter")}
          </Button>
          <Button
            onClick={() => {
              setRows([{ ...defaultRow }]);
              setPage(1);
            }}
          >
            {t("clearParameters")}
          </Button>
        </Group>
        <ScrollArea>
          <Table miw={560}>
            <Table.Thead>
              <Table.Tr>
                {["state", "key", "operator", "value", ""].map((key) => (
                  <Table.Th key={key}>{key ? t(key) : ""}</Table.Th>
                ))}
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {rows.slice((page - 1) * 10, page * 10).map((row, n) => {
                const index = (page - 1) * 10 + n;
                return (
                  <Table.Tr key={index}>
                    <Table.Td>
                      <Select
                        aria-label={t("state")}
                        data={["AND", "OR"]}
                        value={row.state}
                        onChange={(value) =>
                          update(index, { state: value as "AND" | "OR" })
                        }
                      />
                    </Table.Td>
                    <Table.Td>
                      <Select
                        aria-label={t("key")}
                        data={options}
                        value={row.key}
                        onChange={(value) =>
                          update(index, { key: value ?? "" })
                        }
                      />
                    </Table.Td>
                    <Table.Td>
                      <Select
                        aria-label={t("operator")}
                        data={["=", "!=", "%"]}
                        value={row.operator}
                        onChange={(value) =>
                          update(index, { operator: value ?? "=" })
                        }
                      />
                    </Table.Td>
                    <Table.Td>
                      <TextInput
                        aria-label={t("value")}
                        placeholder={t("value")}
                        value={row.value}
                        onChange={(event) =>
                          update(index, { value: event.currentTarget.value })
                        }
                      />
                    </Table.Td>
                    <Table.Td>
                      <ActionIcon
                        aria-label={t("deleteParameter")}
                        color="red"
                        variant="subtle"
                        onClick={() =>
                          setRows((previous) =>
                            previous.filter((_, i) => i !== index),
                          )
                        }
                      >
                        <IconTrash size={16} />
                      </ActionIcon>
                    </Table.Td>
                  </Table.Tr>
                );
              })}
            </Table.Tbody>
          </Table>
          <Pagination
            total={Math.max(1, Math.ceil(rows.length / 10))}
            value={page}
            onChange={setPage}
          />
        </ScrollArea>
        <Group justify="flex-end">
          <Button variant="default" onClick={onClose}>
            {t("cancel")}
          </Button>
          <Button onClick={() => onConfirm(rows)}>{t("ok")}</Button>
        </Group>
      </Stack>
    </Modal>
  );
}
