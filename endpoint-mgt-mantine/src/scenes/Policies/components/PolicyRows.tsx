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
  Badge,
  Button,
  Checkbox,
  Group,
  Table,
  Text,
  Tooltip,
} from "@mantine/core";
import { IconCopy, IconEdit, IconEye } from "@tabler/icons-react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useSession } from "../../../contexts/SessionContext";
import { relativeTime } from "../../../services/utils/dates";
import type { Policy } from "../../../services/policies/types";
import PlatformIcon from "../../../components/devices/PlatformIcon";
export default function PolicyRows({
  rows,
  selected,
  select,
  assignees,
}: {
  rows: Policy[];
  selected: number[];
  select: (ids: number[]) => void;
  assignees: (policy: Policy) => void;
}) {
  const { t, i18n } = useTranslation();
  const { can } = useSession();
  return (
    <Table.ScrollContainer minWidth={1100}>
      <Table highlightOnHover striped>
        <Table.Thead>
          <Table.Tr>
            <Table.Th>
              <Checkbox
                aria-label={t("selectPage")}
                checked={
                  !!rows.length &&
                  rows.every((row) => selected.includes(row.id))
                }
                indeterminate={
                  selected.length > 0 &&
                  !rows.every((row) => selected.includes(row.id))
                }
                onChange={(e) =>
                  select(
                    e.currentTarget.checked ? rows.map((row) => row.id) : [],
                  )
                }
              />
            </Table.Th>
            {[
              "policyName",
              "deviceType",
              "description",
              "updatedTime",
              "assignees",
              "status",
              "compliance",
              "policyType",
              "actions",
            ].map((key) => (
              <Table.Th key={key}>{key === "assignees" ? "" : t(key)}</Table.Th>
            ))}
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {rows.map((row) => (
            <Table.Tr key={row.id}>
              <Table.Td>
                <Checkbox
                  aria-label={row.policyName}
                  checked={selected.includes(row.id)}
                  onChange={(e) =>
                    select(
                      e.currentTarget.checked
                        ? [...selected, row.id]
                        : selected.filter((id) => id !== row.id),
                    )
                  }
                />
              </Table.Td>
              <Table.Td>
                <Text size="sm">{row.policyName}</Text>
                <Text size="xs" c="dimmed">
                  {t("createdRelative", {
                    time: relativeTime(
                      row.created ?? row.createdTimeStamp,
                      i18n.language,
                    ),
                  })}
                </Text>
              </Table.Td>
              <Table.Td>
                <PlatformIcon type={row.profile.deviceType} />
              </Table.Td>
              <Table.Td>
                <Text size="sm" truncate maw={200}>
                  {row.description}
                </Text>
              </Table.Td>
              <Table.Td>
                {relativeTime(row.updatedTimeStamp, i18n.language)}
              </Table.Td>
              <Table.Td>
                <Button
                  size="compact-xs"
                  variant="subtle"
                  onClick={() => assignees(row)}
                >
                  {t("assignees")}
                </Button>
              </Table.Td>
              <Table.Td>
                <Group gap={4}>
                  <Badge tt="none" color={row.active ? "green" : "gray"}>
                    {t(row.active ? "active" : "inactive")}
                  </Badge>
                  {row.updated && (
                    <Badge tt="none" color="blue">
                      {t("updated")}
                    </Badge>
                  )}
                </Group>
              </Table.Td>
              <Table.Td>{t(row.compliance)}</Table.Td>
              <Table.Td>{t(row.policyType)}</Table.Td>
              <Table.Td>
                <Group gap={4}>
                  {can(["pm:policies:update"]) && (
                    <Tooltip label={t("editPolicy")}>
                      <ActionIcon
                        component={Link}
                        to={"/policy/edit/" + row.id}
                        aria-label={t("editPolicy")}
                        variant="subtle"
                      >
                        <IconEdit size={17} />
                      </ActionIcon>
                    </Tooltip>
                  )}
                  <Tooltip label={t("viewPolicy")}>
                    <ActionIcon
                      component={Link}
                      to={"/policy/view/" + row.id}
                      aria-label={t("viewPolicy")}
                      variant="subtle"
                    >
                      <IconEye size={17} />
                    </ActionIcon>
                  </Tooltip>
                  {can(["pm:policies:update"]) && (
                    <Tooltip label={t("duplicatePolicy")}>
                      <ActionIcon
                        component={Link}
                        to={"/policy/duplicate/" + row.id}
                        aria-label={t("duplicatePolicy")}
                        variant="subtle"
                      >
                        <IconCopy size={17} />
                      </ActionIcon>
                    </Tooltip>
                  )}
                </Group>
              </Table.Td>
            </Table.Tr>
          ))}
        </Table.Tbody>
      </Table>
    </Table.ScrollContainer>
  );
}
