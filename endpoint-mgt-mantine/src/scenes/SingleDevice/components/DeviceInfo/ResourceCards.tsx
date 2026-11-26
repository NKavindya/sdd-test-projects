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
  Group,
  Paper,
  Progress,
  RingProgress,
  Stack,
  Text,
  Tooltip,
} from "@mantine/core";
import { useTranslation } from "react-i18next";
export default function ResourceCards({
  record,
  windows,
}: {
  record: Record<string, unknown>;
  windows: boolean;
}) {
  const { t } = useTranslation();
  const cards = [
    {
      label: windows ? "totalInternalStorage" : "internalSpaceUsage",
      total: "internalTotalMemory",
      available: "internalAvailableMemory",
    },
    ...(!windows
      ? [
          {
            label: "externalSpaceUsage",
            total: "externalTotalMemory",
            available: "externalAvailableMemory",
          },
        ]
      : []),
    {
      label: windows ? "totalRamMemory" : "ramUsage",
      total: "totalRAMMemory",
      available: "availableRAMMemory",
    },
  ];
  return (
    <>
      {typeof record.batteryLevel === "number" && (
        <Paper p="sm" withBorder w={150} mih={90}>
          <Group gap="xs">
            <RingProgress
              size={64}
              thickness={5}
              sections={[{ value: record.batteryLevel, color: "blue" }]}
              label={
                <Text size="sm" ta="center">
                  {record.batteryLevel}%
                </Text>
              }
            />
            <Text size="sm">{t("battery")}</Text>
          </Group>
        </Paper>
      )}
      {cards
        .filter(
          (card) =>
            typeof record[card.total] === "number" &&
            typeof record[card.available] === "number",
        )
        .map((card) => {
          const total = Number(record[card.total]);
          const available = Number(record[card.available]);
          const percent = total
            ? Math.max(0, Math.min(100, ((total - available) / total) * 100))
            : 0;
          return (
            <Paper key={card.total} p="sm" withBorder w={220} mih={90}>
              <Stack gap={4}>
                <Text size="xs" ta="center">
                  {t(card.label)}
                </Text>
                <Progress value={percent} size="sm" />
                <Tooltip
                  label={t("contractUnavailable")}
                  disabled={total === 0 && available === 0}
                >
                  <Text size="sm" ta="center">
                    {total === 0 && available === 0
                      ? t("memoryUsed", { used: 0, total: 0 })
                      : t("unknown")}
                  </Text>
                </Tooltip>
              </Stack>
            </Paper>
          );
        })}
    </>
  );
}
