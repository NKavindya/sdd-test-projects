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
  Box,
  Button,
  Card,
  CardActions,
  CardContent,
  IconButton,
  Link,
  Stack,
  Step,
  StepLabel,
  Stepper,
  TextField,
  Typography,
} from "@mui/material";
import { Add, Delete, Edit, Group, Share } from "@mui/icons-material";
import { useNavigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useSession } from "../contexts/Session";
import { dm } from "../services/api";
import { items, list, record, text, type RecordData } from "../services/model";
import { useResource } from "../hooks/useResource";
import {
  Confirm,
  Failure,
  Loading,
  Permission,
  useNotice,
} from "../components/Feedback";
import { DataTable, Page } from "../components/Page";
import { FormDialog } from "../components/FormDialog";
export default function Groups() {
  const { api, can } = useSession();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { groupId } = useParams();
  const [filter, setFilter] = useState("");
  const [edit, setEdit] = useState<RecordData>();
  const [remove, setRemove] = useState<RecordData>();
  const [share, setShare] = useState<RecordData>();
  const [tree, setTree] = useState(false);
  const resource = useResource(
    (signal) =>
      can(["gm:groups:view", "gm:admin:groups:view"])
        ? api.get(
            dm +
              (groupId
                ? "/groups/id/" + encodeURIComponent(groupId)
                : can("gm:admin:groups:view")
                  ? "/admin/groups/hierarchy"
                  : "/groups/hierarchy"),
            groupId
              ? undefined
              : { offset: 0, limit: 100, depth: 99, includeDeviceCount: true },
            signal,
          )
        : Promise.resolve([]),
    [groupId, can],
  );
  const flatten = (rows: RecordData[]): RecordData[] =>
    rows.flatMap((row) => [
      row,
      ...flatten(list(row.childrenGroups ?? row.children)),
    ]);
  const data = groupId ? record(resource.data) : undefined;
  const rows = (
    groupId ? list(data?.childrenGroups) : items(resource.data)
  ).filter((row) =>
    text(row.name).toLowerCase().includes(filter.toLowerCase()),
  );
  const notice = useNotice();
  if (!can(["gm:groups:view", "gm:admin:groups:view"])) return <Permission />;
  return (
    <Page
      title={groupId ? text(data?.name, "Groups") : "Groups"}
      actions={
        can(["gm:groups:add", "gm:admin:groups:add"]) ? (
          <Button
            startIcon={<Add />}
            onClick={() => navigate("/groups/add-group")}
          >
            {t("Add Group")}
          </Button>
        ) : undefined
      }
    >
      <Stack direction="row" sx={[{ mb: 3 }, { gap: 2 }]}>
        <TextField
          size="small"
          label={t("Name")}
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        />
        <Button onClick={() => setTree(!tree)}>
          {t(tree ? "Groups" : "Hierarchical View")}
        </Button>
      </Stack>
      {resource.loading ? (
        <Loading />
      ) : resource.error ? (
        <Failure error={resource.error} retry={resource.reload} />
      ) : (
        <>
          {groupId && (
            <Card variant="outlined" sx={{ mb: 3 }}>
              <CardContent>
                <Typography>{text(data?.description)}</Typography>
                <Typography>
                  {t("Owner")}: {text(data?.owner)}
                </Typography>
              </CardContent>
              <CardActions>
                <Button onClick={() => navigate("/geo/history/" + groupId)}>
                  {t("Devices History")}
                </Button>
              </CardActions>
            </Card>
          )}
          {tree ? (
            <DataTable
              rows={flatten(rows)}
              columns={[
                {
                  key: "name",
                  label: "Groups",
                  render: (row) => (
                    <Link
                      component="button"
                      onClick={() => navigate("/groups/" + row.id)}
                    >
                      {text(row.name)}
                    </Link>
                  ),
                },
                { key: "owner", label: "Owner" },
              ]}
            />
          ) : (
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill,minmax(250px,1fr))",
                gap: 2,
              }}
            >
              {rows.map((row) => (
                <Card variant="outlined" key={text(row.id)}>
                  <CardContent
                    onClick={() => navigate("/groups/" + row.id)}
                    sx={{ cursor: "pointer" }}
                  >
                    <Group color="primary" />
                    <Typography variant="h6">{text(row.name)}</Typography>
                    <Typography color="text.secondary">
                      {text(row.description)}
                    </Typography>
                    <Typography sx={{ fontSize: 13 }}>
                      {t("Owner")}: {text(row.owner)}
                    </Typography>
                  </CardContent>
                  {!["BYOD", "COPE"].includes(text(row.name)) && (
                    <CardActions>
                      {can("gm:roles:share") && (
                        <IconButton
                          aria-label={t("Share")}
                          onClick={() => setShare(row)}
                        >
                          <Share />
                        </IconButton>
                      )}
                      {can("gm:groups:update") && (
                        <IconButton
                          aria-label={t("Edit")}
                          onClick={() => setEdit(row)}
                        >
                          <Edit />
                        </IconButton>
                      )}
                      {can("gm:groups:remove") && (
                        <IconButton
                          aria-label={t("Delete")}
                          onClick={() => setRemove(row)}
                        >
                          <Delete />
                        </IconButton>
                      )}
                      <Button
                        onClick={() => navigate("/geo/history/" + row.id)}
                      >
                        {t("Devices History")}
                      </Button>
                    </CardActions>
                  )}
                </Card>
              ))}
            </Box>
          )}
        </>
      )}
      {edit && (
        <FormDialog
          title="Update Group"
          fields={[
            { key: "name", label: "Name", required: true },
            {
              key: "description",
              label: "Description",
              required: true,
              multiline: true,
            },
          ]}
          initial={{
            name: text(edit.name),
            description: text(edit.description),
          }}
          close={() => setEdit(undefined)}
          save={async (values) => {
            await api.send("PUT", dm + "/groups/id/" + edit.id, {
              ...edit,
              ...values,
            });
            resource.reload();
          }}
        />
      )}
      {share && (
        <FormDialog
          title="Share Group"
          fields={[{ key: "roles", label: "Roles", required: true }]}
          close={() => setShare(undefined)}
          save={async (values) => {
            await api.send(
              "POST",
              dm + "/groups/id/" + share.id + "/share",
              values.roles.split(",").map((v) => v.trim()),
            );
            resource.reload();
          }}
        />
      )}
      {remove && (
        <Confirm
          title="Delete"
          body="Are you sure?"
          onClose={() => setRemove(undefined)}
          onConfirm={async () => {
            await api.send("DELETE", dm + "/groups/id/" + remove.id);
            resource.reload();
            notice(t("Success"));
          }}
        />
      )}
    </Page>
  );
}
export function AddGroup() {
  const { t } = useTranslation();
  const { api, can, username } = useSession();
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [parent, setParent] = useState("");
  const [roles, setRoles] = useState("");
  const [error, setError] = useState<unknown>();
  const [busy, setBusy] = useState(false);
  if (!can(["gm:groups:add", "gm:admin:groups:add"])) return <Permission />;
  return (
    <Page title="Add Group">
      <Stepper activeStep={step} sx={{ mb: 4 }}>
        {["Type", "Details", "Sharing", "Finish"].map((label) => (
          <Step key={label}>
            <StepLabel>{t(label)}</StepLabel>
          </Step>
        ))}
      </Stepper>
      <Stack spacing={3}>
        {step === 0 && (
          <TextField
            label={t("Parent Group")}
            value={parent}
            onChange={(e) => setParent(e.target.value)}
            type="number"
          />
        )}
        {step === 1 && (
          <>
            <TextField label={t("Owner")} value={username} disabled />
            <TextField
              label={t("Name")}
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
            <TextField
              label={t("Description")}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
              multiline
            />
          </>
        )}
        {step === 2 && (
          <TextField
            label={t("Roles")}
            value={roles}
            onChange={(e) => setRoles(e.target.value)}
          />
        )}{" "}
        {step === 3 &&
          (error ? (
            <Failure error={error} />
          ) : busy ? (
            <Loading />
          ) : (
            <Typography>{t("Success")}</Typography>
          ))}
        <Stack direction="row" sx={{ justifyContent: "flex-end", gap: 2 }}>
          <Button
            disabled={step === 0 || busy}
            onClick={() => setStep(step - 1)}
          >
            {t("Back")}
          </Button>
          <Button
            variant="contained"
            disabled={
              busy || (step === 1 && (!name.trim() || !description.trim()))
            }
            onClick={() => {
              if (step === 3) {
                navigate("/groups");
                return;
              }
              if (step === 2) {
                setBusy(true);
                setError(undefined);
                void api
                  .send("POST", dm + "/groups/roles/share", {
                    group: {
                      name: name.trim(),
                      description,
                      owner: username,
                      parentGroupId: Number(parent || 0),
                    },
                    roles: roles
                      .split(",")
                      .map((s) => s.trim())
                      .filter(Boolean),
                  })
                  .catch(setError)
                  .finally(() => setBusy(false));
              }
              setStep(step + 1);
            }}
          >
            {t(step === 3 ? "Done" : "Continue")}
          </Button>
        </Stack>
      </Stack>
    </Page>
  );
}
