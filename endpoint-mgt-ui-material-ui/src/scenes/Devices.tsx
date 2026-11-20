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
  Checkbox,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Drawer,
  IconButton,
  Link,
  Stack,
  Tab,
  Tabs,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import {
  Android,
  Apple,
  Window,
  DevicesOther,
  WidgetsOutlined,
  Delete,
  Logout,
  AccountTree,
  Settings,
  Person,
  Tag,
  Edit,
  LocationOn,
  Close,
} from "@mui/icons-material";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";
import { useSession } from "../contexts/Session";
import { dm } from "../services/api";
import {
  count,
  defaultStatuses,
  deviceView,
  items,
  paginationTarget,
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
import { DataTable, Empty, Page } from "../components/Page";
import { SearchFilter } from "../components/SearchFilter";
dayjs.extend(relativeTime);
export default function Devices() {
  const { t } = useTranslation();
  const { api, can, username } = useSession();
  const navigate = useNavigate();
  const notice = useNotice();
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);
  const [selected, setSelected] = useState<string[]>([]);
  const [action, setAction] = useState("");
  const [all, setAll] = useState(false);
  const [selectionOpen, setSelectionOpen] = useState(false);
  const [mode, setMode] = useState("All");
  const [include, setInclude] = useState("");
  const [exclude, setExclude] = useState("");
  const [value, setValue] = useState("");
  const [advanced, setAdvanced] = useState(false);
  const [queryOpen, setQueryOpen] = useState(false);
  const [conditions, setConditions] = useState<RecordData[]>([]);
  const [draft, setDraft] = useState<RecordData[]>([]);
  const [parameters, setParameters] = useState<RecordData[]>([]);
  const [location, setLocation] = useState("");
  const resource = useResource(
    (signal) =>
      can("dm:devices:view")
        ? conditions.length
          ? api.send("POST", dm + "/devices/search-devices", { conditions })
          : api.get(
              dm + "/devices",
              {
                ...filters,
                status: filters.status
                  ? filters.status.split(",")
                  : defaultStatuses,
                offset: page * size,
                limit: size,
              },
              signal,
            )
        : Promise.resolve(undefined),
    [JSON.stringify(filters), page, size, JSON.stringify(conditions), can],
  );
  const rows = items(resource.data).map((row) => ({
    ...row,
    ...deviceView(row),
  }));
  const total = count(resource.data);
  const chosen = rows.filter((row) => selected.includes(row.id));
  const sameType = new Set(chosen.map((row) => row.type)).size <= 1;
  const search = (values: Record<string, string>) => {
    setFilters(values);
    setPage(0);
    setSelected([]);
    setAll(false);
  };
  const changePage = (value: number) => {
    setPage(value);
    setSelected([]);
  };
  const submit = async () => {
    if (action === "rename") {
      await api.send(
        "POST",
        dm +
          `/devices/type/${chosen[0].type}/id/${encodeURIComponent(chosen[0].id)}/rename`,
        { name: value },
      );
    }
    if (action === "disenroll") {
      const deviceTypeWithDeviceIds: Record<string, string[]> = {};
      chosen.forEach((row) =>
        (deviceTypeWithDeviceIds[row.type] ??= []).push(row.id),
      );
      await api.send("PUT", dm + "/devices/disenroll", {
        deviceTypeWithDeviceIds,
      });
    }

    if (action === "groups")
      for (const device of chosen)
        await api.send("POST", dm + "/groups/device/assign", {
          device: { type: device.type, id: device.id },
          groups: value.split(",").map(Number),
        });
    if (action === "tags" || action === "untags")
      await api.send(
        action === "tags" ? "POST" : "DELETE",
        dm + "/tags/mapping",
        {
          deviceType: chosen[0].type,
          deviceIdentifiers: selected,
          tags: value
            .split(",")
            .map((v) => v.trim())
            .filter(Boolean),
        },
      );
    notice(t("Success"));
    setSelected([]);
    resource.reload();
  };
  if (!can("dm:devices:view")) return <Permission />;
  return (
    <Page
      title="Devices"
      icon={<WidgetsOutlined sx={{ fontSize: 40, color: "#606060" }} />}
      description="Your enrolled devices are displayed here. Advanced search options are available by setting parameters for customized search criteria. The device's Location History can be viewed by setting a date range, the period for which the history log will be displayed. You can view more information about a specific device such as its Status & Information, Operations Log and Policy Compliance by clicking on it. You can also connect to another device here via Remote Session and install apps by clicking Apps."
      actions={
        <Button onClick={() => setAdvanced(!advanced)}>{t("Advanced")}</Button>
      }
    >
      {!advanced ? (
        <SearchFilter
          criteria={[
            { key: "name", label: "Name" },
            { key: "user", label: "Owner" },
            { key: "serialNumber", label: "Serial Number" },
            {
              key: "status",
              label: "Status",
              options: [
                "ALL",
                ...defaultStatuses,
                "REMOVED",
                "DISENROLLMENT_REQUESTED",
                "BLOCKED",
                "SUSPENDED",
              ].map((value) => ({ value, label: value })),
            },
            {
              key: "type",
              label: "Type",
              options: ["ALL", "android", "ios", "windows"].map((value) => ({
                value,
                label: value,
              })),
            },
            {
              key: "ownership",
              label: "Ownership",
              options: ["ALL", "COPE", "BYOD"].map((value) => ({
                value,
                label: value,
              })),
            },
          ]}
          onSearch={search}
        />
      ) : (
        <Stack direction="row" sx={[{ mb: 2 }, { gap: 2 }]}>
          <TextField
            size="small"
            label={t("Location")}
            value={location}
            onChange={(e) => setLocation(e.target.value)}
          />
          <Button
            onClick={() => {
              setDraft(structuredClone(parameters));
              setQueryOpen(true);
            }}
          >
            {t("Set Parameters")}
          </Button>
          <Button
            disabled={!!location}
            onClick={() => {
              setConditions(structuredClone(parameters));
              setPage(0);
            }}
          >
            {t("Search")}
          </Button>
          <Button
            disabled={!!location}
            onClick={() => {
              setConditions([]);
              setParameters([]);
              setDraft([]);
              setLocation("");
              search({});
            }}
          >
            {t("Clear")}
          </Button>
        </Stack>
      )}
      <Stack
        direction="row"
        sx={[
          { mb: 2, flexWrap: "wrap" },
          { alignItems: "center", gap: 1 },
        ]}
      >
        <Checkbox
          slotProps={{ input: { "aria-label": t("Device Selection Options") } }}
          checked={all}
          onChange={(_, checked) => {
            if (checked) setSelectionOpen(true);
            else setAll(false);
          }}
        />
        {[
          [
            "delete",
            "Permanent delete",
            <Delete />,
            can("dm:admin:devices:permanent-delete"),
          ],
          ["disenroll", "Disenroll the device", <Logout />, true],
          ["groups", "Assign to groups", <AccountTree />, true],
          ["operations", "Operations", <Settings />, true],
          ["owner", "Update Enrollment", <Person />, true],
          ["tags", "Assign Tags", <Tag />, true],
        ].map(
          ([id, label, icon, show]) =>
            show && (
              <Tooltip key={String(id)} title={t(String(label))}>
                <span>
                  <IconButton
                    color="primary"
                    aria-label={t(String(label))}
                    disabled={
                      ["owner", "delete"].includes(String(id)) ||
                      (!selected.length && !all) ||
                      (all && id !== "operations") ||
                      (id === "delete" &&
                        chosen.some(
                          (row) =>
                            !["REMOVED", "DISENROLLMENT_REQUESTED"].includes(
                              row.status,
                            ),
                        ))
                    }
                    onClick={() => {
                      if ((id === "operations" || id === "tags") && !sameType) {
                        notice(t("Error"), "error");
                        return;
                      }
                      setValue("");
                      setAction(String(id));
                    }}
                  >
                    {icon}
                  </IconButton>
                </span>
              </Tooltip>
            ),
        )}
      </Stack>
      {resource.loading ? (
        <Loading />
      ) : resource.error ? (
        <Failure error={resource.error} retry={resource.reload} />
      ) : !rows.length && !Object.keys(filters).length ? (
        <Empty
          title="There are no devices to show"
          subtitle="You can enroll a new device"
          action="Enroll New Device"
          onClick={() => navigate("/devices/enroll")}
        />
      ) : (
        <DataTable
          rows={rows}
          id="id"
          selected={all ? rows.map((row) => row.id) : selected}
          onSelect={all ? undefined : setSelected}
          page={page}
          size={size}
          total={total}
          onPage={changePage}
          onSize={(value) => {
            setSize(value);
            setPage(0);
            setSelected([]);
          }}
          columns={[
            {
              key: "name",
              label: "Device",
              render: (row) => (
                <Link
                  href={`/endpoint-mgt/devices/${row.type}/${encodeURIComponent(text(row.id))}/info`}
                  target="_blank"
                  rel="noopener"
                >
                  {text(row.name)}
                </Link>
              ),
            },
            {
              key: "type",
              label: "Type",
              render: (row) =>
                row.type === "android" ? (
                  <Android titleAccess="Android" sx={{ color: "#7db343" }} />
                ) : row.type === "ios" ? (
                  <Apple titleAccess="iOS" sx={{ color: "#535c68" }} />
                ) : row.type === "windows" ? (
                  <Window titleAccess="Windows" sx={{ color: "#008cc4" }} />
                ) : (
                  <DevicesOther
                    titleAccess={text(row.type)}
                    sx={{ color: "#535c68" }}
                  />
                ),
            },
            { key: "owner", label: "Owner" },
            { key: "serial", label: "Serial Number" },
            {
              key: "ownership",
              label: "Ownership",
              render: (row) =>
                t(
                  row.ownership === "COPE"
                    ? "CORPORATE (COPE)"
                    : "PERSONAL (BYOD)",
                ),
            },
            {
              key: "status",
              label: "Status",
              render: (row) => (
                <Chip
                  size="small"
                  label={t(text(row.status))}
                  sx={{
                    bgcolor:
                      row.status === "ACTIVE"
                        ? "#c4e0c6"
                        : row.status === "INACTIVE"
                          ? "#f9dd9e"
                          : row.status === "REMOVED"
                            ? "#ff9999"
                            : "#ddd",
                    borderRadius: 1,
                  }}
                />
              ),
            },
            {
              key: "updated",
              label: "Last Updated",
              render: (row) =>
                Number(row.updated)
                  ? dayjs(Number(row.updated)).locale(t("locale")).fromNow()
                  : "-",
            },
            {
              key: "actions",
              label: "Actions",
              render: (row) => (
                <Stack direction="row">
                  <IconButton
                    aria-label={t("Location History")}
                    onClick={() =>
                      navigate(
                        `/geo/history/${row.type}/${encodeURIComponent(text(row.id))}`,
                      )
                    }
                  >
                    <LocationOn sx={{ fontSize: "small" }} />
                  </IconButton>
                  <IconButton
                    aria-label={t("Edit Device")}
                    onClick={() => {
                      setSelected([text(row.id)]);
                      setValue(text(row.name));
                      setAction("rename");
                    }}
                  >
                    <Edit sx={{ fontSize: "small" }} />
                  </IconButton>
                </Stack>
              ),
            },
          ]}
        />
      )}
      <Dialog open={selectionOpen} onClose={() => setSelectionOpen(false)}>
        <DialogTitle>{t("Device Selection Options")}</DialogTitle>
        <DialogContent>
          <Typography>
            {t(
              "All = every device matching the current search filters. Custom = that set, plus optional include/exclude identifiers.",
            )}
          </Typography>
          <Tabs value={mode} onChange={(_, value) => setMode(value)}>
            <Tab label={t("All")} value="All" />
            <Tab label={t("Custom")} value="Custom" />
          </Tabs>
          {mode === "Custom" && (
            <Stack sx={[{ mt: 2 }, { gap: 2 }]}>
              <TextField
                multiline
                label={t(
                  "Extra devices for inclusion (added to the operation target):",
                )}
                value={include}
                onChange={(e) => setInclude(e.target.value)}
              />
              <TextField
                multiline
                label={t(
                  "Devices for excluding (removed from the operation target):",
                )}
                value={exclude}
                onChange={(e) => setExclude(e.target.value)}
              />
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setSelectionOpen(false)}>{t("Cancel")}</Button>
          <Button
            onClick={() => {
              setAll(true);
              setSelectionOpen(false);
            }}
          >
            {t("OK")}
          </Button>
        </DialogActions>
      </Dialog>
      {["disenroll", "delete"].includes(action) && (
        <Confirm
          title={
            action === "delete" ? "Permanent delete" : "Disenroll the device"
          }
          body="This operation CANNOT be undone. This operation will close all connections with MDM, and all MDM functions will be disabled."
          phrase={username}
          onClose={() => setAction("")}
          onConfirm={submit}
        />
      )}
      {["rename", "owner", "groups", "tags", "untags"].includes(action) && (
        <MutationDialog
          title={
            action === "rename"
              ? "Edit Device"
              : action === "owner"
                ? "Update Enrollment"
                : action === "groups"
                  ? "Grouping Devices"
                  : "Assign Tags"
          }
          value={value}
          setValue={setValue}
          close={() => setAction("")}
          submit={submit}
          field={
            action === "rename"
              ? "Name"
              : action === "owner"
                ? "Username"
                : action === "groups"
                  ? "Groups"
                  : "Tags"
          }
        />
      )}
      <Drawer
        anchor="right"
        open={action === "operations"}
        onClose={() => setAction("")}
      >
        <Box sx={{ width: 360, p: 2 }}>
          <Stack direction="row" sx={{ justifyContent: "space-between" }}>
            <Typography variant="h6">{t("Operations")}</Typography>
            <IconButton onClick={() => setAction("")} aria-label={t("Close")}>
              <Close />
            </IconButton>
          </Stack>
          <Operations
            type={all ? "android" : (chosen[0]?.type ?? "")}
            ids={selected}
            target={
              all
                ? paginationTarget(
                    filters,
                    total,
                    mode === "Custom" ? include : "",
                    mode === "Custom" ? exclude : "",
                  )
                : undefined
            }
          />
        </Box>
      </Drawer>
      <Dialog
        open={queryOpen}
        fullWidth
        maxWidth="md"
        onClose={() => setQueryOpen(false)}
      >
        <DialogTitle>{t("Set Search Queries")}</DialogTitle>
        <DialogContent>
          <Button
            onClick={() =>
              setDraft([
                ...draft,
                { state: "AND", key: "DEVICE_MODEL", operator: "=", value: "" },
              ])
            }
          >
            {t("Add a custom search parameter")}
          </Button>
          <Button onClick={() => setDraft([])}>{t("Clear Parameters")}</Button>
          {draft.map((row, index) => (
            <Stack key={index} direction="row" sx={[{ mt: 2 }, { gap: 1 }]}>
              {["state", "key", "operator", "value"].map((key) => (
                <TextField
                  key={key}
                  label={t(
                    key === "state"
                      ? "State"
                      : key === "key"
                        ? "Key"
                        : key === "operator"
                          ? "Operator"
                          : "Value",
                  )}
                  size="small"
                  value={text(row[key])}
                  onChange={(e) =>
                    setDraft(
                      draft.map((v, i) =>
                        i === index ? { ...v, [key]: e.target.value } : v,
                      ),
                    )
                  }
                />
              ))}
              <IconButton
                aria-label={t("Delete")}
                onClick={() => setDraft(draft.filter((_, i) => i !== index))}
              >
                <Delete />
              </IconButton>
            </Stack>
          ))}
        </DialogContent>
        <DialogActions>
          <Button
            onClick={() => {
              setDraft(structuredClone(parameters));
              setQueryOpen(false);
            }}
          >
            {t("Cancel")}
          </Button>
          <Button
            onClick={() => {
              setParameters(structuredClone(draft));
              setQueryOpen(false);
            }}
          >
            {t("OK")}
          </Button>
        </DialogActions>
      </Dialog>
    </Page>
  );
}
export function MutationDialog({
  title,
  field,
  value,
  setValue,
  close,
  submit,
}: {
  title: string;
  field: string;
  value: string;
  setValue: (value: string) => void;
  close: () => void;
  submit: () => Promise<void>;
}) {
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>();
  return (
    <Dialog open onClose={busy ? undefined : close} fullWidth maxWidth="sm">
      <DialogTitle>{t(title)}</DialogTitle>
      <DialogContent>
        <TextField
          fullWidth
          autoFocus
          sx={{ mt: 1 }}
          label={t(field)}
          value={value}
          onChange={(e) => setValue(e.target.value)}
        />
        {!!error && <Failure error={error} />}
      </DialogContent>
      <DialogActions>
        <Button onClick={close} disabled={busy}>
          {t("Cancel")}
        </Button>
        <Button
          disabled={busy || !value.trim()}
          onClick={() => {
            setBusy(true);
            void submit()
              .then(close)
              .catch(setError)
              .finally(() => setBusy(false));
          }}
        >
          {t("Save")}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
export function Operations({
  type,
  ids: _ids,
  target,
}: {
  type: string;
  ids: string[];
  target?: RecordData;
}) {
  const { api, can } = useSession();
  const { t } = useTranslation();
  const [platform, setPlatform] = useState(type);
  const resource = useResource(
    (signal) =>
      can("dm:devices:features:view")
        ? api.get(
            dm + "/device-operations",
            { deviceType: platform, featureType: "operation" },
            signal,
          )
        : Promise.resolve([]),
    [platform],
  );
  const features = items(resource.data, ["features", "list"]);
  return (
    <>
      {target && (
        <Tabs value={platform} onChange={(_, v) => setPlatform(v)}>
          {["android", "ios", "windows"].map((p) => (
            <Tab key={p} value={p} label={t(p)} />
          ))}
        </Tabs>
      )}
      {resource.loading ? (
        <Loading />
      ) : resource.error ? (
        <Failure error={resource.error} />
      ) : (
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: "repeat(3,1fr)",
            gap: 1,
            mt: 2,
          }}
        >
          {features.map((feature, index) => {
            const code = text(feature.code);
            return (
              <Button
                key={code || index}
                disabled
                sx={{
                  minHeight: 90,
                  display: "flex",
                  flexDirection: "column",
                  fontSize: 12,
                }}
              >
                <Settings
                  sx={{
                    bgcolor: "primary.main",
                    color: "white",
                    borderRadius: "50%",
                    p: 1,
                    width: 45,
                    height: 45,
                    mb: 1,
                  }}
                />
                {text(feature.name, code)}
              </Button>
            );
          })}
        </Box>
      )}
      {!resource.loading && !features.length && (
        <Typography sx={{ mt: 3 }}>{t("No operations available")}</Typography>
      )}
    </>
  );
}
