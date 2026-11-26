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
  Alert,
  Box,
  Button,
  Code,
  Group,
  Paper,
  SimpleGrid,
  Stack,
  Tabs,
  Text,
  TextInput,
} from "@mantine/core";
import RemoteFiles from "./RemoteFiles";
import { useTranslation } from "react-i18next";
import { notifications } from "@mantine/notifications";
import { useRemoteSession } from "../../hooks/useRemoteSession";
import type { DeviceDetails } from "../../../../services/api/singleDevice";
export default function RemoteSession({
  device,
  onFileSystem,
}: {
  device: DeviceDetails;
  onFileSystem: (value: boolean) => void;
}) {
  const { t } = useTranslation();
  const remote = useRemoteSession(device.type, device.deviceIdentifier);
  const [tab, setTab] = useState("screen");
  const [sharing, setSharing] = useState(false);
  const [shell, setShell] = useState("");
  const [message, setMessage] = useState("");
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(
    () => onFileSystem(remote.status === "connected" && tab === "files"),
    [remote.status, tab, onFileSystem],
  );
  useEffect(() => {
    if (!remote.screen || !canvas.current) return;
    const url = URL.createObjectURL(remote.screen);
    const image = new Image();
    image.onload = () => {
      const target = canvas.current;
      if (target) {
        target.width = image.width;
        target.height = image.height;
        target.getContext("2d")?.drawImage(image, 0, 0);
      }
      URL.revokeObjectURL(url);
    };
    image.src = url;
    return () => URL.revokeObjectURL(url);
  }, [remote.screen, remote.status, tab]);
  const missingWindows =
    device.type === "windows" &&
    (device.deviceInfo?.deviceDetailsMap?.IS_AGENT_INSTALLED !== "true" ||
      !device.applications?.some((app) => /entgra.*desktop/i.test(app.name)));
  if (missingWindows)
    return <Alert color="yellow">{t("remoteAgentRequired")}</Alert>;
  if (remote.status !== "connected")
    return (
      <Stack>
        <Text>{t("remoteConnectDescription")}</Text>
        <Button
          w="fit-content"
          loading={remote.status === "connecting"}
          disabled={device.enrolmentInfo.status === "REMOVED"}
          onClick={() => {
            void remote.connect();
          }}
        >
          {t(
            remote.status === "connecting"
              ? "connectingDevice"
              : "connectDevice",
          )}
        </Button>
      </Stack>
    );
  const nav = (code: string) =>
    remote.send(code, JSON.stringify({ actionKeyboard: false }));
  return (
    <Stack>
      <Group justify="flex-end">
        <Button
          color="red"
          variant="subtle"
          onClick={() => {
            remote.close();
            notifications.show({ message: t("remoteSessionDisconnected") });
            setSharing(false);
            onFileSystem(false);
          }}
        >
          {t("closeSession")}
        </Button>
      </Group>
      <Tabs
        value={tab}
        onChange={(value) => {
          if (value) {
            setTab(value);
            onFileSystem(value === "files");
            if (value === "live") remote.send("LIVE_FEED");
          }
        }}
      >
        <Tabs.List>
          {[
            ["screen", "screenShare"],
            ["shell", "remoteShell"],
            ["logcat", "logcat"],
            ["chat", "chat"],
            ["files", "fileSystem"],
            ["live", "liveFeed"],
          ].map(([value, key]) => (
            <Tabs.Tab key={value} value={value}>
              {t(key)}
            </Tabs.Tab>
          ))}
        </Tabs.List>
        <Tabs.Panel value="screen" pt="md">
          <Stack>
            <Group>
              <Button
                onClick={() => {
                  remote.send(
                    "REMOTE_SCREEN",
                    JSON.stringify(
                      sharing
                        ? { action: "stop" }
                        : { action: "start", height: 768, width: 1024 },
                    ),
                  );
                  setSharing((value) => !value);
                }}
              >
                {t(sharing ? "stopScreenShare" : "startScreenShare")}
              </Button>
              <Button
                variant="default"
                onClick={() => {
                  remote.send(
                    "REMOTE_INPUT",
                    JSON.stringify({ actionKeyboard: true }),
                  );
                  canvas.current?.focus();
                }}
              >
                {t("startRemoteKeyboard")}
              </Button>
              <Button
                variant="subtle"
                onClick={() => nav("GLOBAL_ACTION_BACK")}
              >
                {t("back")}
              </Button>
              <Button
                variant="subtle"
                onClick={() => nav("GLOBAL_ACTION_HOME")}
              >
                {t("home")}
              </Button>
              <Button
                variant="subtle"
                onClick={() => nav("GLOBAL_ACTION_RECENT")}
              >
                {t("recentApps")}
              </Button>
            </Group>
            <Box
              component="canvas"
              ref={canvas}
              tabIndex={0}
              aria-label={t("screenShare")}
              onKeyDown={(event) => {
                if (event.key === "Tab") return;
                if (event.key === "Escape") {
                  event.currentTarget.blur();
                  return;
                }
                event.preventDefault();
                remote.send(
                  "REMOTE_INPUT",
                  JSON.stringify({ keyCode: event.keyCode }),
                );
              }}
              style={{
                maxWidth: "100%",
                background: "#101820",
                minHeight: 250,
              }}
            />
          </Stack>
        </Tabs.Panel>
        <Tabs.Panel value="shell" pt="md">
          <Stack>
            <Code block mih={250}>
              {remote.shell}
            </Code>
            <TextInput
              placeholder={t("shellPrompt")}
              aria-label={t("remoteShell")}
              value={shell}
              onChange={(event) => setShell(event.currentTarget.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && shell) {
                  remote.send("REMOTE_SHELL", shell);
                  setShell("");
                }
              }}
            />
          </Stack>
        </Tabs.Panel>
        <Tabs.Panel value="logcat" pt="md">
          <Stack>
            <Button
              w="fit-content"
              onClick={() => remote.send("REMOTE_LOGCAT")}
            >
              {t("refreshLogcat")}
            </Button>
            <Code block>{remote.logcat}</Code>
          </Stack>
        </Tabs.Panel>
        <Tabs.Panel value="chat" pt="md">
          <Stack>
            {remote.messages.map((line, n) => (
              <Paper key={n} p="sm" withBorder>
                {line}
              </Paper>
            ))}
            <Group>
              <TextInput
                style={{ flex: 1 }}
                placeholder={t("typeMessage")}
                aria-label={t("chat")}
                value={message}
                onChange={(event) => setMessage(event.currentTarget.value)}
              />
              <Button
                disabled={!message}
                onClick={() => {
                  remote.send("CHAT", message);
                  setMessage("");
                }}
              >
                {t("send")}
              </Button>
            </Group>
          </Stack>
        </Tabs.Panel>
        <Tabs.Panel value="files" pt="md">
          {tab === "files" && (
            <RemoteFiles files={remote.files} send={remote.send} />
          )}
        </Tabs.Panel>
        <Tabs.Panel value="live" pt="md">
          <SimpleGrid cols={3}>
            {[
              "battery",
              "internalMemory",
              "externalMemory",
              "ram",
              "mobile",
              "wifi",
            ].map((key) => (
              <Paper key={key} withBorder p="md">
                <Text>{t(key)}</Text>
                <Text>{String(remote.liveFeed[key] ?? "")}</Text>
              </Paper>
            ))}
          </SimpleGrid>
        </Tabs.Panel>
      </Tabs>
    </Stack>
  );
}
