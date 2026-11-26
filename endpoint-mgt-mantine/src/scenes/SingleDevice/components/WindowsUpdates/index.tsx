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
  ActionIcon,
  Alert,
  Button,
  Group,
  Pagination,
  Select,
  Stack,
  Tabs,
  Text,
  TextInput,
} from "@mantine/core";
import { DateTimePicker } from "@mantine/dates";
import { IconRefresh } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import type { DeviceDetails } from "../../../../services/api/singleDevice";
export default function WindowsUpdates({ device }: { device: DeviceDetails }) {
  const { t } = useTranslation();
  const [tab, setTab] = useState("available");
  const [searched, setSearched] = useState(false);
  const [size, setSize] = useState("10");
  if (device.deviceInfo?.deviceDetailsMap?.IS_AGENT_INSTALLED !== "true")
    return <Alert color="yellow">{t("updatesAgentRequired")}</Alert>;
  return (
    <Stack>
      <Tabs
        value={tab}
        onChange={(value) => {
          if (value) {
            setTab(value);
            setSearched(false);
          }
        }}
      >
        <Tabs.List>
          <Tabs.Tab value="available">{t("availableWindowsUpdates")}</Tabs.Tab>
          <Tabs.Tab value="history">{t("installationHistory")}</Tabs.Tab>
        </Tabs.List>
      </Tabs>
      <Group justify="space-between">
        <Text>
          {t(
            tab === "available"
              ? "availableWindowsUpdates"
              : "installationHistory",
          )}
        </Text>
        <ActionIcon aria-label={t("refreshWindowsUpdates")} variant="subtle">
          <IconRefresh />
        </ActionIcon>
      </Group>
      <Accordion>
        <Accordion.Item value="search">
          <Accordion.Control>{t("searchWindowsUpdates")}</Accordion.Control>
          <Accordion.Panel>
            <SimpleSearch
              onSearch={() => setSearched(true)}
              onClear={() => setSearched(false)}
            />
          </Accordion.Panel>
        </Accordion.Item>
      </Accordion>
      <Alert color="yellow">{t("contractUnavailable")}</Alert>
      <Text ta="center" c="dimmed" my="xl">
        {t(
          tab === "available"
            ? searched
              ? "noWindowsUpdatesSearch"
              : "noWindowsUpdates"
            : searched
              ? "noInstalledUpdatesSearch"
              : "noInstalledUpdates",
        )}
      </Text>
      <Group justify="flex-end">
        <Select
          aria-label={t("pageSize")}
          data={["10", "20", "50", "100"]}
          value={size}
          onChange={(value) => setSize(value ?? "10")}
          w={80}
        />
        <Pagination total={1} />
      </Group>
    </Stack>
  );
}
function SimpleSearch({
  onSearch,
  onClear,
}: {
  onSearch: () => void;
  onClear: () => void;
}) {
  const { t } = useTranslation();
  return (
    <Stack>
      <Select label={t("type")} data={["Driver", "Software"]} clearable />
      <TextInput label={t("category")} />
      <DateTimePicker type="range" label={t("deployedTime")} />
      <TextInput label={t("installationImpact")} />
      <TextInput label={t("installationRebootBehavior")} />
      <Group>
        <Button onClick={onSearch}>{t("search")}</Button>
        <Button variant="default" onClick={onClear}>
          {t("clear")}
        </Button>
      </Group>
    </Stack>
  );
}
