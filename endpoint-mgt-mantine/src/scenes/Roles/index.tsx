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
import { Button, Group, Modal, Paper, Stack, Text } from "@mantine/core";
import { useTranslation } from "react-i18next";
import { useSession } from "../../contexts/SessionContext";
import { Permission } from "../../components/feedback";
import PageHeader from "../../components/PageHeader";
import CriterionFilter from "../../components/Directory/CriterionFilter";
import RoleForm from "./components/RoleForm";
import PermissionEditor from "./components/PermissionEditor";
import AddRole from "./components/AddRole";
import { useRolesList } from "./hooks/useRolesList";
import RolesTable from "./components/RolesTable";
export default function Roles() {
  return useSession().can(["rm:roles:view"]) ? (
    <RolesContent />
  ) : (
    <Permission />
  );
}
function RolesContent() {
  const { t } = useTranslation();
  const flow = useRolesList();
  const {
    location,
    navigate,
    setPage,
    setFilter,
    edit,
    setEdit,
    permissions,
    setPermissions,
    members,
    setMembers,
    removed,
    setRemoved,
    add,
    resource,
    reload,
  } = flow;
  if (flow.resource.forbidden) return <Permission />;
  return (
    <>
      <PageHeader title={t("roles")} description={t("rolesDescription")} />
      <Paper p="xl">
        <CriterionFilter
          title="searchRoles"
          loading={resource.loading}
          criteria={[
            { key: "filter", label: "name", placeholder: "inputRoleName" },
          ]}
          onSearch={(next) => {
            setFilter(next.filter ?? "");
            setPage(1);
            reload();
          }}
        />
        <RolesTable flow={flow} />
      </Paper>
      {add && (
        <AddRole
          key={location.key}
          onClose={() => navigate(location.pathname)}
          onReload={reload}
        />
      )}
      <Modal
        closeButtonProps={{ "aria-label": t("close") }}
        opened={!!edit}
        onClose={() => setEdit(undefined)}
        title={t("editRoleTitle")}
        size="40%"
        closeOnClickOutside={false}
      >
        {edit && (
          <Stack>
            <Text size="sm">{t("editRoleIntro")}</Text>
            <RoleForm
              role={edit.role}
              original={edit.original}
              onSaved={() => {
                setEdit(undefined);
                reload();
              }}
            />
          </Stack>
        )}
      </Modal>
      <Modal
        closeButtonProps={{ "aria-label": t("close") }}
        opened={!!permissions}
        onClose={() => setPermissions(undefined)}
        title={t("changeRolePermission")}
        size="40%"
        closeOnClickOutside={false}
      >
        {permissions && (
          <PermissionEditor
            key={permissions}
            name={permissions}
            removed={removed[permissions] ?? []}
            onRemoved={(next) =>
              setRemoved((old) => ({ ...old, [permissions]: next }))
            }
            onSaved={() => setPermissions(undefined)}
            onCancel={() => setPermissions(undefined)}
          />
        )}
      </Modal>
      <Modal
        closeButtonProps={{ "aria-label": t("close") }}
        opened={!!members}
        onClose={() => setMembers(undefined)}
        title={t("roleUsersTitle")}
        size={900}
        closeOnClickOutside={false}
      >
        <Paper withBorder>
          {members?.map((name) => (
            <Text
              key={name}
              p="xs"
              style={{ borderBottom: "1px solid var(--mantine-color-gray-2)" }}
            >
              {name}
            </Text>
          ))}
        </Paper>
        <Group justify="end" mt="md">
          <Button variant="default" onClick={() => setMembers(undefined)}>
            {t("cancel")}
          </Button>
          <Button onClick={() => setMembers(undefined)}>{t("ok")}</Button>
        </Group>
      </Modal>
    </>
  );
}
