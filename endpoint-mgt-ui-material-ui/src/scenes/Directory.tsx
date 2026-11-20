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
import { RoleDialog, PermissionDialog } from "../components/RoleDialog";
import { useState } from "react";
import {
  Button,
  IconButton,
  Link,
  Stack,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Tabs,
  Tab,
} from "@mui/material";
import {
  Delete,
  Edit,
  Devices as DevicesIcon,
  VpnKey,
} from "@mui/icons-material";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useSession } from "../contexts/Session";
import { dm } from "../services/api";
import {
  count,
  deviceView,
  items,
  text,
  type RecordData,
} from "../services/model";
import { useResource } from "../hooks/useResource";
import {
  Confirm,
  Failure,
  Loading,
  Permission,
  useNotice,
} from "../components/Feedback";
import { DataTable, Page } from "../components/Page";
import { FormDialog, type Field } from "../components/FormDialog";
import { SearchFilter } from "../components/SearchFilter";
type Kind = "users" | "roles" | "tags";
const definitions = {
  users: {
    title: "Users",
    view: "um:users:user-details:view",
    add: "um:users:add",
    update: "um:users:update",
    remove: "um:users:delete",
    path: "/users/search",
    key: "username",
    create: "Create a new user in Entgra IoT Server",
    flag: "add-new-user",
  },
  roles: {
    title: "Roles",
    view: "rm:roles:view",
    add: "rm:roles:add",
    update: "rm:roles:update",
    remove: "rm:roles:delete",
    path: "/roles",
    key: "roleName",
    create: "ADD NEW ROLE",
    flag: "add-new-role",
  },
  tags: {
    title: "Tags",
    view: "tm:tags:view",
    add: "tm:tags:create",
    update: "tm:tags:update",
    remove: "tm:tags:delete",
    path: "/tags",
    key: "id",
    create: "Add Tag",
    flag: "add-new-tag",
  },
};
export default function Directory({ kind }: { kind: Kind }) {
  const def = definitions[kind];
  const { api, can } = useSession();
  const { t } = useTranslation();
  const notice = useNotice();
  const [query, setQuery] = useSearchParams();
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);
  const [filter, setFilter] = useState("");
  const [edit, setEdit] = useState<RecordData>();
  const [remove, setRemove] = useState<RecordData>();
  const [details, setDetails] = useState<{
    title: string;
    path: string;
    params?: Record<string, unknown>;
  }>();
  const [membership, setMembership] = useState<RecordData>();
  const resource = useResource(
    (signal) =>
      can(def.view)
        ? api.get(
            dm + def.path,
            {
              offset: page * size,
              limit: size,
              ...(kind === "users" ? { filter, domain: "all" } : { filter }),
            },
            signal,
          )
        : Promise.resolve([]),
    [kind, page, size, filter, can],
  );
  const allRows = items(resource.data).map((row) =>
    kind === "roles" ? { ...row, roleName: row.roleName ?? row.name } : row,
  );
  const rows =
    kind === "tags"
      ? allRows
          .filter((row) =>
            text(row.name).toLowerCase().includes(filter.toLowerCase()),
          )
          .slice(page * size, page * size + size)
      : allRows;
  const fields: Field[] =
    kind === "tags"
      ? [
          { key: "name", label: "Name", required: true },
          { key: "description", label: "Description", multiline: true },
        ]
      : kind === "roles"
        ? [
            {
              key: "roleName",
              label: "Role Name",
              required: true,
              validate: (v) => v.length >= 3 && !/[@/\s]/.test(v),
            },
            { key: "users", label: "User List" },
          ]
        : [
            { key: "firstName", label: "First Name", required: true },
            { key: "lastName", label: "Last Name", required: true },
            {
              key: "username",
              label: "Username",
              required: true,
              validate: (v) => v.length >= 3 && !/\s/.test(v),
            },
            { key: "email", label: "Email", type: "email", required: true },
            ...(!edit
              ? [
                  {
                    key: "password",
                    label: "Password",
                    type: "password",
                    required: true,
                    validate: (v: string) => v.length >= 5 && !/\s/.test(v),
                  },
                  {
                    key: "confirm",
                    label: "Confirm Password",
                    type: "password",
                    required: true,
                  },
                ]
              : []),
          ];
  const save = async (values: Record<string, string>) => {
    if (kind === "users") {
      if (!edit && values.password !== values.confirm)
        throw new Error("validation");
      const body = Object.fromEntries(
        Object.entries(values).filter(([key]) => key !== "confirm"),
      );
      await api.send(
        edit ? "PUT" : "POST",
        dm + "/users",
        body,
        edit ? { username: edit.username } : undefined,
      );
    } else if (kind === "roles") {
      await api.send(
        edit ? "PUT" : "POST",
        dm +
          "/roles" +
          (edit ? "/" + encodeURIComponent(text(edit.roleName)) : ""),
        {
          roleName: values.roleName,
          users:
            values.users
              ?.split(",")
              .map((s) => s.trim())
              .filter(Boolean) ?? [],
        },
      );
    } else
      await api.send(
        edit ? "PUT" : "POST",
        dm + "/tags",
        edit ? values : [values],
        edit ? { tagId: edit.id } : undefined,
      );
    notice(t("Success"));
    resource.reload();
  };
  if (!can(def.view)) return <Permission />;
  return (
    <Page title={def.title}>
      <SearchFilter
        title={
          kind === "users"
            ? "Search Users"
            : kind === "roles"
              ? "Search Roles"
              : "Search Tags"
        }
        criteria={[{ key: "name", label: "Name" }]}
        onSearch={(values) => {
          setFilter(values.name ?? "");
          setPage(0);
        }}
      />
      {resource.loading ? (
        <Loading />
      ) : resource.error ? (
        <Failure error={resource.error} retry={resource.reload} />
      ) : (
        <DataTable
          rows={rows}
          id={def.key}
          page={page}
          size={size}
          total={count(resource.data)}
          onPage={setPage}
          onSize={(size) => {
            setSize(size);
            setPage(0);
          }}
          columns={[
            ...(kind === "users"
              ? [
                  { key: "username", label: "Username" },
                  { key: "firstName", label: "First Name" },
                  { key: "lastName", label: "Last Name" },
                  { key: "email", label: "Email" },
                ]
              : kind === "roles"
                ? [{ key: "roleName", label: "Role Name" }]
                : [
                    { key: "name", label: "Name" },
                    { key: "description", label: "Description" },
                  ]),
            {
              key: "members",
              label:
                kind === "roles"
                  ? "Users"
                  : kind === "users"
                    ? "Roles"
                    : "Devices",
              render: (row) => (
                <Link
                  component="button"
                  onClick={() =>
                    kind === "tags"
                      ? setMembership(row)
                      : setDetails({
                          title: kind === "roles" ? "Users" : "Roles",
                          path:
                            kind === "roles"
                              ? dm +
                                "/roles/" +
                                encodeURIComponent(text(row.roleName))
                              : dm + "/users/roles",
                          params:
                            kind === "users"
                              ? { username: row.username }
                              : undefined,
                        })
                  }
                >
                  {t(
                    kind === "roles"
                      ? "Users"
                      : kind === "users"
                        ? "Roles"
                        : "Devices",
                  )}
                </Link>
              ),
            },
            {
              key: "actions",
              label: "Actions",
              render: (row) =>
                text(row[def.key]) === "admin" ? null : (
                  <Stack direction="row">
                    {can(def.update) && (
                      <IconButton
                        aria-label={t("Edit")}
                        onClick={() => setEdit(row)}
                      >
                        <Edit sx={{ fontSize: "small" }} />
                      </IconButton>
                    )}
                    {can(def.remove) && (
                      <IconButton
                        aria-label={t("Delete")}
                        color="error"
                        onClick={() => setRemove(row)}
                      >
                        <Delete sx={{ fontSize: "small" }} />
                      </IconButton>
                    )}
                    {kind === "roles" && can("rm:roles:permissions:view") && (
                      <IconButton
                        aria-label={t("Permissions")}
                        onClick={() =>
                          setDetails({
                            title: "Permissions",
                            path:
                              dm +
                              "/roles/" +
                              encodeURIComponent(text(row.roleName)) +
                              "/permissions",
                          })
                        }
                      >
                        <VpnKey sx={{ fontSize: "small" }} />
                      </IconButton>
                    )}
                    {kind === "users" && can("dm:devices:view") && (
                      <IconButton
                        aria-label={t("Devices")}
                        onClick={() =>
                          setDetails({
                            title: "Devices",
                            path: dm + "/devices",
                            params: { user: row.username },
                          })
                        }
                      >
                        <DevicesIcon sx={{ fontSize: "small" }} />
                      </IconButton>
                    )}
                  </Stack>
                ),
            },
          ]}
        />
      )}
      {kind === "roles" && query.has(def.flag) && can(def.add) && (
        <RoleDialog close={() => setQuery({})} reload={resource.reload} />
      )}{" "}
      {(query.has(def.flag) || edit) &&
        !(kind === "roles" && !edit) &&
        can(edit ? def.update : def.add) && (
          <FormDialog
            title={edit ? "Edit" : def.create}
            fields={fields}
            submitDisabled={kind === "users" && !edit}
            initial={
              edit
                ? Object.fromEntries(
                    Object.entries(edit)
                      .filter(([, v]) => typeof v === "string")
                      .map(([k, v]) => [k, String(v)]),
                  )
                : {}
            }
            close={() => {
              setEdit(undefined);
              setQuery({});
            }}
            save={save}
            submitLabel={edit ? "Update" : "Add"}
          />
        )}
      {remove && (
        <Confirm
          title="Delete"
          body="Are you sure?"
          onClose={() => setRemove(undefined)}
          onConfirm={async () => {
            await api.send(
              "DELETE",
              dm +
                "/" +
                kind +
                (kind === "users"
                  ? ""
                  : "/" + encodeURIComponent(text(remove[def.key]))),
              undefined,
              kind === "users" ? { username: remove.username } : undefined,
            );
            resource.reload();
            notice(t("Success"));
          }}
        />
      )}
      {details &&
        (details.title === "Permissions" ? (
          <PermissionDialog
            role={decodeURIComponent(details.path.split("/").at(-2) ?? "")}
            close={() => setDetails(undefined)}
            reload={resource.reload}
          />
        ) : (
          <Details
            title={details.title}
            path={details.path}
            params={details.params}
            close={() => setDetails(undefined)}
          />
        ))}{" "}
      {membership && (
        <TagDevices tag={membership} close={() => setMembership(undefined)} />
      )}
    </Page>
  );
}
function Details({
  title,
  path,
  params,
  close,
}: {
  title: string;
  path: string;
  params?: Record<string, unknown>;
  close: () => void;
}) {
  const { api } = useSession();
  const { t } = useTranslation();
  const resource = useResource(
    (signal) => api.get(path, params, signal),
    [path],
  );
  const rows = items(resource.data);
  return (
    <Dialog open onClose={close} fullWidth maxWidth="md">
      <DialogTitle>{t(title)}</DialogTitle>
      <DialogContent>
        {resource.loading ? (
          <Loading />
        ) : resource.error ? (
          <Failure error={resource.error} />
        ) : (
          <DataTable
            rows={rows}
            columns={
              title === "Devices"
                ? [
                    { key: "name", label: "Device" },
                    { key: "type", label: "Type" },
                  ]
                : [
                    {
                      key: "name",
                      label: "Name",
                      render: (row) =>
                        text(row.name ?? row.roleName ?? row.username),
                    },
                  ]
            }
          />
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={close}>{t("OK")}</Button>
      </DialogActions>
    </Dialog>
  );
}
function TagDevices({ tag, close }: { tag: RecordData; close: () => void }) {
  const { api, can } = useSession();
  const { t } = useTranslation();
  const notice = useNotice();
  const [tab, setTab] = useState(0);
  const [selected, setSelected] = useState<string[]>([]);
  const [page, setPage] = useState(0);
  const resource = useResource(
    (signal) =>
      api.get(
        dm + "/devices",
        {
          ...(tab === 0 ? { tag: [tag.name] } : { excludeTagId: tag.id }),
          offset: page * 10,
          limit: 10,
        },
        signal,
      ),
    [tab, page],
  );
  const rows = items(resource.data).map((row) => ({
    ...row,
    ...deviceView(row),
  }));
  const navigate = useNavigate();
  return (
    <Dialog open onClose={close} fullWidth maxWidth="lg">
      <DialogTitle>{t("TAG DEVICES")}</DialogTitle>
      <DialogContent>
        <Tabs
          value={tab}
          onChange={(_, tab) => {
            setTab(tab);
            setPage(0);
            setSelected([]);
          }}
        >
          <Tab label={t("Already Assigned Devices")} />
          <Tab label={t("Assign New Devices")} />
        </Tabs>
        {resource.loading ? (
          <Loading />
        ) : resource.error ? (
          <Failure error={resource.error} />
        ) : (
          <DataTable
            rows={rows}
            id="id"
            selected={selected}
            onSelect={setSelected}
            page={page}
            total={count(resource.data)}
            onPage={setPage}
            columns={[
              {
                key: "name",
                label: "Device",
                render: (row) => (
                  <Link
                    component="button"
                    onClick={() => {
                      close();
                      navigate(`/devices/${row.type}/${row.id}/info`);
                    }}
                  >
                    {text(row.name)}
                  </Link>
                ),
              },
              { key: "type", label: "Type" },
              { key: "owner", label: "Owner" },
              { key: "status", label: "Status" },
            ]}
          />
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={close}>{t("Cancel")}</Button>
        <Button
          disabled={
            !selected.length ||
            !can(["tm:tags:mapping:create", "tm:tags:mapping:delete"])
          }
          onClick={() => {
            const chosen = rows.filter((row) => selected.includes(row.id));
            if (new Set(chosen.map((row) => row.type)).size !== 1) {
              notice(t("Error"), "error");
              return;
            }
            void api
              .send(tab === 0 ? "DELETE" : "POST", dm + "/tags/mapping", {
                deviceType: chosen[0].type,
                deviceIdentifiers: selected,
                tags: [tag.name],
              })
              .then(() => {
                setSelected([]);
                resource.reload();
                notice(t("Success"));
              })
              .catch(() => notice(t("Error"), "error"));
          }}
        >
          {t(tab === 0 ? "Unassign Tags" : "Assign Tags")}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
