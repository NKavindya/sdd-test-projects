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
  Checkbox,
  Code,
  Collapse,
  Group,
  Menu,
  Paper,
  SegmentedControl,
  Table,
  Text,
  Tooltip,
} from "@mantine/core";
import { IconChevronDown } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import type { Operation } from "../../../../services/api/singleDevice";
import { relativeTime } from "../../../../services/utils/dates";
export default function OperationRows({
  operation,
  expanded,
  onExpand,
  selected,
  onSelect,
  canUpdate,
  onStatus,
}: {
  operation: Operation;
  expanded: boolean;
  onExpand: () => void;
  selected: boolean;
  onSelect: (value: boolean) => void;
  canUpdate: boolean;
  onStatus: () => void;
}) {
  const { t, i18n } = useTranslation();
  const [format, setFormat] = useState("formatted");
  const [all, setAll] = useState(false);
  const date = (value: number | undefined) => {
    if (!value) return "";
    return new Date(value < 1e12 ? value * 1000 : value).toLocaleString(
      i18n.language.slice(0, 2),
    );
  };
  const orange = !["ERROR", "COMPLETED"].includes(operation.status);
  const badge = (
    <Badge
      tt="none"
      bg={
        operation.status === "COMPLETED"
          ? "#bde4f2"
          : operation.status === "ERROR"
            ? "#ff9999"
            : "#ffc799"
      }
      c={
        operation.status === "COMPLETED"
          ? "#007279"
          : operation.status === "ERROR"
            ? "#821212"
            : "#a44632"
      }
    >
      {t("operation_" + operation.status, { defaultValue: operation.status })}
    </Badge>
  );
  const entries = Object.entries(operation);
  return (
    <>
      <Table.Tr>
        <Table.Td>
          {operation.status === "PENDING" && canUpdate && (
            <Checkbox
              aria-label={t("selectOperation", { id: operation.id })}
              checked={selected}
              onChange={(event) => onSelect(event.currentTarget.checked)}
            />
          )}
        </Table.Td>
        <Table.Td>{operation.code}</Table.Td>
        <Table.Td>
          <Tooltip label={date(operation.createdTimeStamp)}>
            <Badge variant="light" tt="none">
              {relativeTime(operation.createdTimeStamp, i18n.language)}
            </Badge>
          </Tooltip>
        </Table.Td>
        <Table.Td>{date(operation.receivedTimeStamp)}</Table.Td>
        <Table.Td>
          {orange && canUpdate ? (
            <Menu>
              <Menu.Target>
                <Button variant="transparent" p={0}>
                  {badge}
                </Button>
              </Menu.Target>
              <Menu.Dropdown>
                <Menu.Item onClick={onStatus}>ERROR</Menu.Item>
              </Menu.Dropdown>
            </Menu>
          ) : (
            badge
          )}
        </Table.Td>
        <Table.Td>
          <ActionIcon
            aria-label={t(expanded ? "hideDetails" : "operationDetails")}
            variant="subtle"
            onClick={onExpand}
          >
            <IconChevronDown />
          </ActionIcon>
        </Table.Td>
      </Table.Tr>
      <Table.Tr style={{ display: expanded ? undefined : "none" }}>
        <Table.Td colSpan={6}>
          <Collapse expanded={expanded}>
            <Paper p="sm">
              <Group justify="space-between">
                <Text>{t("operationDetails")}</Text>
                <SegmentedControl
                  value={format}
                  onChange={setFormat}
                  data={[
                    { value: "formatted", label: t("formatted") },
                    { value: "raw", label: t("raw") },
                  ]}
                />
              </Group>
              {format === "raw" ? (
                <Code block>{JSON.stringify(operation, null, 2)}</Code>
              ) : (
                <Table>
                  <Table.Tbody>
                    {(all ? entries : entries.slice(0, 5)).map(
                      ([key, value]) => (
                        <Table.Tr key={key}>
                          <Table.Th>{t(key, { defaultValue: key })}</Table.Th>
                          <Table.Td>
                            {typeof value === "object"
                              ? JSON.stringify(value)
                              : String(value ?? "")}
                          </Table.Td>
                        </Table.Tr>
                      ),
                    )}
                  </Table.Tbody>
                </Table>
              )}
              <Group>
                <Button
                  variant="subtle"
                  onClick={() => setAll((value) => !value)}
                >
                  {t(all ? "viewLess" : "viewAll")}
                </Button>
                <Button variant="subtle" onClick={onExpand}>
                  {t("hideDetails")}
                </Button>
              </Group>
            </Paper>
          </Collapse>
        </Table.Td>
      </Table.Tr>
    </>
  );
}
