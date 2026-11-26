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
  Button,
  Divider,
  Group,
  Modal,
  Stack,
  Table,
  Text,
} from "@mantine/core";
import { useTranslation } from "react-i18next";
import type {
  ArchivePeriod,
  NotificationConfiguration,
} from "../../../services/platform/notificationConfiguration";
const display = (value: unknown): string =>
  value === undefined || value === null || value === ""
    ? "-"
    : Array.isArray(value)
      ? value.join(", ")
      : typeof value === "object"
        ? JSON.stringify(value)
        : String(value);
export default function NotificationConfigDetails({
  config,
  recipientsOnly = false,
  defaultType = "DB",
  defaultPeriod = { value: 12, unit: "months" },
  onClose,
}: {
  config: NotificationConfiguration;
  recipientsOnly?: boolean;
  defaultType?: string;
  defaultPeriod?: ArchivePeriod;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const recipients = (
    <Stack>
      <Text fw={500}>{t("roles")}</Text>
      <Text size="sm">
        {config.recipients.roles.length
          ? config.recipients.roles.join(", ")
          : t("ncNoRoles")}
      </Text>
      <Text fw={500}>{t("users")}</Text>
      <Text size="sm">
        {config.recipients.users.length
          ? config.recipients.users.join(", ")
          : t("ncNoUsers")}
      </Text>
    </Stack>
  );
  const settings = config.notificationSettings;
  const section = (title: string, rows: [string, unknown][]) => (
    <Stack gap="xs">
      <Divider label={t(title)} labelPosition="center" />
      <Table>
        <Table.Tbody>
          {rows.map(([label, value]) => (
            <Table.Tr key={label}>
              <Table.Th w="45%">{t(label)}</Table.Th>
              <Table.Td>{display(value)}</Table.Td>
            </Table.Tr>
          ))}
        </Table.Tbody>
      </Table>
    </Stack>
  );
  return (
    <Modal
      opened
      onClose={onClose}
      title={t(recipientsOnly ? "ncRecipients" : "ncDetailsTitle")}
      size={recipientsOnly ? "md" : "lg"}
      closeButtonProps={{ "aria-label": t("close") }}
    >
      <Stack>
        {recipientsOnly ? (
          recipients
        ) : (
          <>
            {section("ncGeneralInformation", [
              ["name", config.name],
              ["description", config.description],
              ["deviceType", config.deviceType],
              ["type", config.type],
              ["ncCode", config.code],
              ["ncEnabled", t(config.enabled ? "yes" : "no")],
              ...(config.type === "operation"
                ? [
                    ["ncTriggerPoints", settings.notificationTriggerPoints] as [
                      string,
                      unknown,
                    ],
                  ]
                : []),
              ["ncDefaultArchiveAfter", defaultPeriod],
            ])}
            <Divider label={t("ncRecipients")} labelPosition="center" />
            {recipients}
            {section("ncConfigurationDetails", [
              ["ncConfiguredBy", config.configuredBy?.user],
              ["ncModifiedAt", config.configuredBy?.lastModifiedAt],
            ])}
            {section("ncNotificationSettings", [
              [
                "ncCriticalOnly",
                t(settings.criticalCriteriaOnly.status ? "yes" : "no"),
              ],
              [
                "ncCriticalCriteria",
                settings.criticalCriteriaOnly.criticalCriteria,
              ],
              [
                "ncBatchEnabled",
                t(settings.batchNotifications.enabled ? "yes" : "no"),
              ],
              [
                "ncIncludeDevices",
                t(
                  settings.batchNotifications.includeDeviceListInBatch
                    ? "yes"
                    : "no",
                ),
              ],
              ["ncArchiveType", settings.archiveType || defaultType],
              ["ncArchiveAfter", settings.archiveAfter ?? defaultPeriod],
            ])}
          </>
        )}
        {recipientsOnly && (
          <Group justify="end">
            <Button onClick={onClose}>{t("ok")}</Button>
          </Group>
        )}
      </Stack>
    </Modal>
  );
}
