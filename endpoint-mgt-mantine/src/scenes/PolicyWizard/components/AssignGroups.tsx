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
import { useCallback, useMemo, useState } from "react";
import { groupHierarchy } from "../../../services/api/groups";
import { useDebouncedValue } from "@mantine/hooks";
import {
  Alert,
  Button,
  Checkbox,
  Group,
  Loader,
  MultiSelect,
  Radio,
  Stack,
  Text,
  Tree,
} from "@mantine/core";
import type { TreeNodeData } from "@mantine/core";
import { useTranslation } from "react-i18next";
import { useSession } from "../../../contexts/SessionContext";
import { useAsyncResource } from "../../../hooks/useAsyncResource";
import { invoke } from "../../../services/api/client";
import { searchUsernames } from "../../../services/api/users";
import type { Group as DeviceGroup } from "../../../services/api/devices";
export interface Assignment {
  mode: "roles" | "users";
  roles: string[];
  users: string[];
  deviceGroups: { id: number; name: string }[];
}
export default function AssignGroups({
  value,
  change,
  back,
  next,
}: {
  value: Assignment;
  change: (assignment: Assignment) => void;
  back: () => void;
  next: () => void;
}) {
  const { t } = useTranslation();
  const { can } = useSession();
  const [search, setSearch] = useState("");
  const [keyword] = useDebouncedValue(search, 800);
  const [invalid, setInvalid] = useState(false);
  const admin = can(["gm:admin:groups:view"]);
  const canGroups = admin || can(["gm:groups:view"]);
  const canRoles = can(["rm:roles:view"]);
  const canUsers = can(["um:users:search"]);
  const roles = useAsyncResource(
    useCallback(
      (signal: AbortSignal) =>
        canRoles
          ? invoke<{ roles: string[] } | string[]>("/device-mgt/v1.0/roles", {
              params: { "user-store": "all", limit: 100 },
              signal,
            })
          : Promise.resolve([]),
      [canRoles],
    ),
  );
  const users = useAsyncResource(
    useCallback(
      (signal: AbortSignal) =>
        canUsers && keyword
          ? searchUsernames(keyword, signal)
          : Promise.resolve([]),
      [canUsers, keyword],
    ),
  );
  const groups = useAsyncResource(
    useCallback(
      (signal: AbortSignal) =>
        canGroups
          ? groupHierarchy(admin, "tree", signal)
          : Promise.resolve({ list: [], count: 0 }),
      [admin, canGroups],
    ),
  );
  const names = Array.isArray(roles.value)
    ? roles.value
    : (roles.value?.roles ?? []);
  const allGroups = useMemo(() => {
    const output: DeviceGroup[] = [];
    function walk(rows: DeviceGroup[]) {
      for (const group of rows) {
        if (!["BYOD", "COPE"].includes(group.name)) output.push(group);
        walk(group.children ?? []);
      }
    }
    walk(groups.value?.list ?? []);
    return output;
  }, [groups.value]);
  function tree(rows: DeviceGroup[]): TreeNodeData[] {
    return rows
      .filter((g) => !["BYOD", "COPE"].includes(g.name))
      .map((group) => ({
        value: String(group.id),
        label: group.name,
        children: tree(group.children ?? []),
      }));
  }
  const errors = roles.error || users.error || groups.error;
  return (
    <Stack>
      {!!errors && <Alert color="red">{t("assigneesLoadError")}</Alert>}
      <Radio.Group
        value={value.mode}
        onChange={(mode) => {
          setInvalid(false);
          change({
            ...value,
            mode: mode as Assignment["mode"],
            roles: [],
            users: [],
          });
        }}
      >
        <Group>
          <Radio value="roles" label={t("setRoles")} />
          <Radio value="users" label={t("setUsers")} />
        </Group>
      </Radio.Group>
      {value.mode === "roles" ? (
        <MultiSelect
          label={t("setRoles")}
          withAsterisk
          data={Array.from(new Set(["ANY", ...names, ...value.roles])).map(
            (role) => ({
              value: role,
              label: role === "ANY" ? t("label_any") : role,
            }),
          )}
          value={value.roles}
          disabled={!canRoles || roles.loading}
          onChange={(selected) => {
            setInvalid(false);
            const added = selected.find((x) => !value.roles.includes(x));
            change({
              ...value,
              roles:
                added === "ANY" ? ["ANY"] : selected.filter((x) => x !== "ANY"),
              users: [],
            });
          }}
          error={invalid ? t("rolesRequired") : undefined}
        />
      ) : (
        <MultiSelect
          label={t("setUsers")}
          placeholder={t("form_searchUser")}
          withAsterisk
          searchable
          searchValue={search}
          onSearchChange={setSearch}
          data={Array.from(new Set([...(users.value ?? []), ...value.users]))}
          value={value.users}
          disabled={!canUsers}
          onChange={(selected) => {
            setInvalid(false);
            change({ ...value, users: selected, roles: [] });
          }}
          error={invalid ? t("usersRequired") : undefined}
          nothingFoundMessage={users.loading ? t("loading") : t("noData")}
        />
      )}
      <Text fw={500}>
        {t("form_selectGroups")}{" "}
        <Text component="span" c="red">
          *
        </Text>
      </Text>
      <Checkbox
        label={t("label_any")}
        checked={!value.deviceGroups.length}
        disabled={!canGroups}
        onChange={(e) => {
          if (e.currentTarget.checked) change({ ...value, deviceGroups: [] });
        }}
      />
      {groups.loading ? (
        <Loader size="sm" />
      ) : (
        <Tree
          data={tree(groups.value?.list ?? [])}
          expandOnClick
          selectOnClick={false}
          renderNode={({ node, elementProps, expanded, hasChildren }) => (
            <Group {...elementProps} gap="xs">
              <Text size="xs">{hasChildren ? (expanded ? "▾" : "▸") : ""}</Text>
              <Checkbox
                disabled={!canGroups}
                label={node.label}
                checked={value.deviceGroups.some(
                  (g) => String(g.id) === node.value,
                )}
                onClick={(e) => e.stopPropagation()}
                onChange={(e) => {
                  const group = allGroups.find(
                    (g) => String(g.id) === node.value,
                  );
                  if (group)
                    change({
                      ...value,
                      deviceGroups: e.currentTarget.checked
                        ? [
                            ...value.deviceGroups,
                            { id: group.id, name: group.name },
                          ]
                        : value.deviceGroups.filter((g) => g.id !== group.id),
                    });
                }}
              />
            </Group>
          )}
        />
      )}
      <Group justify="end">
        <Button variant="default" onClick={back}>
          {t("back")}
        </Button>
        <Button
          onClick={() => {
            if (!value[value.mode].length) {
              setInvalid(true);
              return;
            }
            next();
          }}
        >
          {t("continue")}
        </Button>
      </Group>
    </Stack>
  );
}
