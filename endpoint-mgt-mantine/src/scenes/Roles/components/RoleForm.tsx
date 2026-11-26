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
  Alert,
  Button,
  Group,
  MultiSelect,
  Select,
  Stack,
  TextInput,
} from "@mantine/core";
import { useForm } from "@mantine/form";
import { useTranslation } from "react-i18next";
import { useSession } from "../../../contexts/SessionContext";
import { splitStore, type Role } from "../../../services/directory/types";
import { userStores } from "../../../services/api/users";
import { roleUsers, createRole, updateRole } from "../../../services/api/roles";
import {
  directoryFailure,
  directorySuccess,
} from "../../../components/Directory/feedback";
export default function RoleForm({
  role,
  original,
  onSaved,
}: {
  role?: Role;
  original?: string;
  onSaved: (name: string) => void;
}) {
  const { t } = useTranslation();
  const session = useSession();
  const canUsers = session.can(["um:users:user-details:view"]);
  const [stores, setStores] = useState(["PRIMARY"]);
  const [users, setUsers] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const parsed = splitStore(role?.roleName ?? "");
  const form = useForm({
    initialValues: {
      store: role ? parsed.domain : "PRIMARY",
      name: parsed.username,
      users: role?.users ?? [],
    },
    validate: {
      name: (v) =>
        !v
          ? t("fieldRequired")
          : v.length < 3 || /[@/\s]/.test(v)
            ? t("roleNameRule")
            : null,
    },
  });
  const store = form.values.store;
  useEffect(() => {
    if (!canUsers) return;
    const controller = new AbortController();
    userStores(controller.signal)
      .then((v) => setStores(v.userStores))
      .catch((e) => {
        if (!controller.signal.aborted) directoryFailure(e, "usersLoadError");
      });
    return () => controller.abort();
  }, [canUsers]);
  useEffect(() => {
    if (!canUsers) return;
    const controller = new AbortController();
    roleUsers(store, controller.signal)
      .then((v) => setUsers(v.users.map((u) => u.username)))
      .catch((e) => {
        if (!controller.signal.aborted) directoryFailure(e, "usersLoadError");
      });
    return () => controller.abort();
  }, [store, canUsers]);
  return (
    <form
      className="directory-form"
      noValidate
      onSubmit={form.onSubmit(async (v) => {
        setBusy(true);
        const name = v.store + "/" + v.name;
        try {
          if (role)
            await updateRole(original ?? role.roleName, {
              roleName: name,
              users: v.users,
            });
          else
            await createRole({
              roleName: name,
              ...(v.users.length ? { users: v.users } : {}),
            });
          directorySuccess(role ? "roleUpdated" : "roleAdded");
          onSaved(name);
        } catch (e) {
          directoryFailure(e, role ? "roleUpdateError" : "roleCreateError");
        } finally {
          setBusy(false);
        }
      })}
    >
      <Stack>
        {!canUsers && (
          <Alert color="yellow">{t("directoryFieldsRestricted")}</Alert>
        )}
        <Select
          label={t("userStoreDomain")}
          disabled={!!role || !canUsers}
          data={[...new Set([store, ...stores])]}
          {...form.getInputProps("store")}
        />
        <TextInput
          required
          label={t("roleName")}
          {...form.getInputProps("name")}
        />
        <MultiSelect
          searchable
          label={t("userList")}
          placeholder={t("selectUsers")}
          disabled={!canUsers}
          data={[...new Set([...users, ...form.values.users])]}
          {...form.getInputProps("users")}
        />
        <Group justify="end">
          <Button type="submit" loading={busy}>
            {t(role ? "update" : "add")}
          </Button>
        </Group>
      </Stack>
    </form>
  );
}
