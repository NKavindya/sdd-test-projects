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
  Divider,
  Group,
  MultiSelect,
  PasswordInput,
  Select,
  Stack,
  TextInput,
} from "@mantine/core";
import { useForm } from "@mantine/form";
import { useTranslation } from "react-i18next";
import { useSession } from "../../../contexts/SessionContext";
import type { User } from "../../../services/directory/types";
import { splitStore } from "../../../services/directory/types";
import {
  createUser,
  updateUser,
  userStores,
  roleOptions,
} from "../../../services/api/users";
import {
  directoryFailure,
  directorySuccess,
} from "../../../components/Directory/feedback";
export default function UserForm({
  user,
  roles: initialRoles = [],
  onSaved,
}: {
  user?: User;
  roles?: string[];
  onSaved: () => void;
}) {
  const { t } = useTranslation();
  const session = useSession();
  const canRoles = session.can(["rm:roles:view"]);
  const canStores = session.can(["um:users:user-details:view"]);
  const [stores, setStores] = useState(["PRIMARY"]);
  const [options, setOptions] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const form = useForm({
    initialValues: {
      store: user ? splitStore(user.username).domain : "PRIMARY",
      username: user?.username ?? "",
      firstname: user?.firstname ?? "",
      lastname: user?.lastname ?? "",
      emailAddress: user?.emailAddress ?? "",
      password: "",
      confirm: "",
      roles: initialRoles,
    },
    validateInputOnBlur: true,
    validate: {
      firstname: (v) => (v ? null : t("userFirstNameRequired")),
      lastname: (v) => (v ? null : t("userLastNameRequired")),
      username: (v) => (v ? null : t("userUsernameRequired")),
      emailAddress: (v) =>
        !v
          ? t("userEmailRequired")
          : /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)
            ? null
            : t("userEmailInvalid"),
      password: (v) =>
        user
          ? null
          : !v
            ? t("userPasswordRequired")
            : v.length < 5 || /\s/.test(v)
              ? t("userPasswordRule")
              : null,
      confirm: (v, values) =>
        user
          ? null
          : !v
            ? t("userConfirmRequired")
            : v !== values.password
              ? t("userPasswordsMismatch")
              : null,
      roles: (v) => (v.length ? null : t("userRolesRequired")),
    },
  });
  const store = form.values.store;
  const rolesKey = JSON.stringify(initialRoles);
  const setFieldValue = form.setFieldValue;
  const editUsername = user?.username;
  useEffect(() => {
    if (editUsername) setFieldValue("roles", JSON.parse(rolesKey) as string[]);
  }, [rolesKey, editUsername, setFieldValue]);
  useEffect(() => {
    if (!canStores) return;
    const controller = new AbortController();
    userStores(controller.signal)
      .then((v) => setStores(v.userStores))
      .catch((e) => {
        if (!controller.signal.aborted) directoryFailure(e, "usersLoadError");
      });
    return () => controller.abort();
  }, [canStores]);
  useEffect(() => {
    if (!canRoles) return;
    const controller = new AbortController();
    roleOptions(store, controller.signal)
      .then((v) => setOptions(v.roles))
      .catch((e) => {
        if (!controller.signal.aborted) directoryFailure(e, "rolesLoadError");
      });
    return () => controller.abort();
  }, [canRoles, store]);
  return (
    <form
      className="directory-form"
      noValidate
      onSubmit={form.onSubmit(async (values) => {
        setBusy(true);
        const profile = {
          firstname: values.firstname,
          lastname: values.lastname,
          emailAddress: values.emailAddress,
          roles: values.roles,
        };
        try {
          if (user) await updateUser(user.username, profile);
          else
            await createUser({
              ...profile,
              username: values.store + "/" + values.username,
              password: values.password,
            });
          directorySuccess(user ? "userUpdated" : "userAdded");
          onSaved();
        } catch (e) {
          directoryFailure(e, user ? "userUpdateError" : "userCreateError");
        } finally {
          setBusy(false);
        }
      })}
    >
      <Stack>
        <Divider label={t("updateUserDetails")} />
        {!canRoles && (
          <Alert color="yellow">{t("directoryFieldsRestricted")}</Alert>
        )}
        <Select
          label={t("userStoreDomain")}
          data={[...new Set([store, ...stores])]}
          disabled={!!user || !canStores}
          {...form.getInputProps("store")}
        />
        <TextInput
          required
          label={t("firstName")}
          {...form.getInputProps("firstname")}
        />
        <TextInput
          required
          label={t("lastName")}
          {...form.getInputProps("lastname")}
        />
        <TextInput
          required
          label={t("username")}
          disabled={!!user}
          description={!user ? t("userUsernameHint") : undefined}
          {...form.getInputProps("username")}
        />
        <TextInput
          required
          label={t("email")}
          {...form.getInputProps("emailAddress")}
        />
        {!user && (
          <>
            <PasswordInput
              required
              label={t("password")}
              {...form.getInputProps("password")}
              onChange={(e) => {
                form.setFieldValue("password", e.currentTarget.value);
                if (form.values.confirm)
                  form.setFieldError(
                    "confirm",
                    form.values.confirm !== e.currentTarget.value
                      ? t("userPasswordsMismatch")
                      : null,
                  );
              }}
            />
            <PasswordInput
              required
              label={t("userConfirmPasswordLabel")}
              {...form.getInputProps("confirm")}
            />
          </>
        )}
        <MultiSelect
          required
          searchable
          label={t("userRoles")}
          placeholder={t("selectUserRoles")}
          data={[...new Set([...options, ...form.values.roles])]}
          disabled={!canRoles}
          {...form.getInputProps("roles")}
        />
        <Group justify="end">
          <Button type="submit" loading={busy} disabled={!canRoles}>
            {t(user ? "update" : "add")}
          </Button>
        </Group>
      </Stack>
    </form>
  );
}
