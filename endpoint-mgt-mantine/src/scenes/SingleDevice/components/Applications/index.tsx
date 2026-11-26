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
  Accordion,
  Alert,
  Avatar,
  Button,
  Card,
  Group,
  Popover,
  Radio,
  SimpleGrid,
  Stack,
  Text,
  TextInput,
  Tooltip,
} from "@mantine/core";
import { useTranslation } from "react-i18next";
import { notifications } from "@mantine/notifications";
import type { DeviceDetails } from "../../../../services/api/singleDevice";
export default function Applications({ device }: { device: DeviceDetails }) {
  const { t } = useTranslation();
  const [origin, setOrigin] = useState("all");
  const [search, setSearch] = useState("");
  const [limit, setLimit] = useState(10);
  const [openAction, setOpenAction] = useState<string | null>(null);
  const android = device.type === "android";
  const removed = device.enrolmentInfo.status === "REMOVED";
  const byod = device.enrolmentInfo.ownership === "BYOD";
  const apps = device.applications ?? [];
  const inactive = device.enrolmentInfo.status === "INACTIVE";
  const unavailable = () =>
    notifications.show({
      title: t("error"),
      message: t("contractUnavailable"),
      color: "yellow",
    });
  const list = apps.filter(
    (app) =>
      (origin === "all" ||
        (origin === "system" ? app.isSystemApp : !app.isSystemApp)) &&
      app.name.toLowerCase().includes(search.toLowerCase()),
  );
  return (
    <Stack>
      {android && (
        <>
          <Radio.Group value={origin} onChange={setOrigin}>
            <Group>
              <Radio value="all" label={t("all")} />
              <Tooltip label={t("appsInactiveTooltip")} disabled={!inactive}>
                <Radio value="user" label={t("user")} disabled={inactive} />
              </Tooltip>
              <Tooltip label={t("appsInactiveTooltip")} disabled={!inactive}>
                <Radio value="system" label={t("system")} disabled={inactive} />
              </Tooltip>
            </Group>
          </Radio.Group>
          {inactive && <Alert color="yellow">{t("appsInactive")}</Alert>}
        </>
      )}
      <Accordion>
        <Accordion.Item value="search">
          <Accordion.Control>{t("searchApplications")}</Accordion.Control>
          <Accordion.Panel>
            <TextInput
              label={t("applicationName")}
              value={search}
              onChange={(event) => {
                setSearch(event.currentTarget.value);
                setLimit(10);
              }}
            />
          </Accordion.Panel>
        </Accordion.Item>
      </Accordion>
      <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }}>
        {!removed && (
          <Card
            withBorder
            component="a"
            href="/store"
            target="_blank"
            rel="noopener noreferrer"
          >
            <Stack align="center">
              <Text size="xl">＋</Text>
              <Text>{t("installApps")}</Text>
              <Text size="sm" c="dimmed">
                {t("installAppsHint")}
              </Text>
            </Stack>
          </Card>
        )}
        {list.slice(0, android ? limit : undefined).map((app) => (
          <Card
            withBorder
            key={app.packageName ?? app.applicationIdentifier ?? app.name}
          >
            <Group>
              <Avatar src={app.icon}>{app.name[0]}</Avatar>
              <Stack gap={2}>
                <Text fw={500}>{app.name}</Text>
                <Text size="xs" c="dimmed">
                  {app.packageName ?? app.applicationIdentifier}
                </Text>
                <Text size="sm">
                  {t("version")}: {app.version}
                </Text>
              </Stack>
            </Group>
            {(app.packageName ?? app.applicationIdentifier) !==
              "io.entgra.iot.agent" && (
              <Group mt="md">
                {[
                  {
                    key: "uninstall",
                    visible: true,
                    disabled: removed || !!app.isSystemApp,
                    question: t("uninstallQuestion", { app: app.name }),
                  },
                  {
                    key: "clear",
                    visible: !byod,
                    disabled: removed,
                    question: t("clearAppQuestion"),
                  },
                  {
                    key: app.isSuspended ? "enable" : "disable",
                    visible:
                      !byod &&
                      Number(device.deviceInfo?.agentVersion) > 4050002,
                    disabled: removed,
                    question: t("toggleAppQuestion"),
                  },
                ]
                  .filter((action) => action.visible)
                  .map((action) => (
                    <Popover
                      key={action.key}
                      width={280}
                      opened={openAction === app.name + action.key}
                      onChange={(opened) =>
                        setOpenAction(opened ? app.name + action.key : null)
                      }
                    >
                      <Popover.Target>
                        <Button
                          variant="subtle"
                          size="xs"
                          disabled={action.disabled}
                          onClick={() => setOpenAction(app.name + action.key)}
                        >
                          {t(action.key)}
                        </Button>
                      </Popover.Target>
                      <Popover.Dropdown>
                        <Stack>
                          <Text size="sm">{action.question}</Text>
                          <Group justify="flex-end">
                            <Button
                              variant="default"
                              size="xs"
                              onClick={() => setOpenAction(null)}
                            >
                              {t("cancel")}
                            </Button>
                            <Button
                              size="xs"
                              onClick={() => {
                                setOpenAction(null);
                                unavailable();
                              }}
                            >
                              {t("ok")}
                            </Button>
                          </Group>
                        </Stack>
                      </Popover.Dropdown>
                    </Popover>
                  ))}
              </Group>
            )}
          </Card>
        ))}
      </SimpleGrid>
      {!list.length && (
        <Text ta="center" c="dimmed">
          {t("noData")}
        </Text>
      )}
      {android && list.length > limit && (
        <Button
          variant="subtle"
          onClick={() => setLimit((value) => value + 10)}
        >
          {t("loadMore")}
        </Button>
      )}
      {android && <Alert color="yellow">{t("contractUnavailable")}</Alert>}
    </Stack>
  );
}
