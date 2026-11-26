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
  Anchor,
  Badge,
  Box,
  Button,
  Center,
  Checkbox,
  Group,
  LoadingOverlay,
  Pagination,
  ScrollArea,
  Select,
  Stack,
  Table,
  Text,
  Tooltip,
} from "@mantine/core";
import { IconMapPin, IconDevices, IconPencil } from "@tabler/icons-react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  deviceKey,
  type Device,
  type DeviceInfoField,
} from "../../../../services/api/devices";
import { relativeTime } from "../../../../services/utils/dates";
import PlatformIcon from "../../../../components/devices/PlatformIcon";
import DeviceRenameInline from "../DeviceRenameInline";
import "./styles.css";
const colors: Record<string, [string, string]> = {
  ACTIVE: ["#c4e0c6", "#14403e"],
  CREATED: ["#8fc4ff", "#294083"],
  REMOVED: ["#ff9999", "#821212"],
  DISENROLLMENT_REQUESTED: ["#ff9999", "#821212"],
  INACTIVE: ["#f9dd9e", "#91681a"],
  BLOCKED: ["#333", "#fff"],
  UNREACHABLE: ["#ccc", "#333"],
};
export default function DevicesTable({
  rows,
  total,
  page,
  size,
  loading,
  selected,
  global,
  filtered,
  failed,
  onToggle,
  onSelectPage,
  onPage,
  onReload,
  fields,
  emptyState,
}: {
  rows: Device[];
  total: number;
  page: number;
  size: number;
  loading: boolean;
  selected: string[];
  global: boolean;
  filtered: boolean;
  failed: boolean;
  onToggle: (device: Device) => void;
  onSelectPage: (checked: boolean) => void;
  onPage: (page: number, size?: number) => void;
  onReload: () => void;
  fields?: DeviceInfoField[];
  emptyState?: import("react").ReactNode;
}) {
  const { t, i18n } = useTranslation();
  const [renaming, setRenaming] = useState<string | null>(null);
  const all =
    rows.length > 0 &&
    rows.every((device) => selected.includes(deviceKey(device)));
  const displayFields = fields?.length
    ? fields
    : [
        { definedValue: "type", displayValue: "type", type: "default" },
        { definedValue: "owner", displayValue: "owner", type: "default" },
        {
          definedValue: "serialNumber",
          displayValue: "serialNumber",
          type: "default",
        },
        {
          definedValue: "ownership",
          displayValue: "ownership",
          type: "default",
        },
        { definedValue: "status", displayValue: "status", type: "default" },
        {
          definedValue: "lastUpdated",
          displayValue: "lastUpdated",
          type: "default",
        },
      ];
  function value(device: Device, field: DeviceInfoField) {
    if (field.type === "deviceDetailsMap")
      return device.deviceInfo?.deviceDetailsMap?.[field.definedValue] ?? "";
    switch (field.definedValue) {
      case "type":
        return <PlatformIcon type={device.type} />;
      case "owner":
        return device.enrolmentInfo.owner;
      case "serialNumber":
      case "serial":
        return (
          device.deviceInfo?.serialNumber ??
          device.deviceInfo?.serial ??
          device.deviceInfo?.SERIAL ??
          device.properties?.find((item) => item.name === "SERIAL")?.value ??
          t("unknown")
        );
      case "ownership":
        return device.enrolmentInfo.ownership === "COPE"
          ? t("corporate")
          : device.enrolmentInfo.ownership === "BYOD"
            ? t("personal")
            : "";
      case "status": {
        const [bg, c] = colors[device.enrolmentInfo.status] ?? ["#eee", "#333"];
        return (
          <Badge radius="sm" fw={400} tt="none" w={120} c={c} bg={bg}>
            {t("status_" + device.enrolmentInfo.status, {
              defaultValue: device.enrolmentInfo.status,
            })}
          </Badge>
        );
      }
      case "lastUpdated": {
        const date =
          device.enrolmentInfo.dateOfLastUpdate ??
          device.enrolmentInfo.lastUpdatedDate;
        if (!date) return "";
        return (
          <Tooltip
            label={new Intl.DateTimeFormat(i18n.language.slice(0, 2), {
              dateStyle: "medium",
              timeStyle: "short",
            }).format(date)}
          >
            <Text size="sm">{relativeTime(date, i18n.language)}</Text>
          </Tooltip>
        );
      }
      default:
        return "";
    }
  }
  return (
    <Box pos="relative">
      <LoadingOverlay visible={loading} />
      {!loading && !rows.length && !failed ? (
        <Center mih={300}>
          {emptyState && !filtered ? (
            emptyState
          ) : (
            <Stack align="center">
              <IconDevices size={64} color="#b5c5d0" />
              <Text size="lg">
                {t(filtered ? "noMatchingDevices" : "noDevices")}
              </Text>
              {!filtered && (
                <>
                  <Text c="dimmed">{t("enrollNewHint")}</Text>
                  <Button component={Link} to="/devices/enroll">
                    {t("enrollNewDevice")}
                  </Button>
                </>
              )}
            </Stack>
          )}
        </Center>
      ) : (
        <ScrollArea>
          <Table
            verticalSpacing="xl"
            horizontalSpacing="md"
            className="devices-table"
            miw={980}
          >
            <Table.Thead>
              <Table.Tr>
                <Table.Th>
                  <Checkbox
                    aria-label={t("selectPage")}
                    checked={global || all}
                    indeterminate={!global && !all && selected.length > 0}
                    disabled={global || loading || !rows.length}
                    onChange={(event) =>
                      onSelectPage(event.currentTarget.checked)
                    }
                  />
                </Table.Th>
                <Table.Th>{t("device")}</Table.Th>
                {displayFields.map((field) => (
                  <Table.Th key={field.definedValue}>
                    {t(field.displayValue, {
                      defaultValue: field.displayValue,
                    })}
                  </Table.Th>
                ))}
                <Table.Th />
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {rows.map((device) => (
                <Table.Tr key={deviceKey(device)}>
                  <Table.Td>
                    <Checkbox
                      aria-label={t("selectDevice", { name: device.name })}
                      checked={global || selected.includes(deviceKey(device))}
                      disabled={global || loading}
                      onChange={() => onToggle(device)}
                    />
                  </Table.Td>
                  <Table.Td>
                    {renaming === deviceKey(device) ? (
                      <DeviceRenameInline
                        device={device}
                        onCancel={() => setRenaming(null)}
                        onDone={() => {
                          setRenaming(null);
                          onReload();
                        }}
                      />
                    ) : (
                      <Anchor
                        href={`/endpoint-mgt/devices/${encodeURIComponent(device.type)}/${encodeURIComponent(device.deviceIdentifier)}/info`}
                        target="_blank"
                        rel="noopener noreferrer"
                        size="sm"
                      >
                        {device.name}
                      </Anchor>
                    )}
                  </Table.Td>
                  {displayFields.map((field) => (
                    <Table.Td key={field.definedValue}>
                      {value(device, field)}
                    </Table.Td>
                  ))}
                  <Table.Td>
                    <Group gap="sm" wrap="nowrap">
                      <Anchor
                        component={Link}
                        to={`/geo/history/${encodeURIComponent(device.type)}/${encodeURIComponent(device.deviceIdentifier)}`}
                        size="sm"
                      >
                        <IconMapPin size={14} /> {t("locationHistory")}
                      </Anchor>
                      <Anchor
                        component="button"
                        size="sm"
                        onClick={() => setRenaming(deviceKey(device))}
                      >
                        <IconPencil size={14} /> {t("editDevice")}
                      </Anchor>
                    </Group>
                  </Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </ScrollArea>
      )}
      <Group justify="space-between" mt="lg" wrap="wrap">
        <Text size="xs" c="dimmed">
          {t("devicesRange", {
            from: total ? (page - 1) * size + 1 : 0,
            to: Math.min(page * size, total),
            total,
          })}
        </Text>
        <Group>
          <Select
            aria-label={t("pageSize")}
            w={90}
            data={["10", "20", "50", "100"]}
            value={String(size)}
            disabled={loading}
            onChange={(value) => onPage(1, Number(value))}
          />
          <Pagination
            total={Math.max(1, Math.ceil(total / size))}
            value={page}
            disabled={loading}
            onChange={(value) => onPage(value)}
          />
        </Group>
      </Group>
    </Box>
  );
}
