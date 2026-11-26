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
import { Grid, Paper, Stack, Tabs, Title } from "@mantine/core";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useSession } from "../../contexts/SessionContext";
import { Failure, Loading, Permission } from "../../components/feedback";
import { useSingleDevice } from "./hooks/useSingleDevice";
import DeviceHeader from "./components/DeviceHeader";
import DeviceInfo from "./components/DeviceInfo";
import OperationLog from "./components/OperationLog";
import Compliance from "./components/Compliance";
import Applications from "./components/Applications";
import Accounts from "./components/Accounts";
import RemoteSession from "./components/RemoteSession";
import WindowsSecurity from "./components/WindowsSecurity";
import WindowsUpdates from "./components/WindowsUpdates";
import OperationsDrawer from "../Devices/components/OperationsDrawer";
export default function SingleDevice() {
  const session = useSession();
  const { deviceType = "", deviceIdentifier = "", tab } = useParams();
  if (!session.can(["dm:devices:details"])) return <Permission />;
  if (!tab)
    return (
      <Navigate
        to={`/devices/${encodeURIComponent(deviceType)}/${encodeURIComponent(deviceIdentifier)}/info`}
        replace
      />
    );
  return <DeviceContent type={deviceType} id={deviceIdentifier} tab={tab} />;
}
function DeviceContent({
  type,
  id,
  tab,
}: {
  type: string;
  id: string;
  tab: string;
}) {
  const { t } = useTranslation();
  const session = useSession();
  const navigate = useNavigate();
  const device = useSingleDevice(type, id);
  const [fileSystem, setFileSystem] = useState(false);
  if (device.loading && !device.value) return <Loading />;
  if (device.forbidden) return <Permission />;
  if (!device.value || device.value.deviceIdentifier !== id)
    return <Failure message={t("deviceDetailsError")} />;
  const record = device.value;
  const hidden = session.scopes.includes(
    session.config.hideUnAuthFunctionScope,
  );
  const tabs = [
    { key: "info", label: "statusInformation", scope: ["dm:devices:details"] },
    { key: "log", label: "operationLogs", scope: ["dm:devices:ops:view"] },
    {
      key: "policy-compliance",
      label: "policyCompliance",
      scope: ["dm:devices:compliance:view"],
    },
    {
      key: "apps",
      label: "apps",
      scope: [type === "windows" ? "dm:devices:details" : "and:ops:app-list"],
    },
    {
      key: "remote-session",
      label: "remoteSession",
      scope: ["dm:remote:connect"],
    },
    { key: "accounts", label: "accounts", scope: ["and:ops:authenticate-acc"] },
    ...(type === "windows"
      ? [
          {
            key: "windows-defender",
            label: "windowsDefender",
            scope: [["win:ops:scan", "win:ops:reboot"]],
          },
          {
            key: "windows-updates",
            label: "windowsUpdates",
            scope: ["win:updates:read"],
          },
        ]
      : []),
  ].filter(
    (item) =>
      (!hidden || session.can(item.scope)) &&
      (item.key !== "accounts" ||
        type !== "windows" ||
        session.can(item.scope)),
  );
  const active = tabs.find((item) => item.key === tab);
  const allowed = !!active && session.can(active.scope);
  const side =
    allowed &&
    ["info", "log", "remote-session"].includes(tab) &&
    !(tab === "remote-session" && fileSystem);
  let content = null;
  if (active && (!hidden || allowed)) {
    if (!allowed) content = <Permission />;
    else
      switch (tab) {
        case "info":
          content = <DeviceInfo device={record} onReload={device.reload} />;
          break;
        case "log":
          content = <OperationLog device={record} />;
          break;
        case "policy-compliance":
          content = <Compliance device={record} />;
          break;
        case "apps":
          content = <Applications device={record} />;
          break;
        case "remote-session":
          content = (
            <RemoteSession
              key={record.type + record.deviceIdentifier}
              device={record}
              onFileSystem={setFileSystem}
            />
          );
          break;
        case "accounts":
          content = type === "windows" ? null : <Accounts device={record} />;
          break;
        case "windows-defender":
          content = <WindowsSecurity device={record} />;
          break;
        case "windows-updates":
          content = <WindowsUpdates device={record} />;
          break;
      }
  }
  return (
    <>
      <DeviceHeader device={record} onReload={device.reload} />
      <Paper p="lg">
        <Stack>
          <Tabs
            value={tab}
            onChange={(value) => {
              if (value) {
                setFileSystem(false);
                navigate(
                  `/devices/${encodeURIComponent(type)}/${encodeURIComponent(id)}/${value}`,
                );
              }
            }}
          >
            <Tabs.List>
              {tabs.map((item) => (
                <Tabs.Tab value={item.key} key={item.key}>
                  {t(item.label)}
                </Tabs.Tab>
              ))}
            </Tabs.List>
          </Tabs>
          {!!device.error && <Failure message={t("deviceDetailsError")} />}
          <Grid>
            <Grid.Col span={{ base: 12, lg: side ? 9.5 : 12 }}>
              {content}
            </Grid.Col>
            {side && (
              <Grid.Col span={{ base: 12, lg: 2.5 }}>
                <Title order={4} mb="lg">
                  {t("deviceOperations")}
                </Title>
                {session.can(["dm:devices:ops:view"]) ? (
                  <OperationsDrawer
                    embedded
                    devices={[record]}
                    global={false}
                    selection={null}
                    filters={{}}
                    count={1}
                    onClose={() => {}}
                  />
                ) : (
                  <Permission />
                )}
              </Grid.Col>
            )}
          </Grid>
        </Stack>
      </Paper>
    </>
  );
}
