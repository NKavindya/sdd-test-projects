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
  Button,
  Group,
  Select,
  SimpleGrid,
  Stack,
  TextInput,
} from "@mantine/core";
import { useTranslation } from "react-i18next";
import type { DeviceFilters } from "../../../services/api/devices";
import type { ConnectivityFilters } from "../../../services/analytics/connectivity";
import { findDeviceNames } from "../../../services/api/analytics";
import { directoryFailure } from "../../../components/Directory/feedback";
export default function ConnectivitySearch({
  view,
  options,
  initial,
  onSearch,
}: {
  view: string;
  options?: DeviceFilters;
  initial: ConnectivityFilters;
  onSearch: (v: ConnectivityFilters) => void;
}) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState<Record<string, string>>(() =>
    Object.fromEntries(Object.entries(initial).map(([k, v]) => [k, String(v)])),
  );
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const select = (
    key: string,
    label: string,
    data: string[],
    fallback = "All",
  ) => (
    <Select
      key={key}
      label={t(label)}
      data={Array.from(
        new Set([
          fallback,
          ...data,
          ...(draft[key] && draft[key] !== fallback ? [draft[key]] : []),
        ]),
      )}
      value={draft[key] ?? fallback}
      clearable
      searchable
      onChange={(v) => setDraft((old) => ({ ...old, [key]: v ?? fallback }))}
    />
  );
  return (
    <Accordion variant="contained">
      <Accordion.Item value="search">
        <Accordion.Control>{t("searchDevices")}</Accordion.Control>
        <Accordion.Panel>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setBusy(true);
              try {
                const names = name ? await findDeviceNames(name) : [];
                if (name && !names.length) {
                  directoryFailure(undefined, "analyticsNameNotFound");
                  return;
                }
                onSearch({
                  ...draft,
                  deviceName: names.length ? names : "All",
                });
              } catch (e) {
                directoryFailure(e, "analyticsFiltersError");
              } finally {
                setBusy(false);
              }
            }}
          >
            <Stack>
              <SimpleGrid cols={{ base: 1, sm: 2, xl: 3 }}>
                {view === "" ? (
                  select(
                    "connectionType",
                    "connectionType",
                    ["MOBILE", "WIFI"],
                    "MOBILE",
                  )
                ) : (
                  <>
                    <TextInput
                      label={t("name")}
                      value={name}
                      onChange={(e) => setName(e.currentTarget.value)}
                    />
                    {select("status", "status", options?.statuses ?? [])}
                    {select(
                      "deviceType",
                      "deviceType",
                      options?.types ?? options?.deviceTypes ?? [],
                    )}
                    {view !== "sim-change" &&
                      select("operator", "analyticsOperator", [])}
                    {select("agentVersion", "agentVersion", [])}
                    {(view === "mobile-connectivity" ||
                      view === "wifi-connectivity") &&
                      select(
                        "threshold",
                        "analyticsSignalThreshold",
                        [
                          "-100",
                          "-90",
                          "-80",
                          "-70",
                          "-60",
                          "-50",
                          "-40",
                          "-30",
                        ],
                        "-110",
                      )}
                    {view === "signal-strength" &&
                      select(
                        "connectionType",
                        "connectionType",
                        ["MOBILE", "WIFI"],
                        "MOBILE",
                      )}
                  </>
                )}
              </SimpleGrid>

              <Group justify="end">
                <Button type="submit" loading={busy}>
                  {t("search")}
                </Button>
              </Group>
            </Stack>
          </form>
        </Accordion.Panel>
      </Accordion.Item>
    </Accordion>
  );
}
