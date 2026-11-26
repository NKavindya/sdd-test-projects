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
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Button,
  Group,
  Loader,
  Popover,
  SimpleGrid,
  Stack,
  Switch,
  Table,
  Text,
} from "@mantine/core";
import { IconGripVertical } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { useAsyncResource } from "../../../hooks/useAsyncResource";
import { deviceInfoCatalogue } from "../../../services/api/deviceInfoCatalogue";
import {
  selectedDeviceInfo,
  moveDeviceInfo,
  type DeviceInfoItem,
} from "../../../services/platform/deviceList";
import {
  mergeConfiguration,
  type ConfigurationEntry,
} from "../../../services/platform/configuration";
import { directoryFailure } from "../../../components/Directory/feedback";
export default function DeviceListConfiguration({
  entries,
  busy,
  saveFull,
}: {
  entries: ConfigurationEntry[];
  busy: boolean;
  saveFull: (
    values: ConfigurationEntry[],
    success: string,
    error: string,
  ) => Promise<boolean>;
}) {
  const { t } = useTranslation();
  const initialEntries = useRef(entries);
  const resource = useAsyncResource(
    useCallback((signal: AbortSignal) => deviceInfoCatalogue(signal), []),
  );
  const [selected, setSelected] = useState<DeviceInfoItem[]>([]);
  const [switches, setSwitches] = useState<Record<string, boolean>>({});
  const [confirm, setConfirm] = useState(false);
  const dragged = useRef<number | null>(null);
  useEffect(() => {
    if (resource.value) {
      const catalogue =
        resource.value.deviceInfoConfigurations?.deviceInfoItems ?? [];
      const selected = selectedDeviceInfo(initialEntries.current, catalogue);
      setSelected(selected);
      setSwitches(
        Object.fromEntries(
          catalogue.map((item) => [
            item.definedValue,
            selected.some((x) => x.definedValue === item.definedValue),
          ]),
        ),
      );
    }
    if (resource.error) directoryFailure(resource.error, "pcUiConfigLoadError");
  }, [resource.value, resource.error]);
  const reset = async () => {
    setConfirm(false);
    if (
      await saveFull(
        entries.filter((e) => e.name !== "deviceInfoItems"),
        "pcFtpSaved",
        "pcFtpSaveError",
      )
    )
      setSelected((items) => items.filter((item) => item.type === "default"));
  };
  if (resource.loading) return <Loader />;
  const catalogue =
    resource.value?.deviceInfoConfigurations?.deviceInfoItems ?? [];
  return (
    <Stack>
      <SimpleGrid cols={{ base: 1, md: 2 }}>
        <Table withTableBorder>
          <Table.Thead>
            <Table.Tr>
              <Table.Th>{t("pcDeviceInfoField")}</Table.Th>
              <Table.Th>{t("pcEnableDisable")}</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {catalogue.map((item, index) => (
              <Table.Tr key={item.definedValue}>
                <Table.Td>{t(item.displayValue)}</Table.Td>
                <Table.Td>
                  <Switch
                    aria-label={t(item.displayValue)}
                    checked={switches[item.definedValue] ?? false}
                    onChange={(e) => {
                      const on = e.currentTarget.checked;
                      setSwitches((s) => ({ ...s, [item.definedValue]: on }));
                      setSelected((old) =>
                        on
                          ? old.some(
                              (x) => x.definedValue === item.definedValue,
                            )
                            ? old
                            : [...old, { ...item, index: index + 1 }]
                          : old.filter(
                              (x) => x.definedValue !== item.definedValue,
                            ),
                      );
                    }}
                  />
                </Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
        <Table withTableBorder>
          <Table.Thead>
            <Table.Tr>
              <Table.Th>{t("pcSort")}</Table.Th>
              <Table.Th>{t("pcSelectedDeviceInfoField")}</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {selected.map((item, index) => (
              <Table.Tr
                key={item.definedValue}
                draggable
                onDragStart={() => {
                  dragged.current = index;
                }}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  if (dragged.current !== null)
                    setSelected((old) =>
                      moveDeviceInfo(old, dragged.current!, index),
                    );
                  dragged.current = null;
                }}
              >
                <Table.Td>
                  <IconGripVertical size={16} />
                </Table.Td>
                <Table.Td>{t(item.displayValue)}</Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      </SimpleGrid>
      <Group justify="end">
        <Popover opened={confirm} onChange={setConfirm} withArrow>
          <Popover.Target>
            <Button variant="default" onClick={() => setConfirm((v) => !v)}>
              {t("pcResetDefaults")}
            </Button>
          </Popover.Target>
          <Popover.Dropdown>
            <Stack>
              <Text size="sm">{t("pcResetDeviceListConfirm")}</Text>
              <Group justify="end">
                <Button variant="default" onClick={() => setConfirm(false)}>
                  {t("no")}
                </Button>
                <Button onClick={() => void reset()}>{t("yes")}</Button>
              </Group>
            </Stack>
          </Popover.Dropdown>
        </Popover>
        <Button
          loading={busy}
          onClick={() =>
            void saveFull(
              mergeConfiguration(entries, {
                deviceInfoItems: JSON.stringify(selected),
              }),
              "pcFtpSaved",
              "pcFtpSaveError",
            )
          }
        >
          {t("save")}
        </Button>
      </Group>
    </Stack>
  );
}
