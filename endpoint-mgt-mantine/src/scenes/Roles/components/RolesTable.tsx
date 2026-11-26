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
  Anchor,
  Checkbox,
  Group,
  LoadingOverlay,
  Paper,
  Table,
  Tooltip,
} from "@mantine/core";
import { IconPencil, IconTrash, IconFilePlus } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import Pager from "../../../components/Directory/Pager";
import ConfirmAction from "../../../components/Directory/ConfirmAction";
import {
  directoryFailure,
  directorySuccess,
} from "../../../components/Directory/feedback";
import { deleteRole } from "../../../services/api/roles";
import type { useRolesList } from "../hooks/useRolesList";
export default function RolesTable({
  flow,
}: {
  flow: ReturnType<typeof useRolesList>;
}) {
  const { t } = useTranslation();
  const {
    page,
    setPage,
    size,
    setSize,
    selected,
    setSelected,
    setPermissions,
    resource,
    reload,
    rows,
    manage,
    openRole,
  } = flow;
  return (
    <Paper withBorder p="sm" pos="relative">
      <LoadingOverlay visible={resource.loading} />
      {!manage && (
        <Alert color="yellow" mb="md">
          {t("rolesManageRestricted")}
        </Alert>
      )}
      <Table verticalSpacing="md">
        <Table.Thead>
          <Table.Tr>
            <Table.Th>
              <Checkbox
                aria-label={t("selectAllRoles")}
                checked={
                  !!rows.length && rows.every((n) => selected.includes(n))
                }
                onChange={(e) =>
                  setSelected(e.currentTarget.checked ? rows : [])
                }
              />
            </Table.Th>
            <Table.Th>{t("roleName")}</Table.Th>
            {manage && <Table.Th>{t("actions")}</Table.Th>}
            <Table.Th />
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {rows.map((name) => (
            <Table.Tr key={name}>
              <Table.Td>
                <Checkbox
                  aria-label={t("selectRole", { name })}
                  checked={selected.includes(name)}
                  onChange={() =>
                    setSelected((old) =>
                      old.includes(name)
                        ? old.filter((n) => n !== name)
                        : [...old, name],
                    )
                  }
                />
              </Table.Td>
              <Table.Td>{name}</Table.Td>
              {manage && (
                <Table.Td>
                  {name !== "admin" && (
                    <Group gap="xs">
                      <Tooltip label={t("editRole")}>
                        <ActionIcon
                          variant="subtle"
                          aria-label={t("editRole")}
                          onClick={() => void openRole(name, "edit")}
                        >
                          <IconPencil size={16} />
                        </ActionIcon>
                      </Tooltip>
                      <Tooltip label={t("editPermissions")}>
                        <ActionIcon
                          variant="subtle"
                          aria-label={t("editPermissions")}
                          onClick={() => setPermissions(name)}
                        >
                          <IconFilePlus size={16} />
                        </ActionIcon>
                      </Tooltip>
                      <ConfirmAction
                        onConfirm={async () => {
                          try {
                            await deleteRole(name);
                            directorySuccess("roleDeleted");
                            reload();
                          } catch (e) {
                            directoryFailure(e, "roleDeleteError");
                          }
                        }}
                      >
                        {(open) => (
                          <Tooltip label={t("removeRole")}>
                            <ActionIcon
                              variant="subtle"
                              color="red"
                              aria-label={t("removeRole")}
                              onClick={open}
                            >
                              <IconTrash size={16} />
                            </ActionIcon>
                          </Tooltip>
                        )}
                      </ConfirmAction>
                    </Group>
                  )}
                </Table.Td>
              )}
              <Table.Td>
                <Anchor
                  component="button"
                  size="sm"
                  onClick={() => void openRole(name, "users")}
                >
                  {t("users")}
                </Anchor>
              </Table.Td>
            </Table.Tr>
          ))}
          {!rows.length && !resource.loading && (
            <Table.Tr>
              <Table.Td colSpan={4}>{t("noData")}</Table.Td>
            </Table.Tr>
          )}
        </Table.Tbody>
      </Table>
      <Pager
        page={page}
        size={size}
        total={resource.value?.count ?? 0}
        loading={resource.loading}
        kind="roles"
        onChange={(p, s) => {
          setPage(p);
          setSize(s);
        }}
      />
    </Paper>
  );
}
