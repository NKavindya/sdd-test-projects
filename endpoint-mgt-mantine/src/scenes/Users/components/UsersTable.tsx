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
  Alert,
  Button,
  Checkbox,
  Group,
  LoadingOverlay,
  Paper,
  Table,
} from "@mantine/core";
import { IconMail } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import Pager from "../../../components/Directory/Pager";
import UserRow from "./UserRow";
import type { useUsersList } from "../hooks/useUsersList";
export default function UsersTable({
  flow,
}: {
  flow: ReturnType<typeof useUsersList>;
}) {
  const { t } = useTranslation();
  const {
    session,
    revision,
    page,
    size,
    selected,
    setSelected,
    setInvite,
    resource,
    reload,
    rows,
    all,
    manage,
    setPage,
    setSize,
  } = flow;
  return (
    <Paper withBorder p="sm" pos="relative">
      <LoadingOverlay visible={resource.loading} />
      {!session.can(["um:users:update", "um:users:delete"]) && (
        <Alert color="yellow" mb="md">
          {t("usersManageRestricted")}
        </Alert>
      )}
      {session.can(["um:users:invite"]) && (
        <Group mb="sm">
          <Button
            variant="subtle"
            leftSection={<IconMail size={16} />}
            disabled={!selected.length}
            onClick={() => setInvite(true)}
          >
            {t("invite")}
          </Button>
        </Group>
      )}
      <Table verticalSpacing="md">
        <Table.Thead>
          <Table.Tr>
            <Table.Th>
              <Checkbox
                aria-label={t("selectAllUsers")}
                checked={all}
                indeterminate={
                  !all && rows.some((u) => selected.includes(u.username))
                }
                onChange={(e) => {
                  const checked = e.currentTarget.checked;
                  setSelected((old) =>
                    checked
                      ? [...new Set([...old, ...rows.map((u) => u.username)])]
                      : old.filter((n) => !rows.some((u) => u.username === n)),
                  );
                }}
              />
            </Table.Th>
            {["username", "firstName", "lastName", "email"].map((key) => (
              <Table.Th key={key}>{t(key)}</Table.Th>
            ))}
            {manage && <Table.Th>{t("actions")}</Table.Th>}
            <Table.Th />
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {rows.map((user) => (
            <UserRow
              key={user.username}
              user={user}
              revision={revision}
              selected={selected.includes(user.username)}
              onToggle={() =>
                setSelected((old) =>
                  old.includes(user.username)
                    ? old.filter((n) => n !== user.username)
                    : [...old, user.username],
                )
              }
              onReload={reload}
            />
          ))}
          {!rows.length && !resource.loading && (
            <Table.Tr>
              <Table.Td colSpan={7}>{t("noData")}</Table.Td>
            </Table.Tr>
          )}
        </Table.Tbody>
      </Table>
      <Pager
        page={page}
        size={size}
        total={resource.value?.count ?? 0}
        loading={resource.loading}
        kind="users"
        onChange={(p, s) => {
          setPage(p);
          setSize(s);
        }}
      />
    </Paper>
  );
}
