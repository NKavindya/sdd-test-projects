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
import { parseEnrollmentFile } from "../services/enrollment";
import { useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  FormControlLabel,
  List,
  ListItemButton,
  ListItemText,
  MenuItem,
  Stack,
  Switch,
  Tab,
  Tabs,
  TextField,
  Typography,
} from "@mui/material";
import { useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useSession } from "../contexts/Session";
import { dm, ApiError } from "../services/api";
import { items, list, record, text } from "../services/model";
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
const groups = [
  {
    name: "General Configurations",
    path: "general-config",
    scope: "dm:conf:view",
    pages: [
      ["general", "General"],
      ["device-statuses", "Device Statuses"],
      ["theme", "Theme"],
      ["enrollment", "Enrollment"],
      ["device-tasks", "Device Tasks"],
      ["add-server", "FTP Server"],
      ["location-update", "Location Update"],
      ["view-roles", "View Roles"],
      ["device-table-info", "Device List"],
      ["delete-certificates", "Certificates"],
      ["service-providers", "Service Providers"],
      ["conditional-access", "Conditional Access"],
      ["notifications-config", "Notification Config"],
      ["billing", "Billing"],
      ["evaluate", "Evaluate"],
      ["task-manager", "Task Manager"],
    ],
  },
  {
    name: "Android Configurations",
    path: "android",
    scope: "and:conf:view",
    pages: [
      ["android-general-configurations", "General"],
      ["policy-config", "Policy"],
      ["kiosk-provisioning", "COPE / Kiosk"],
      ["android-for-work", "Android For Work"],
      ["zero-touch", "Zero Touch"],
    ],
  },
  {
    name: "iOS Configurations",
    path: "ios",
    scope: "ios:conf:view",
    pages: [
      ["mdm-profile", "MDM Profile"],
      ["ios-eula", "EULA"],
      ["apns", "APNS"],
      ["dep", "Apple Business Manager"],
    ],
  },
  {
    name: "Windows Configurations",
    path: "windows",
    scope: "win:conf:view",
    pages: [
      ["general-config", "General"],
      ["agent-config", "Agent"],
      ["azure-enrollment-config", "Azure AD Enrollment"],
      ["admx-ingestion-config", "ADMX Ingestion"],
      ["wns-config", "WNS"],
      ["device-lock-configuration", "Device Lock"],
    ],
  },
  {
    name: "Firmware Configurations",
    path: "firmware",
    scope: "dm:metadata:view",
    pages: [
      ["config", "Config"],
      ["model", "Model"],
    ],
  },
  {
    name: "Alerting Configurations",
    path: "alerting-config",
    scope: "dm:conf:view",
    pages: [["geo", "Geo"]],
  },
  {
    name: "Reporting",
    path: "reporting-config",
    scope: "admin:tenant:view",
    pages: [
      ["mail-alerts", "Mail Alerts"],
      ["report-templates", "Report Templates"],
      ["report-category", "Report Category"],
      ["report-permission", "Report Permission"],
    ],
  },
  {
    name: "Advanced",
    path: "advanced-config",
    scope: "admin:tenant:view",
    pages: [["manage-tenants", "Manage Tenants"]],
  },
];
export default function Platform() {
  const { can, domain } = useSession();
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const pieces = location.pathname.split("/");
  const area = pieces.at(-2) ?? "general-config";
  const page = pieces.at(-1) ?? "general";
  if (!can(["dm:conf:view", "and:conf:view", "ios:conf:view", "win:conf:view"]))
    return <Permission />;
  const selectedGroup = groups.find((group) => group.path === area);
  const restricted =
    ["billing", "evaluate", "task-manager"].includes(page) ||
    ["reporting-config", "advanced-config"].includes(area);
  return (
    <Page title="Platform Configuration">
      <Box sx={{ display: "flex", gap: 3, alignItems: "flex-start" }}>
        <Box
          component="nav"
          sx={{
            width: 250,
            flexShrink: 0,
            display: { xs: "none", md: "block" },
          }}
        >
          {groups
            .filter(
              (group) =>
                can(group.scope) &&
                (domain === "carbon.super" ||
                  !["reporting-config", "advanced-config"].includes(
                    group.path,
                  )),
            )
            .map((group) => (
              <Box key={group.path}>
                <Typography sx={{ p: 1, fontWeight: 500 }}>
                  {t(group.name)}
                </Typography>
                <List dense>
                  {group.pages
                    .filter(
                      ([id]) =>
                        domain === "carbon.super" ||
                        !["billing", "evaluate", "task-manager"].includes(id),
                    )
                    .map(([id, label]) => (
                      <ListItemButton
                        key={id}
                        selected={area === group.path && page === id}
                        onClick={() =>
                          navigate(
                            "/configurations/platform-configuration/" +
                              group.path +
                              "/" +
                              id,
                          )
                        }
                      >
                        <ListItemText primary={t(label)} />
                      </ListItemButton>
                    ))}
                </List>
              </Box>
            ))}
        </Box>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          {!selectedGroup ||
          !can(selectedGroup.scope) ||
          (restricted && domain !== "carbon.super") ? (
            <Permission />
          ) : page === "android-for-work" ? (
            <AndroidEnterprise />
          ) : page === "enrollment" ? (
            <EnrollmentConfiguration />
          ) : page === "delete-certificates" ? (
            <MetadataSwitch
              metaKey="CERTIFICATE_DELETE"
              field="isCertificateDelete"
              label="Is user able to view certificates delete option ?"
            />
          ) : page === "view-roles" ? (
            <MetadataSwitch
              metaKey="SHOW_ALL_ROLES"
              field="isUserAbleToViewAllRoles"
              label="Is publisher able to view all roles? "
            />
          ) : page === "notifications-config" ? (
            <NotificationConfigurations />
          ) : page === "conditional-access" ? (
            <ConditionalAccess />
          ) : page === "task-manager" ? (
            <TaskManager />
          ) : page === "manage-tenants" ? (
            <Tenants />
          ) : page === "theme" ? (
            <ThemeConfiguration />
          ) : (
            <ConfigurationForm
              area={area}
              title={
                selectedGroup.pages.find(([id]) => id === page)?.[1] ?? page
              }
            />
          )}
        </Box>
      </Box>
    </Page>
  );
}
function ConfigurationForm({ area, title }: { area: string; title: string }) {
  const { api, can } = useSession();
  const { t } = useTranslation();
  const notice = useNotice();
  const isPlugin = ["android", "ios", "windows"].includes(area);
  const endpoint = isPlugin
    ? `/device-mgt/${area}/v1.0/configuration`
    : dm + "/configuration";
  const resource = useResource(
    (signal) => api.get(endpoint, undefined, signal),
    [endpoint],
  );
  const [values, setValues] = useState<Record<string, string>>({});
  const entries = items(resource.data, ["configuration", "list"]);
  const scope =
    area === "android"
      ? "and:conf:manage"
      : area === "ios"
        ? "ios:conf:manage"
        : area === "windows"
          ? "win:conf:manage"
          : "dm:conf:manage";
  const [busy, setBusy] = useState(false);
  return (
    <Stack sx={{ gap: 3 }}>
      <Typography variant="h5">{t(title)}</Typography>
      {!can(scope) && (
        <Alert severity="warning">
          {t("General Platform manage permissions are not given")}
        </Alert>
      )}
      {resource.loading ? (
        <Loading />
      ) : resource.error ? (
        <Failure error={resource.error} />
      ) : (
        entries.map((entry, index) => (
          <TextField
            key={text(entry.name) || index}
            label={text(entry.name)}
            value={values[text(entry.name)] ?? text(entry.value)}
            disabled={!can(scope) || isPlugin}
            type={
              /password|secret|key/i.test(text(entry.name))
                ? "password"
                : "text"
            }
            onChange={(e) =>
              setValues({ ...values, [text(entry.name)]: e.target.value })
            }
          />
        ))
      )}
      <Button
        variant="contained"
        disabled={
          !can(scope) || busy || isPlugin || !Object.keys(values).length
        }
        onClick={() => {
          setBusy(true);
          void api
            .send("PUT", endpoint, {
              configuration: entries
                .map((entry) => ({
                  ...entry,
                  value: values[text(entry.name)] ?? entry.value,
                }))
                .filter((entry) => entry.value !== ""),
            })
            .then(() => {
              notice(
                t(
                  "Successfully updated configuration for General Platform Configurations.",
                ),
              );
              resource.reload();
              setValues({});
            })
            .catch(() => notice(t("Error"), "error"))
            .finally(() => setBusy(false));
        }}
      >
        {t("Save")}
      </Button>
    </Stack>
  );
}

