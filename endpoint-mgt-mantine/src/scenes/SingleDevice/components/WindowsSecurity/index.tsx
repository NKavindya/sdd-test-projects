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
import {
  Alert,
  Button,
  Group,
  Paper,
  SimpleGrid,
  Stack,
  Text,
  Title,
} from "@mantine/core";
import { Link } from "react-router-dom";
import { notifications } from "@mantine/notifications";
import { useTranslation } from "react-i18next";
import { useSession } from "../../../../contexts/SessionContext";
import type { DeviceDetails } from "../../../../services/api/singleDevice";
export default function WindowsSecurity({ device }: { device: DeviceDetails }) {
  const { t } = useTranslation();
  const session = useSession();
  const fields = device.deviceInfo?.deviceDetailsMap ?? {};
  return (
    <SimpleGrid cols={{ base: 1, md: 2 }}>
      <Paper withBorder p="lg">
        <Title order={4}>{t("securityInformation")}</Title>
        {[
          "DEFENDER_VERSION",
          "ENGINE_VERSION",
          "QUICK_SCAN_SIGNATURE",
          "SIGNATURE_VERSION",
        ]
          .filter((key) => fields[key] !== undefined)
          .map((key) => (
            <Text key={key}>
              {t(key, { defaultValue: key })}: {fields[key]}
            </Text>
          ))}
        <SimpleGrid cols={3} mt="lg">
          {[
            "COMPUTER_STATUS",
            "PRODUCT_STATUS",
            "VIRUS_SCANNING",
            "DEFENDER",
            "NIS_ENABLED",
            "RTP",
            "TAMPER_PROTECTION",
          ]
            .filter(
              (key) =>
                fields[key] !== undefined ||
                (key === "RTP" && fields.NIS_ENABLED !== undefined),
            )
            .map((key) => (
              <Paper withBorder key={key} p="sm">
                <Text size="sm">{t(key, { defaultValue: key })}</Text>
                <Text c={key === "PRODUCT_STATUS" ? "red" : "gray"}>
                  {key === "PRODUCT_STATUS"
                    ? "✕"
                    : fields[key === "RTP" ? "NIS_ENABLED" : key]}
                </Text>
                {key === "VIRUS_SCANNING" && (
                  <Button
                    component={Link}
                    variant="subtle"
                    size="xs"
                    to={`/virus/history/windows/${encodeURIComponent(device.deviceIdentifier)}`}
                  >
                    {t("viewResults")}
                  </Button>
                )}
              </Paper>
            ))}
        </SimpleGrid>
        <Alert color="yellow" mt="md">
          {t("contractUnavailable")}
        </Alert>
      </Paper>
      <Stack>
        {[
          ["quickScan", "quickScanRequired", "win:ops:scan"],
          ["fullScan", "fullScanRequired", "win:ops:scan"],
          ["offlineScan", "", "win:ops:scan"],
          ["reboot", "rebootRequired", "win:ops:reboot"],
          ["signature", "updateSignatureRequired", "win:ops:scan"],
        ].map(([key, status, scope]) => (
          <Paper withBorder p="md" key={key}>
            <Group justify="space-between">
              <Stack gap={2}>
                <Title order={5}>{t(key)}</Title>
                {status && (
                  <Text size="sm" c="dimmed">
                    {t(status)}
                  </Text>
                )}
              </Stack>
              <Button
                disabled={!session.can([scope])}
                onClick={() =>
                  notifications.show({
                    title: t("error"),
                    message: t("contractUnavailable"),
                    color: "yellow",
                  })
                }
              >
                {t(
                  key === "signature"
                    ? "update"
                    : key === "reboot"
                      ? "reboot"
                      : "scan",
                )}
              </Button>
            </Group>
          </Paper>
        ))}
      </Stack>
    </SimpleGrid>
  );
}
