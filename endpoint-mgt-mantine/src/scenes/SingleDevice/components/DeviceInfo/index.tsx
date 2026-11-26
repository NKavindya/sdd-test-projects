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
import { useCallback, useState } from "react";
import {
  Alert,
  Anchor,
  Button,
  Group,
  Menu,
  Modal,
  Paper,
  SegmentedControl,
  Stack,
  Table,
  Text,
  Title,
  Code,
} from "@mantine/core";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { notifications } from "@mantine/notifications";
import { useSession } from "../../../../contexts/SessionContext";
import {
  getDeviceInformation,
  getDeviceLocation,
  changeDeviceStatus,
  type DeviceDetails,
} from "../../../../services/api/singleDevice";
import { useAsyncResource } from "../../../../hooks/useAsyncResource";
import { actionFailure } from "../../../../services/utils/errors";
import GeoMap from "../../../../components/GeoMap";
import ResourceCards from "./ResourceCards";
export default function DeviceInfo({
  device,
  onReload,
}: {
  device: DeviceDetails;
  onReload: () => void;
}) {
  const { t } = useTranslation();
  const session = useSession();
  const info = useAsyncResource(
    useCallback(
      (signal) =>
        getDeviceInformation(device.type, device.deviceIdentifier, signal),
      [device.type, device.deviceIdentifier],
    ),
  );
  const location = useAsyncResource(
    useCallback(
      (signal) =>
        getDeviceLocation(device.type, device.deviceIdentifier, signal),
      [device.type, device.deviceIdentifier],
    ),
  );
  const [details, setDetails] = useState(false);
  const [format, setFormat] = useState("formatted");
  const [nextStatus, setNextStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [report, setReport] = useState("");
  const status = device.enrolmentInfo.status;
  const record = info.value ?? device.deviceInfo ?? {};
  function analytics(name: string, path: string) {
    if (session.config.analyticEnabledDomains.includes(session.domain))
      window.open(
        "/endpoint-mgt/analytics/device-connectivity/" + path,
        "_blank",
        "noopener,noreferrer",
      );
    else setReport(name);
  }
  async function update() {
    setBusy(true);
    try {
      await changeDeviceStatus(
        device.type,
        device.deviceIdentifier,
        nextStatus,
      );
      notifications.show({
        title: t("success"),
        message: t("statusChanged", { status: nextStatus }),
        color: "green",
      });
      setNextStatus("");
      onReload();
    } catch (error) {
      notifications.show({
        title: t("error"),
        ...actionFailure(error, t("statusChangeError")),
      });
    } finally {
      setBusy(false);
    }
  }
  const statusColors: Record<string, string> = {
    ACTIVE: "#7cb304",
    INACTIVE: "#FFA717",
    REMOVED: "#eb4d4b",
    DISENROLLMENT_REQUESTED: "#eb4d4b",
    UNREACHABLE: "#8c8c8c",
    CREATED: "#8fc4ff",
    SUSPENDED: "#fa8c16",
  };
  const rows = [
    ["agentVersion", record.agentVersion],
    ["vendor", record.vendor],
    ["deviceModel", record.deviceModel ?? record.model],
    ["serialNumber", record.serialNumber ?? record.serial],
  ].filter(([, value]) => value !== undefined);
  return (
    <Stack>
      {!!info.error && <Alert color="red">{t("deviceDetailsError")}</Alert>}
      <Group align="start">
        <Paper
          p="md"
          w={160}
          mih={90}
          bg={statusColors[status] ?? "#8c8c8c"}
          c="white"
        >
          <Text>{t("status")}</Text>
          <Group justify="space-between">
            <Title order={3}>
              {t("status_" + status, { defaultValue: status })}
            </Title>
            {session.can(["dm:devices:status:change"]) &&
              ["ACTIVE", "INACTIVE", "UNREACHABLE", "SUSPENDED"].includes(
                status,
              ) && (
                <Menu>
                  <Menu.Target>
                    <Button
                      aria-label={t("changeDeviceStatus")}
                      variant="white"
                      size="xs"
                    >
                      ⌄
                    </Button>
                  </Menu.Target>
                  <Menu.Dropdown>
                    {[
                      "ACTIVE",
                      "INACTIVE",
                      "UNREACHABLE",
                      "SUSPENDED",
                    ].includes(status) && (
                      <Menu.Item
                        onClick={() =>
                          setNextStatus(
                            status === "SUSPENDED" ? "ACTIVE" : "SUSPENDED",
                          )
                        }
                      >
                        {t(
                          status === "SUSPENDED"
                            ? "changeActive"
                            : "changeSuspended",
                        )}
                      </Menu.Item>
                    )}
                    {["INACTIVE", "UNREACHABLE"].includes(status) && (
                      <Menu.Item
                        onClick={() =>
                          analytics(
                            t("signalOvertimeDevice"),
                            "signal-strength-by-device?deviceId=" +
                              encodeURIComponent(device.deviceIdentifier) +
                              (typeof record.connectionType === "string"
                                ? "&connectionType=" +
                                  encodeURIComponent(record.connectionType)
                                : ""),
                          )
                        }
                      >
                        {t("signalOvertimeDevice")}
                      </Menu.Item>
                    )}
                  </Menu.Dropdown>
                </Menu>
              )}
          </Group>
        </Paper>
        <ResourceCards record={record} windows={device.type === "windows"} />
      </Group>
      <Paper p="lg" withBorder>
        <Group justify="space-between">
          <Title order={4}>{t("deviceDetails")}</Title>
          <Button variant="subtle" onClick={() => setDetails(true)}>
            {t("viewAll")}
          </Button>
        </Group>
        <Table>
          <Table.Tbody>
            {rows.map(([label, value]) => (
              <Table.Tr key={String(label)}>
                <Table.Th>{t(String(label))}</Table.Th>
                <Table.Td>{String(value)}</Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      </Paper>
      {location.value && Number.isFinite(location.value.latitude) && (
        <Paper p="lg" withBorder>
          <Group justify="space-between" mb="sm">
            <Title order={4}>{t("deviceLocation")}</Title>
            <Anchor
              component={Link}
              to={`/geo/history/${device.type}/${encodeURIComponent(device.deviceIdentifier)}`}
            >
              {t("locationHistory")}
            </Anchor>
          </Group>
          <GeoMap
            markerStatus={device.enrolmentInfo.status}
            paths={[
              [
                [
                  location.value.latitude,
                  location.value.longitude,
                  location.value.updatedTime,
                ],
              ],
            ]}
          />
        </Paper>
      )}
      <Modal
        opened={details}
        onClose={() => setDetails(false)}
        title={t("deviceDetails")}
        size="lg"
      >
        <SegmentedControl
          value={format}
          onChange={setFormat}
          data={[
            { value: "formatted", label: t("formatted") },
            { value: "raw", label: t("raw") },
          ]}
        />
        {format === "raw" ? (
          <Code block mt="md">
            {JSON.stringify(record, null, 2)}
          </Code>
        ) : (
          <Table mt="md">
            <Table.Tbody>
              {Object.entries(record).map(([key, value]) => (
                <Table.Tr key={key}>
                  <Table.Th>{t(key, { defaultValue: key })}</Table.Th>
                  <Table.Td>
                    {key === "batteryLevel"
                      ? String(value) + " %"
                      : [
                            "internalTotalMemory",
                            "internalAvailableMemory",
                            "externalTotalMemory",
                            "externalAvailableMemory",
                            "totalRAMMemory",
                            "availableRAMMemory",
                          ].includes(key) && value === 0
                        ? "0 GB"
                        : typeof value === "object"
                          ? JSON.stringify(value)
                          : String(value)}
                  </Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        )}
      </Modal>
      <Modal
        opened={!!nextStatus}
        onClose={() => setNextStatus("")}
        title={t("confirmStatusChange")}
        centered
      >
        <Stack>
          <Text>
            {t("confirmStatusQuestion", {
              status: t("status_" + nextStatus, { defaultValue: nextStatus }),
            })}
          </Text>
          <Group justify="flex-end">
            <Button variant="default" onClick={() => setNextStatus("")}>
              {t("cancel")}
            </Button>
            <Button
              loading={busy}
              onClick={() => {
                void update();
              }}
            >
              {t("ok")}
            </Button>
          </Group>
        </Stack>
      </Modal>
      <Modal
        opened={!!report}
        onClose={() => setReport("")}
        title={t("analytics")}
      >
        <Alert color="yellow">{t("analyticsDisabled", { name: report })}</Alert>
      </Modal>
    </Stack>
  );
}
