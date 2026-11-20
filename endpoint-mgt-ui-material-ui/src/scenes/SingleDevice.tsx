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
import { useEffect, useRef, useState } from "react";
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
} from "@mui/material";
import { useNavigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useSession } from "../contexts/Session";
import { dm } from "../services/api";
import {
  count,
  deviceView,
  items,
  list,
  record,
  text,
  type RecordData,
} from "../services/model";
import { useResource } from "../hooks/useResource";
import {
  Failure,
  Loading,
  Permission,
  useNotice,
} from "../components/Feedback";
import { DataTable, Page } from "../components/Page";
import { Operations } from "./Devices";
export default function SingleDevice() {
  const { api, can, hidden, config } = useSession();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { deviceType = "", deviceIdentifier = "", tab = "info" } = useParams();
  const base =
    dm +
    `/devices/${encodeURIComponent(deviceType)}/${encodeURIComponent(deviceIdentifier)}`;
  const resource = useResource(
    (signal) =>
      can("dm:devices:details")
        ? api.get(base, undefined, signal)
        : Promise.resolve(undefined),
    [base],
  );
  const [modal, setModal] = useState("");
  const links = useResource(
    (signal) =>
      modal === "Groups"
        ? api.get(
            dm + "/groups/device",
            { deviceId: deviceIdentifier, deviceType },
            signal,
          )
        : Promise.resolve([]),
    [modal],
  );
  useEffect(() => {
    if (!config.refreshSingleDeviceView) return;
    const interval = setInterval(
      resource.reload,
      config.singleDeviceViewRefreshInterval,
    );
    return () => clearInterval(interval);
  }, [config, resource.reload]);
  const device = record(resource.data);
  const view = deviceView(device);
  const tabs = [
    ["info", "Status & Information", "dm:devices:details"],
    ["log", "Operations Log", "dm:devices:ops:view"],
    ["policy-compliance", "Policy Compliance", "dm:devices:compliance:view"],
    [
      "apps",
      "Apps",
      deviceType === "windows" ? "dm:devices:details" : "and:ops:app-list",
    ],
    ["remote-session", "Remote Session", "dm:remote:connect"],
    ...(deviceType === "windows"
      ? [
          [
            "windows-defender",
            "Windows Defender",
            ["win:ops:scan", "win:ops:reboot"],
          ],
          ["windows-updates", "Windows Updates", "win:updates:read"],
        ]
      : [["accounts", "Accounts", "and:ops:authenticate-acc"]]),
  ] as [string, string, string | string[]][];
  const active = tabs.find(([key]) => key === tab);
  const permitted = active && can(active[2]);
  if (!can("dm:devices:details")) return <Permission />;
  return (
    <Page title={view.name ? `${view.owner}'s ${view.name}` : "Devices"}>
      {resource.loading ? (
        <Loading />
      ) : resource.error ? (
        <Failure error={resource.error} retry={resource.reload} />
      ) : (
        <>
          <Stack direction="row" sx={[{ mb: 3 }, { gap: 2, flexWrap: "wrap" }]}>
            {[
              ["Owner", view.owner],
              ["Ownership", view.ownership],
              ["Device Type", view.type],
              ["Status", view.status],
            ].map(([label, value]) => (
              <Chip key={label} label={`${t(label)}: ${t(value)}`} />
            ))}
            {can("gm:groups:device:view") && (
              <Button onClick={() => setModal("Groups")}>{t("Groups")}</Button>
            )}
            <Button onClick={() => setModal("Tags")}>{t("Tags")}</Button>
          </Stack>
          <Tabs
            value={tabs.some(([key]) => key === tab) ? tab : false}
            variant="scrollable"
            onChange={(_, key) =>
              navigate(
                `/devices/${deviceType}/${encodeURIComponent(deviceIdentifier)}/${key}`,
              )
            }
          >
            {tabs
              .filter(
                ([, , scope]) =>
                  !hidden(config.hideUnAuthFunctionScope) || can(scope),
              )
              .map(([key, label]) => (
                <Tab value={key} key={key} label={t(label)} />
              ))}
          </Tabs>
          {!active ? null : !permitted ? (
            <Permission />
          ) : (
            <Box
              sx={{ mt: 3, display: "flex", gap: 3, alignItems: "flex-start" }}
            >
              <Box sx={{ flex: 1, minWidth: 0 }}>
                {tab === "info" ? (
                  <Information device={device} base={base} />
                ) : tab === "log" ? (
                  <OperationLog base={base} />
                ) : tab === "policy-compliance" ? (
                  <Compliance base={base} />
                ) : tab === "apps" ? (
                  <Apps base={base} />
                ) : tab === "remote-session" ? (
                  <RemoteSession
                    device={device}
                    type={deviceType}
                    id={deviceIdentifier}
                  />
                ) : tab === "accounts" ? (
                  <DataTable
                    rows={list(record(device.deviceInfo).accounts)}
                    columns={[
                      { key: "name", label: "Name" },
                      { key: "type", label: "Type" },
                    ]}
                  />
                ) : (
                  <Box /> /* GAP-2: Windows plugin response schemas are not supplied. */
                )}
              </Box>
              {["info", "log"].includes(tab) && (
                <Box sx={{ width: 270, display: { xs: "none", lg: "block" } }}>
                  <Typography variant="h6">{t("Device Operations")}</Typography>
                  <Operations type={deviceType} ids={[deviceIdentifier]} />
                </Box>
              )}
            </Box>
          )}
        </>
      )}
      {modal && (
        <Dialog open onClose={() => setModal("")}>
          <DialogTitle>
            {t(
              modal === "Groups"
                ? "Related groups of the device"
                : "Related tags of the device",
            )}
          </DialogTitle>
          <DialogContent>
            {links.loading ? (
              <Loading />
            ) : links.error ? (
              <Failure error={links.error} />
            ) : (
              items(links.data).map((row, index) => (
                <Typography key={index}>{text(row.name)}</Typography>
              ))
            )}
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setModal("")}>{t("OK")}</Button>
          </DialogActions>
        </Dialog>
      )}
    </Page>
  );
}
function Information({ device, base }: { device: RecordData; base: string }) {
  const { api, can } = useSession();
  const { t } = useTranslation();
  const info = useResource(
    (signal) => api.get(base + "/info", undefined, signal),
    [base],
  );
  const notice = useNotice();
  return (
    <Stack sx={{ gap: 2 }}>
      {info.loading ? (
        <Loading />
      ) : info.error ? (
        <Failure error={info.error} />
      ) : (
        <>
          {[device.deviceInfo, info.data].filter(Boolean).map((value, i) => (
            <Card key={i} variant="outlined">
              <CardContent>
                <DataTable
                  rows={Object.entries(record(value))
                    .filter(([, v]) => typeof v !== "object")
                    .map(([name, value]) => ({ name, value }))}
                  id="name"
                  columns={[
                    { key: "name", label: "Name" },
                    { key: "value", label: "Value" },
                  ]}
                />
              </CardContent>
            </Card>
          ))}
        </>
      )}
      {can("dm:devices:status:change") && (
        <Stack direction="row" sx={{ gap: 1 }}>
          {["ACTIVE", "INACTIVE", "BLOCKED"].map((status) => (
            <Button
              key={status}
              onClick={() => {
                void api
                  .send("PUT", base + "/changestatus", undefined, {
                    newStatus: status,
                  })
                  .then(() =>
                    notice(
                      t("Device status updated to {STATUS}").replace(
                        "{STATUS}",
                        status,
                      ),
                    ),
                  )
                  .catch(() =>
                    notice(
                      t("Error occurred while updating the device status"),
                      "error",
                    ),
                  );
              }}
            >
              {t(status)}
            </Button>
          ))}
        </Stack>
      )}
    </Stack>
  );
}
function OperationLog({ base }: { base: string }) {
  const { api, can } = useSession();
  const { t } = useTranslation();
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState<string[]>([]);
  const resource = useResource(
    (signal) =>
      api.get(base + "/operations", { offset: page * 5, limit: 5 }, signal),
    [base, page],
  );
  return (
    <>
      {can("dm:devices:ops:status:update") && (
        <Button
          disabled={!selected.length}
          onClick={() => {
            const body = items(resource.data)
              .filter((row) => selected.includes(text(row.id)))
              .map((row) => ({ id: row.id, code: row.code }));
            void api
              .send("PUT", base + "/operations/status/ERROR", body)
              .then(resource.reload);
          }}
        >
          {t("Error")}
        </Button>
      )}
      {resource.loading ? (
        <Loading />
      ) : resource.error ? (
        <Failure error={resource.error} />
      ) : (
        <DataTable
          rows={items(resource.data)}
          selected={selected}
          onSelect={setSelected}
          page={page}
          size={5}
          total={count(resource.data)}
          onPage={(page) => {
            setPage(page);
            setSelected([]);
          }}
          columns={[
            { key: "id", label: "ID" },
            { key: "code", label: "Operation Code" },
            { key: "status", label: "Status" },
            { key: "createdTimeStamp", label: "Created" },
            { key: "receivedTimeStamp", label: "Updated Time" },
          ]}
        />
      )}
    </>
  );
}
function Compliance({ base }: { base: string }) {
  const { api, can } = useSession();
  const resource = useResource(
    async (signal) => ({
      compliance: await api.get(base + "/compliance-data", undefined, signal),
      policy: can("dm:devices:policy:view")
        ? await api.get(base + "/effective-policy", undefined, signal)
        : undefined,
    }),
    [base],
  );
  return resource.loading ? (
    <Loading />
  ) : resource.error ? (
    <Failure error={resource.error} />
  ) : (
    <DataTable
      rows={items(
        record(resource.data?.compliance).complianceFeatures ??
          resource.data?.compliance,
      )}
      columns={[
        { key: "featureCode", label: "Name" },
        { key: "compliant", label: "Compliance" },
        { key: "message", label: "Description" },
      ]}
    />
  );
}
function Apps({ base }: { base: string }) {
  const { api } = useSession();
  const resource = useResource(
    (signal) =>
      api.get(base + "/applications", { offset: 0, limit: 100 }, signal),
    [base],
  );
  return resource.loading ? (
    <Loading />
  ) : resource.error ? (
    <Failure error={resource.error} />
  ) : (
    <DataTable
      rows={items(resource.data)}
      id="applicationIdentifier"
      columns={[
        { key: "name", label: "Name" },
        { key: "applicationIdentifier", label: "Application" },
        { key: "version", label: "Version" },
      ]}
    />
  );
}
function RemoteSession({
  device,
  type,
  id,
}: {
  device: RecordData;
  type: string;
  id: string;
}) {
  const { api } = useSession();
  const { t } = useTranslation();
  const notice = useNotice();
  const [socket, setSocket] = useState<WebSocket>();
  const [connected, setConnected] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [tab, setTab] = useState(0);
  const [command, setCommand] = useState("");
  const [messages, setMessages] = useState<string[]>([]);
  const [frame, setFrame] = useState("");
  const [error, setError] = useState<unknown>();
  const frameRef = useRef("");
  const socketRef = useRef<WebSocket | undefined>(undefined);
  useEffect(
    () => () => {
      socketRef.current?.close();
      if (frameRef.current) URL.revokeObjectURL(frameRef.current);
    },
    [],
  );
  const send = (code: string, payload?: unknown) => {
    if (socket?.readyState === WebSocket.OPEN)
      socket.send(
        JSON.stringify({ code, ...(payload === undefined ? {} : { payload }) }),
      );
  };
  const connect = async () => {
    setConnecting(true);
    setError(undefined);
    try {
      const credentials = record(
        await api.handler(
          "GET",
          "/entgra-ui-request-handler/default-credentials",
        ),
      );
      const url = text(credentials["remote-session-base-url"]);
      const otp = text(credentials["default-access-token"]);
      if (!url || !otp) throw new Error("credentials");
      const connection = new WebSocket(
        `${url}/${encodeURIComponent(type)}/${encodeURIComponent(id)}?websocketToken=${encodeURIComponent(otp)}`,
      );
      socketRef.current = connection;
      setSocket(connection);
      connection.binaryType = "blob";
      connection.onopen = () => {
        connection.send(JSON.stringify({ code: "REMOTE_CONNECT" }));
        setConnected(true);
        setConnecting(false);
      };
      connection.onmessage = (event) => {
        if (event.data instanceof Blob) {
          if (frameRef.current) URL.revokeObjectURL(frameRef.current);
          frameRef.current = URL.createObjectURL(event.data);
          setFrame(frameRef.current);
        } else {
          try {
            const data = record(JSON.parse(text(event.data)));
            setMessages((old) => [
              ...old.slice(-499),
              text(data.operationResponse ?? data.payload ?? data.status),
            ]);
          } catch {
            /* Malformed remote payload is not rendered as HTML. */
          }
        }
      };
      connection.onclose = () => {
        setConnected(false);
        setConnecting(false);
        setSocket(undefined);
        notice(t("Remote session disconnected"), "warning");
      };
      connection.onerror = () => {
        setConnecting(false);
        notice(t("An error occurred during the remote session"), "error");
      };
    } catch (error) {
      setError(error);
      setConnecting(false);
    }
  };
  return (
    <Stack sx={{ gap: 2 }}>
      {!!error && <Failure error={error} />}{" "}
      {!connected ? (
        <>
          <Typography>
            {t("Connect to this device using the remote session.")}
          </Typography>
          <Button
            variant="contained"
            disabled={connecting || deviceView(device).status === "REMOVED"}
            onClick={() => {
              void connect();
            }}
          >
            {t(connecting ? "Connecting to Device..." : "Connect to Device")}
          </Button>
        </>
      ) : (
        <>
          <Stack direction="row">
            <Tabs
              value={tab}
              variant="scrollable"
              onChange={(_, tab) => setTab(tab)}
            >
              {[
                "Screen Share",
                "Remote Shell",
                "Logcat",
                "Chat",
                "File System",
                "LiveFeed",
              ].map((label) => (
                <Tab key={label} label={t(label)} />
              ))}
            </Tabs>
            <Button onClick={() => socket?.close()}>
              {t("Close Session")}
            </Button>
          </Stack>
          {tab === 0 ? (
            <>
              <Stack direction="row" sx={{ flexWrap: "wrap", gap: 1 }}>
                {[
                  ["Start Screen Share", "REMOTE_SCREEN", { action: "start" }],
                  ["Stop Screen Share", "REMOTE_SCREEN", { action: "stop" }],
                  ["Back", "GLOBAL_ACTION_BACK", undefined],
                  ["Home", "GLOBAL_ACTION_HOME", undefined],
                  ["Recent Apps", "GLOBAL_ACTION_RECENT", undefined],
                ].map(([label, code, payload]) => (
                  <Button
                    key={String(label)}
                    onClick={() => send(String(code), payload)}
                  >
                    {t(String(label))}
                  </Button>
                ))}
              </Stack>
              {frame && (
                <Box
                  component="img"
                  src={frame}
                  alt={t("Screen Share")}
                  sx={{
                    maxWidth: "100%",
                    maxHeight: 600,
                    objectFit: "contain",
                  }}
                />
              )}
            </>
          ) : (
            <>
              <Box
                component="pre"
                sx={{
                  whiteSpace: "pre-wrap",
                  overflow: "auto",
                  maxHeight: 400,
                  bgcolor: "#f5f5f5",
                  p: 2,
                }}
              >
                {messages.join("\n")}
              </Box>
              {(tab === 1 || tab === 3) && (
                <Stack direction="row" sx={{ gap: 2 }}>
                  <TextField
                    fullWidth
                    label={t(
                      tab === 1
                        ? "Write your shell command here and press enter.."
                        : "Type message here",
                    )}
                    value={command}
                    onChange={(e) => setCommand(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        send(tab === 1 ? "REMOTE_SHELL" : "CHAT", command);
                        setCommand("");
                      }
                    }}
                  />
                  <Button
                    onClick={() => {
                      send(tab === 1 ? "REMOTE_SHELL" : "CHAT", command);
                      setCommand("");
                    }}
                  >
                    {t("SEND")}
                  </Button>
                </Stack>
              )}
              {tab === 2 && (
                <Button onClick={() => send("REMOTE_LOGCAT")}>
                  {t("Refresh Logcat")}
                </Button>
              )}
              {tab === 4 && (
                <Button onClick={() => send("GET_FILE_SYSTEM")}>
                  {t("Explore Agent's Files")}
                </Button>
              )}
              {tab === 5 && (
                <Button onClick={() => send("LIVE_FEED")}>
                  {t("LiveFeed")}
                </Button>
              )}
            </>
          )}
        </>
      )}
    </Stack>
  );
}
