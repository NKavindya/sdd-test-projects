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
  Button,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  Stack,
  Step,
  StepLabel,
  Stepper,
  TextField,
  Typography,
} from "@mui/material";
import { useTranslation } from "react-i18next";
import { useSession } from "../contexts/Session";
import { dm } from "../services/api";
import { list, record, text, type RecordData } from "../services/model";
import { useResource } from "../hooks/useResource";
import { Failure, Loading } from "./Feedback";
export function RoleDialog({
  close,
  reload,
}: {
  close: () => void;
  reload: () => void;
}) {
  const { api, can } = useSession();
  const { t } = useTranslation();
  const [role, setRole] = useState("");
  const [store, setStore] = useState("PRIMARY");
  const [users, setUsers] = useState("");
  const [created, setCreated] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>();
  if (created)
    return (
      <PermissionDialog
        newlyCreated
        role={created}
        store={store}
        close={close}
        reload={reload}
      />
    );
  return (
    <Dialog open onClose={busy ? undefined : close} fullWidth>
      <DialogTitle>{t("ADD NEW ROLE")}</DialogTitle>
      <DialogContent>
        <Stepper activeStep={0} sx={{ my: 2 }}>
          {["Create Role", "Assign Permissions"].map((label) => (
            <Step key={label}>
              <StepLabel>{t(label)}</StepLabel>
            </Step>
          ))}
        </Stepper>
        <Stack sx={{ gap: 2 }}>
          <TextField
            label={t("User Store Domain")}
            value={store}
            onChange={(e) => setStore(e.target.value)}
          />
          <TextField
            label={t("Role Name")}
            required
            value={role}
            onChange={(e) => setRole(e.target.value)}
            error={!!role && (role.length < 3 || /[@/\s]/.test(role))}
          />
          <TextField
            label={t("User List")}
            value={users}
            disabled={!can("um:users:search")}
            onChange={(e) => setUsers(e.target.value)}
          />
          {!!error && <Failure error={error} />}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button disabled={busy} onClick={close}>
          {t("Cancel")}
        </Button>
        <Button
          disabled={busy || role.length < 3 || /[@/\s]/.test(role)}
          onClick={() => {
            setBusy(true);
            const name = store + "/" + role;
            void api
              .send("POST", dm + "/roles", {
                roleName: name,
                users: users
                  .split(",")
                  .map((v) => v.trim())
                  .filter(Boolean),
              })
              .then(() => {
                reload();
                setCreated(name);
              })
              .catch(setError)
              .finally(() => setBusy(false));
          }}
        >
          {t("Add")}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
export function PermissionDialog({
  role,
  newlyCreated = false,
  store = "PRIMARY",
  close,
  reload,
}: {
  role: string;
  newlyCreated?: boolean;
  store?: string;
  close: () => void;
  reload: () => void;
}) {
  const { api, can } = useSession();
  const { t } = useTranslation();
  const resource = useResource(
    (signal) =>
      api.get(
        dm + "/roles/" + encodeURIComponent(role) + "/permissions",
        { "user-store": store },
        signal,
      ),
    [role, store],
  );
  const [selected, setSelected] = useState<string[] | undefined>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>();
  const nodes = list(record(resource.data).nodeList);
  const paths = (nodes: RecordData[]): string[] =>
    nodes.flatMap((node) => [
      text(node.resourcePath),
      ...paths(list(node.nodeList)),
    ]);
  const current = selected ?? [];
  const render = (nodes: RecordData[], depth = 0): React.ReactNode =>
    nodes.map((node) => {
      const path = text(node.resourcePath);
      const descendants = paths([node]);
      const checked = descendants.every((path) => current.includes(path));
      return (
        <Stack key={path} sx={{ pl: depth ? 2 : 0 }}>
          <FormControlLabel
            label={text(node.displayName)}
            control={
              <Checkbox
                checked={checked}
                indeterminate={
                  !checked && descendants.some((path) => current.includes(path))
                }
                onChange={(_, checked) =>
                  setSelected(
                    checked
                      ? [...new Set([...current, ...descendants])]
                      : current.filter((path) => !descendants.includes(path)),
                  )
                }
              />
            }
          />
          {render(list(node.nodeList), depth + 1)}
        </Stack>
      );
    });
  return (
    <Dialog open onClose={busy ? undefined : close} fullWidth maxWidth="md">
      <DialogTitle>{t("Assign Permissions")}</DialogTitle>
      <DialogContent>
        {resource.loading ? (
          <Loading />
        ) : resource.error ? (
          <Failure error={resource.error} />
        ) : (
          <>
            <Typography>{role}</Typography>
            {render(nodes)}
          </>
        )}
        {!!error && <Failure error={error} />}
      </DialogContent>
      <DialogActions>
        <Button disabled={busy} onClick={close}>
          {t("Cancel")}
        </Button>
        <Button
          disabled={
            busy ||
            !newlyCreated ||
            resource.loading ||
            !!resource.error ||
            !can("rm:roles:update")
          }
          onClick={() => {
            setBusy(true);
            void api
              .send(
                "PUT",
                dm + "/roles/" + encodeURIComponent(role),
                {
                  roleName: role,
                  permissions: current,
                  removedPermissions: [],
                },
                { "user-store": store },
              )
              .then(() => {
                reload();
                close();
              })
              .catch(setError)
              .finally(() => setBusy(false));
          }}
        >
          {t("Assign")}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
