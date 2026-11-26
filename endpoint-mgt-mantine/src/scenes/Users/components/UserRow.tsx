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
import { useEffect, useState } from "react";
import {
  ActionIcon,
  Anchor,
  Button,
  Checkbox,
  Group,
  Modal,
  Paper,
  Stack,
  Table,
  Text,
  Tooltip,
} from "@mantine/core";
import { IconPencil, IconTrash } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { useSession } from "../../../contexts/SessionContext";
import type { User } from "../../../services/directory/types";
import { userRoles, deleteUser } from "../../../services/api/users";
import ConfirmAction from "../../../components/Directory/ConfirmAction";
import ScopedDevices from "../../../components/Directory/ScopedDevices";
import {
  directoryFailure,
  directorySuccess,
} from "../../../components/Directory/feedback";
import UserForm from "./UserForm";
import ResetPassword from "./ResetPassword";
import UserAttributes from "./UserAttributes";
export default function UserRow({
  user,
  selected,
  onToggle,
  onReload,
  revision,
}: {
  user: User;
  selected: boolean;
  onToggle: () => void;
  onReload: () => void;
  revision: number;
}) {
  const { t } = useTranslation();
  const session = useSession();
  const [roles, setRoles] = useState<string[]>([]);
  const [modal, setModal] = useState<string>();
  useEffect(() => {
    const controller = new AbortController();
    userRoles(user.username, controller.signal)
      .then((v) => setRoles(v.roles))
      .catch((e) => {
        if (!controller.signal.aborted) directoryFailure(e, "usersLoadError");
      });
    return () => controller.abort();
  }, [user.username, revision]);
  const close = () => setModal(undefined);
  const manage = session.can([["um:users:update", "um:users:delete"]]);
  const protectedRow = ["admin", "apim_reserved_user"].includes(user.username);
  return (
    <>
      <Table.Tr>
        <Table.Td>
          <Checkbox
            aria-label={t("selectUser", { name: user.username })}
            checked={selected}
            onChange={onToggle}
          />
        </Table.Td>
        <Table.Td>{user.username}</Table.Td>
        <Table.Td>{user.firstname}</Table.Td>
        <Table.Td>{user.lastname}</Table.Td>
        <Table.Td>{user.emailAddress}</Table.Td>
        {manage && (
          <Table.Td>
            {!protectedRow && (
              <Group gap="xs">
                {session.can(["um:users:update"]) && (
                  <Tooltip label={t("editUser")}>
                    <ActionIcon
                      variant="subtle"
                      aria-label={t("editUser")}
                      onClick={() => setModal("edit")}
                    >
                      <IconPencil size={16} />
                    </ActionIcon>
                  </Tooltip>
                )}
                {session.can(["um:users:delete"]) && (
                  <ConfirmAction
                    onConfirm={async () => {
                      try {
                        await deleteUser(user.username);
                        directorySuccess("userDeleted");
                        onReload();
                      } catch (e) {
                        directoryFailure(e, "userDeleteError");
                      }
                    }}
                  >
                    {(open) => (
                      <Tooltip
                        label={t(
                          user.isRemovable
                            ? "deleteUser"
                            : "userDeletionDisabled",
                        )}
                      >
                        <ActionIcon
                          variant="subtle"
                          color="red"
                          disabled={!user.isRemovable}
                          aria-label={t("deleteUser")}
                          onClick={open}
                        >
                          <IconTrash size={16} />
                        </ActionIcon>
                      </Tooltip>
                    )}
                  </ConfirmAction>
                )}
              </Group>
            )}
          </Table.Td>
        )}
        <Table.Td>
          <Group gap="md" wrap="nowrap">
            <Anchor
              component="button"
              size="sm"
              onClick={() => {
                setModal("roles");
                setRoles([]);
                void userRoles(user.username)
                  .then((v) => setRoles(v.roles))
                  .catch((e) => directoryFailure(e, "usersLoadError"));
              }}
            >
              {t("roles")}
            </Anchor>
            <Anchor
              component="button"
              size="sm"
              onClick={() => setModal("devices")}
            >
              {t("devices")}
            </Anchor>
            <Anchor
              component="button"
              size="sm"
              onClick={() => setModal("attributes")}
            >
              {t("userAttributes")}
            </Anchor>
          </Group>
        </Table.Td>
      </Table.Tr>
      <Modal
        closeButtonProps={{ "aria-label": t("close") }}
        opened={modal === "roles"}
        onClose={close}
        title={t("userRolesTitle")}
        size={900}
        closeOnClickOutside={false}
      >
        <Paper withBorder>
          <Stack gap={0}>
            {roles.map((role) => (
              <Text
                key={role}
                p="xs"
                style={{
                  borderBottom: "1px solid var(--mantine-color-gray-2)",
                }}
              >
                {role}
              </Text>
            ))}
          </Stack>
        </Paper>
        <Group justify="end" mt="md">
          <Button variant="default" onClick={close}>
            {t("cancel")}
          </Button>
          <Button onClick={close}>{t("ok")}</Button>
        </Group>
      </Modal>
      <Modal
        closeButtonProps={{ "aria-label": t("close") }}
        opened={modal === "edit"}
        onClose={close}
        aria-label={t("editUser")}
        closeOnClickOutside={false}
      >
        {modal === "edit" && (
          <>
            <UserForm
              user={user}
              roles={roles}
              onSaved={() => {
                close();
                onReload();
              }}
            />
            <ResetPassword username={user.username} />
          </>
        )}
      </Modal>
      <Modal
        closeButtonProps={{ "aria-label": t("close") }}
        opened={modal === "devices"}
        onClose={close}
        title={t("userDevicesTitle", { name: user.username })}
        size="80%"
        closeOnClickOutside={false}
      >
        {modal === "devices" && (
          <ScopedDevices
            user
            filters={{ user: user.username }}
            emptyTitle="userDevicesEmpty"
            emptyHint="userDevicesHint"
            emptyAction="enrollNewDevice"
          />
        )}
        <Group justify="end" mt="md">
          <Button variant="default" onClick={close}>
            {t("cancel")}
          </Button>
          <Button onClick={close}>{t("ok")}</Button>
        </Group>
      </Modal>
      {modal === "attributes" && (
        <UserAttributes username={user.username} onClose={close} />
      )}
    </>
  );
}