function EnrollmentConfiguration() {
  const { api, can } = useSession();
  const { t } = useTranslation();
  const notice = useNotice();
  const [file, setFile] = useState<{ name: string; content: string }>();
  const resource = useResource(
    (signal) => api.get(dm + "/configuration", undefined, signal),
    [],
  );
  const entries = items(resource.data, ["configuration", "list"]);
  const saved = entries.find(
    (entry) => entry.name === "enrollmentConfigOriginalFile",
  );
  return (
    <Stack spacing={3}>
      <Typography variant="h5">{t("Enrollment Configurations")}</Typography>
      <Button
        component="label"
        variant="outlined"
        disabled={!can("dm:conf:manage")}
      >
        {t("Enrollment Config File")}
        <input
          hidden
          type="file"
          accept=".txt,.csv"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file)
              void file
                .text()
                .then((content) => setFile({ name: file.name, content }));
          }}
        />
      </Button>
      {file && <Typography>{file.name}</Typography>}
      {saved && (
        <Button
          onClick={() => {
            const url = URL.createObjectURL(
              new Blob([text(saved.value)], { type: "text/plain" }),
            );
            const a = document.createElement("a");
            a.href = url;
            a.download = text(
              entries.find((e) => e.name === "enrollmentConfigFileName")?.value,
              "enrollment.txt",
            );
            a.click();
            URL.revokeObjectURL(url);
          }}
        >
          {t("Download Enrollment Config File")}
        </Button>
      )}
      <Button
        disabled={!file || !can("dm:conf:manage")}
        onClick={() => {
          if (!file) return;
          const names = [
            "enrollmentConfiguration",
            "enrollmentConfigOriginalFile",
            "enrollmentConfigFileName",
          ];
          const configuration = [
            ...entries.filter((entry) => !names.includes(text(entry.name))),
            {
              name: names[0],
              value: JSON.stringify(parseEnrollmentFile(file.content)),
            },
            { name: names[1], value: file.content },
            { name: names[2], value: file.name },
          ];
          void api
            .send("PUT", dm + "/configuration", { configuration })
            .then(() => notice(t("Success")))
            .catch(() =>
              notice(
                t(
                  "Enrollment config file validation failed. Please re-check and upload the file",
                ),
                "error",
              ),
            );
        }}
      >
        {t("Save")}
      </Button>
    </Stack>
  );
}
function MetadataSwitch({
  metaKey,
  field,
  label,
}: {
  metaKey: string;
  field: string;
  label: string;
}) {
  const { api, can } = useSession();
  const { t } = useTranslation();
  const resource = useResource(
    (signal) =>
      api.get(dm + "/metadata/" + metaKey, undefined, signal).catch((error) => {
        if (error instanceof ApiError && error.status === 404) return undefined;
        throw error;
      }),
    [metaKey],
  );
  const [value, setValue] = useState<boolean>();
  let stored = false;
  try {
    stored =
      record(JSON.parse(text(record(resource.data).metaValue)))[field] === true;
  } catch {
    /* No existing metadata. */
  }
  return (
    <Stack sx={{ gap: 3 }}>
      {resource.loading ? (
        <Loading />
      ) : resource.error ? (
        <Failure error={resource.error} />
      ) : (
        <>
          <FormControlLabel
            label={t(label)}
            control={
              <Switch
                checked={value ?? stored}
                onChange={(_, value) => setValue(value)}
              />
            }
          />
          <Button
            disabled={
              !can(resource.data ? "dm:metadata:update" : "dm:metadata:create")
            }
            onClick={() => {
              void api
                .send(resource.data ? "PUT" : "POST", dm + "/metadata", {
                  metaKey,
                  metaValue: JSON.stringify({ [field]: value ?? stored }),
                })
                .then(resource.reload);
            }}
          >
            {t("Save")}
          </Button>
        </>
      )}
    </Stack>
  );
}
function AndroidEnterprise() {
  const { api, can, config } = useSession();
  const { t } = useTranslation();
  const notice = useNotice();
  const [account, setAccount] = useState("play");
  const [enterprise, setEnterprise] = useState("");
  const [email, setEmail] = useState("");
  const [domains, setDomains] = useState("");
  const [remove, setRemove] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>();
  const endpoint = "/device-mgt/android/v1.0/configuration";
  const resource = useResource(
    (signal) => api.get(endpoint, undefined, signal),
    [],
  );
  const entries = items(resource.data, ["configuration", "list"]);
  const existing = text(
    entries.find((entry) => entry.name === "enterpriseId")?.value,
  );
  const persist = async (id: string, esa: unknown) => {
    await api.send("PUT", endpoint, {
      configuration: [
        ...entries.filter(
          (entry) =>
            !["enterpriseId", "esa", "androidEnterpriseAccountType"].includes(
              text(entry.name),
            ),
        ),
        { name: "enterpriseId", value: id },
        { name: "esa", value: JSON.stringify(esa) },
        { name: "androidEnterpriseAccountType", value: account },
      ],
    });
    resource.reload();
  };
  useEffect(() => {
    const enterpriseToken = new URLSearchParams(location.search).get(
      "enterpriseToken",
    );
    const completionToken = sessionStorage.getItem("eem-afw-completion");
    if (!enterpriseToken || !completionToken) return;
    let active = true;
    setBusy(true);
    void api
      .send(
        "POST",
        "/android-for-work/v1.0/google/enterprise/complete-signup",
        { completionToken, enterpriseToken },
      )
      .then(async (value) => {
        const id = text(record(value).id);
        const esa = await api.send(
          "POST",
          "/android-for-work/v1.0/google/enterprise/create-esa",
          { enterpriseId: id, keyType: "googleCredentials" },
        );
        if (active) await persist(id, esa);
        sessionStorage.removeItem("eem-afw-completion");
        history.replaceState(null, "", location.pathname);
      })
      .catch(setError)
      .finally(() => {
        if (active) setBusy(false);
      });
    return () => {
      active = false;
    };
  }, [api]);
  return (
    <Stack spacing={3}>
      <Typography variant="h5">
        {t("Android for Work Configuration")}
      </Typography>
      {resource.loading ? (
        <Loading />
      ) : resource.error ? (
        <Failure error={resource.error} />
      ) : existing ? (
        <>
          <Alert severity="success">
            {t(
              "Your enterprise is successfully enrolled and configured. Android device enrollment is fully operational.",
            )}
          </Alert>
          <Typography>
            {t("Enterprise ID")}: {existing}
          </Typography>
          <Button
            color="error"
            disabled={!can("and:conf:manage")}
            onClick={() => setRemove(true)}
          >
            {t("Unenroll from EMM")}
          </Button>
        </>
      ) : (
        <>
          <TextField
            select
            label={t("Account Type")}
            value={account}
            onChange={(e) => setAccount(e.target.value)}
          >
            <MenuItem value="play">{t("Managed Google Play Account")}</MenuItem>
            <MenuItem value="work">{t("Managed Google Work Account")}</MenuItem>
          </TextField>
          <TextField
            label={t("Admin Email (Optional)")}
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <TextField
            label={t("Allowed Domains (Optional)")}
            value={domains}
            onChange={(e) => setDomains(e.target.value)}
          />
          <Button
            disabled={busy || !can("and:conf:manage")}
            onClick={() => {
              setBusy(true);
              void api
                .send(
                  "POST",
                  "/android-for-work/v1.0/google/enterprise/signup-url",
                  {
                    callbackURL:
                      location.origin +
                      "/" +
                      config.appName +
                      "/configurations/platform-configuration/android/android-for-work",
                    ...(account === "work"
                      ? { adminEmail: email, allowedDomains: domains }
                      : {}),
                  },
                )
                .then((value) => {
                  const data = record(value);
                  const url = new URL(text(data.signupURL));
                  if (url.protocol !== "https:") throw new Error("url");
                  sessionStorage.setItem(
                    "eem-afw-completion",
                    text(data.completionToken),
                  );
                  location.assign(url.toString());
                })
                .catch(setError)
                .finally(() => setBusy(false));
            }}
          >
            {t("Begin Configuration")}
          </Button>
          <TextField
            label={t("Enterprise ID")}
            value={enterprise}
            onChange={(e) => setEnterprise(e.target.value)}
            error={/\s/.test(enterprise)}
          />
          <Button
            disabled={
              !enterprise ||
              /\s/.test(enterprise) ||
              busy ||
              !can("and:conf:manage")
            }
            onClick={() => {
              setBusy(true);
              void api
                .send(
                  "POST",
                  "/android-for-work/v1.0/google/enterprise/create-esa",
                  { enterpriseId: enterprise, keyType: "googleCredentials" },
                )
                .then((esa) => persist(enterprise, esa))
                .catch(setError)
                .finally(() => setBusy(false));
            }}
          >
            {t("Save")}
          </Button>
        </>
      )}
      {!!error && <Failure error={error} />}{" "}
      {remove && (
        <Confirm
          title="Unenroll"
          body="Are you sure unregister from EMM?"
          onClose={() => setRemove(false)}
          onConfirm={async () => {
            await api.get(
              "/android-for-work/v1.0/google/enterprise/unenroll/" +
                encodeURIComponent(existing),
            );
            await persist("", {});
            notice(t("Successfully unenrolled"));
          }}
        />
      )}
    </Stack>
  );
}
function ThemeConfiguration() {
  const { api, can } = useSession();
  const { t } = useTranslation();
  const notice = useNotice();
  const resource = useResource(
    (signal) => api.get(dm + "/whitelabel", undefined, signal),
    [],
  );
  const [values, setValues] = useState<Record<string, string>>({});
  return (
    <Stack spacing={3}>
      <Typography variant="h5">{t("Theme Configurations")}</Typography>
      {resource.loading ? (
        <Loading />
      ) : resource.error ? (
        <Failure error={resource.error} />
      ) : (
        Object.entries(record(resource.data))
          .filter(([, value]) => typeof value === "string")
          .map(([key, value]) => (
            <TextField
              key={key}
              label={key}
              value={values[key] ?? String(value)}
              onChange={(e) => setValues({ ...values, [key]: e.target.value })}
            />
          ))
      )}
      <Button
        disabled={!can("dm:whitelable:update") || !Object.keys(values).length}
        onClick={() => {
          void api
            .send("PUT", dm + "/whitelabel", {
              ...record(resource.data),
              ...values,
            })
            .then(() => notice(t("Theme successfully updated")))
            .catch(() =>
              notice(t("Error occurred while updating theme"), "error"),
            );
        }}
      >
        {t("Save")}
      </Button>
    </Stack>
  );
}
function NotificationConfigurations() {
  const { api, can } = useSession();
  const { t } = useTranslation();
  const [tab, setTab] = useState("operation");
  const [add, setAdd] = useState(false);
  const resource = useResource(
    (signal) =>
      api.get(
        "/realtime-notification-mgt/v1.0/notification-configuration",
        { type: tab },
        signal,
      ),
    [tab],
  );
  return (
    <Stack sx={{ gap: 3 }}>
      <Tabs value={tab} onChange={(_, tab) => setTab(tab)}>
        <Tab value="operation" label={t("Operations")} />
        <Tab value="task" label={t("Tasks")} />
      </Tabs>
      {resource.loading ? (
        <Loading />
      ) : resource.error ? (
        <Failure error={resource.error} />
      ) : (
        <DataTable
          rows={items(resource.data)}
          columns={[
            { key: "name", label: "Name" },
            { key: "code", label: "Code" },
            { key: "deviceType", label: "Device Type" },
          ]}
        />
      )}
      <Button
        disabled={!can("dm:notificationConfig:create")}
        onClick={() => setAdd(true)}
      >
        {t("Add Notification Configuration")}
      </Button>
      {add && (
        <FormDialog
          title="Add Notification Configuration"
          fields={[
            { key: "name", label: "Name", required: true },
            { key: "code", label: "Operation Code", required: true },
            { key: "deviceType", label: "Device type", required: true },
            { key: "users", label: "Select users" },
            { key: "roles", label: "Select Roles" },
          ]}
          close={() => setAdd(false)}
          save={async (values) => {
            await api.send(
              "POST",
              "/realtime-notification-mgt/v1.0/notification-configuration",
              [
                {
                  name: values.name,
                  code: values.code,
                  deviceType: values.deviceType,
                  type: tab,
                  enabled: true,
                  recipients: {
                    users: values.users?.split(",").filter(Boolean) ?? [],
                    roles: values.roles?.split(",").filter(Boolean) ?? [],
                  },
                },
              ],
            );
            resource.reload();
          }}
        />
      )}
    </Stack>
  );
}
function ConditionalAccess() {
  const { api, can } = useSession();
  const resource = useResource(
    (signal) => api.get("/cea-mgt/v1.0/admin/cea-policies", undefined, signal),
    [],
  );
  return !can("dm:admin:cea:view") ? (
    <Permission />
  ) : resource.loading ? (
    <Loading />
  ) : resource.error ? (
    <Failure error={resource.error} />
  ) : (
    <DataTable
      rows={Object.entries(record(resource.data))
        .filter(([, value]) => typeof value !== "object")
        .map(([name, value]) => ({ name, value }))}
      id="name"
      columns={[
        { key: "name", label: "Name" },
        { key: "value", label: "Value" },
      ]}
    />
  );
}
function TaskManager() {
  const { api, can, domain } = useSession();
  const { t } = useTranslation();
  const [tenant, setTenant] = useState(domain);
  const resource = useResource(
    (signal) =>
      api.get(
        "/dynamic-task-mgt/v1.0/admin/dynamic-task-configurations/tenants/" +
          encodeURIComponent(tenant),
        undefined,
        signal,
      ),
    [tenant],
  );
  return !can("admin:dynamic-task-configurations:view") ? (
    <Permission />
  ) : (
    <Stack sx={{ gap: 2 }}>
      <TextField
        label={t("Select a tenant domain for Task Configuration:")}
        value={tenant}
        onChange={(e) => setTenant(e.target.value)}
      />
      {resource.loading ? (
        <Loading />
      ) : resource.error ? (
        <Failure error={resource.error} />
      ) : (
        <DataTable
          rows={list(record(resource.data).categorizedDynamicTasks)}
          id="categoryCode"
          columns={[
            { key: "name", label: "Name" },
            { key: "frequency", label: "Frequency" },
            { key: "enable", label: "Enable" },
          ]}
        />
      )}
    </Stack>
  );
}
function Tenants() {
  const { api } = useSession();
  const resource = useResource(
    (signal) => api.get("/device-mgt-config/v1.0/tenants", undefined, signal),
    [],
  );
  return resource.loading ? (
    <Loading />
  ) : resource.error ? (
    <Failure error={resource.error} />
  ) : (
    <DataTable
      rows={items(resource.data)}
      id="tenantDomain"
      columns={[
        { key: "tenantDomain", label: "Tenant Domain" },
        { key: "active", label: "Status" },
      ]}
    />
  );
}
