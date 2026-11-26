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
  Alert,
  Avatar,
  Button,
  Card,
  Group,
  Popover,
  SimpleGrid,
  Stack,
  Text,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { useTranslation } from "react-i18next";
import type { DeviceDetails } from "../../../../services/api/singleDevice";
export default function Accounts({ device }: { device: DeviceDetails }) {
  const { t } = useTranslation();
  const [confirm, setConfirm] = useState<string | null>(null);
  const accounts = device.deviceInfo?.accounts ?? [];
  return (
    <Stack>
      <Alert color="blue">{t("accountsDelay")}</Alert>
      <SimpleGrid cols={{ base: 1, md: 3 }}>
        {accounts.map((account) => (
          <Card withBorder key={account.name + account.type}>
            <Group>
              <Avatar>{account.name[0]}</Avatar>
              <Stack gap={3}>
                <Text>{account.name}</Text>
                <Text size="sm" c="dimmed">
                  {account.type}
                </Text>
              </Stack>
            </Group>
            {device.type === "android" &&
              account.type !== "io.entgra.iot.agent" && (
                <Popover
                  opened={confirm === account.name}
                  onChange={(value) => setConfirm(value ? account.name : null)}
                >
                  <Popover.Target>
                    <Button
                      mt="md"
                      variant="subtle"
                      disabled={account.name.endsWith(
                        "@android-for-work.gserviceaccount.com",
                      )}
                      onClick={() => setConfirm(account.name)}
                    >
                      {t("remove")}
                    </Button>
                  </Popover.Target>
                  <Popover.Dropdown>
                    <Stack>
                      <Text>
                        {t("removeAccountQuestion", { name: account.name })}
                      </Text>
                      <Group>
                        <Button
                          variant="default"
                          onClick={() => setConfirm(null)}
                        >
                          {t("cancel")}
                        </Button>
                        <Button
                          onClick={() => {
                            setConfirm(null);
                            notifications.show({
                              title: t("error"),
                              message: t("contractUnavailable"),
                              color: "yellow",
                            });
                          }}
                        >
                          {t("ok")}
                        </Button>
                      </Group>
                    </Stack>
                  </Popover.Dropdown>
                </Popover>
              )}
          </Card>
        ))}
      </SimpleGrid>
      {!accounts.length && (
        <Text ta="center" c="dimmed">
          {t("noData")}
        </Text>
      )}
    </Stack>
  );
}
