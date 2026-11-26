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
import { useEffect, useState } from "react";
import {
  Accordion,
  ActionIcon,
  Box,
  Button,
  Group,
  Paper,
  Select,
  TextInput,
  Tooltip,
} from "@mantine/core";
import {
  IconSearch,
  IconPlus,
  IconEraser,
  IconAdjustments,
  IconX,
} from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import {
  loadDeviceFilters,
  loadGroups,
  type DeviceFilters,
  type DeviceInfoField,
  type Group as DeviceGroup,
  type SearchCondition,
} from "../../../../services/api/devices";
import { useSession } from "../../../../contexts/SessionContext";
import { notifications } from "@mantine/notifications";
import QueryModal from "./QueryModal";
import "../../../../components/Directory/search-filter.css";
interface Tile {
  id: number;
  key: string;
  value: string;
}
export default function DevicesSearchPanel({
  loading,
  fields,
  onSearch,
}: {
  loading: boolean;
  fields: DeviceInfoField[];
  onSearch: (
    filters: Record<string, string>,
    conditions?: SearchCondition[],
  ) => void;
}) {
  const { t } = useTranslation();
  const session = useSession();
  const [advanced, setAdvanced] = useState(false);
  const [filters, setFilters] = useState<DeviceFilters>({});
  const [groups, setGroups] = useState<DeviceGroup[]>([]);
  const [tiles, setTiles] = useState<Tile[]>([]);
  const [location, setLocation] = useState("");
  const [conditions, setConditions] = useState<SearchCondition[]>([]);
  const [modal, setModal] = useState(false);
  const canGroups = session.can([["gm:admin:groups:view", "gm:groups:view"]]);
  const adminGroups = session.can(["gm:admin:groups:view"]);
  useEffect(() => {
    let cancelled = false;
    loadDeviceFilters()
      .then((value) => {
        if (!cancelled) setFilters(value);
      })
      .catch(() =>
        notifications.show({
          title: t("error"),
          message: t("devicesLoadError"),
          color: "red",
        }),
      );
    if (canGroups)
      loadGroups(adminGroups)
        .then((result) => {
          if (!cancelled) setGroups(result.list);
        })
        .catch(() =>
          notifications.show({
            title: t("error"),
            message: t("groupsLoadError"),
            color: "red",
          }),
        );
    return () => {
      cancelled = true;
    };
  }, [canGroups, adminGroups, t]);
  const criteria = [
    { key: "name", label: t("name") },
    { key: "user", label: t("owner") },
    { key: "serialNumber", label: t("serialNumber") },
    { key: "status", label: t("status") },
    { key: "type", label: t("type") },
    { key: "ownership", label: t("ownership") },
    ...(canGroups ? [{ key: "groupId", label: t("group") }] : []),
    ...fields.map((field) => ({
      key: field.definedValue,
      label: t(field.displayValue, { defaultValue: field.displayValue }),
    })),
  ];
  const flatten = (
    list: DeviceGroup[],
    depth = 0,
  ): { value: string; label: string }[] =>
    list.flatMap((group) => [
      { value: String(group.id), label: "　".repeat(depth) + group.name },
      ...flatten(group.children ?? [], depth + 1),
    ]);
  const choices: Record<string, { value: string; label: string }[]> = {
    status: [
      { value: "ALL", label: t("all") },
      ...(filters.statuses ?? [])
        .filter((status) => status !== "DELETED")
        .map((status) => ({
          value: status,
          label: t("status_" + status, { defaultValue: status }),
        })),
    ],
    type: [
      { value: "ALL", label: t("all") },
      ...(
        filters.types ??
        filters.deviceTypes ??
        session.config.deviceTypes.map((type) => type.toLowerCase())
      ).map((value) => ({ value, label: value })),
    ],
    ownership: [
      { value: "ALL", label: t("all") },
      { value: "COPE", label: t("corporate") },
      { value: "BYOD", label: t("personal") },
    ],
    groupId: flatten(groups),
  };
  function updateTile(id: number, patch: Partial<Tile>) {
    setTiles((previous) =>
      previous.map((tile) => (tile.id === id ? { ...tile, ...patch } : tile)),
    );
  }
  function clear() {
    setTiles([]);
    setLocation("");
    setConditions([]);
    onSearch({});
  }
  function search() {
    if (advanced) {
      const valid = conditions.filter(
        (row) => row.key && row.operator && row.value,
      );
      if (location && !valid.length) {
        notifications.show({
          title: t("error"),
          message: t("contractUnavailable"),
          color: "yellow",
        });
        return;
      }
      onSearch(
        {},
        valid.map((row) => ({ ...row, ...(location ? { location } : {}) })),
      );
      return;
    }
    const entries = tiles.filter((tile) => tile.key && tile.value);
    if (
      entries.some((tile) =>
        fields.some((field) => field.definedValue === tile.key),
      )
    ) {
      notifications.show({
        title: t("error"),
        message: t("contractUnavailable"),
        color: "yellow",
      });
      return;
    }
    onSearch(Object.fromEntries(entries.map((tile) => [tile.key, tile.value])));
  }
  return (
    <Paper bg="#fafafa" radius="md" mb="md">
      <Accordion
        variant="filled"
        chevron={null}
        styles={{
          root: { background: "#FAFAFA" },
          item: { background: "#FAFAFA", border: 0 },
          control: { background: "#FAFAFA" },
          panel: { background: "#FAFAFA" },
          content: { background: "#FAFAFA" },
        }}
      >
        <Accordion.Item value="search">
          <Accordion.Control icon={<IconSearch size={15} />}>
            {t(advanced ? "advancedSearch" : "searchDevices")}
          </Accordion.Control>
          <Accordion.Panel>
            <Group justify="space-between" align="start">
              <Group align="start" style={{ flex: 1 }}>
                {advanced ? (
                  <>
                    <TextInput
                      aria-label={t("location")}
                      placeholder={t("location")}
                      value={location}
                      onChange={(event) =>
                        setLocation(event.currentTarget.value)
                      }
                    />
                    <Button variant="default" onClick={() => setModal(true)}>
                      {t("setParameters")}
                    </Button>
                  </>
                ) : (
                  <>
                    {tiles.map((tile) => (
                      <Paper key={tile.id} className="entgra-filter-tile">
                        <Group gap={3} wrap="nowrap">
                          <Select
                            variant="unstyled"
                            size="sm"
                            w={140}
                            aria-label={t("criterion")}
                            autoFocus={!tile.key}
                            defaultDropdownOpened={!tile.key}
                            placeholder={t("pleaseSelect")}
                            value={tile.key || null}
                            data={criteria
                              .filter(
                                (item) =>
                                  item.key === tile.key ||
                                  !tiles.some(
                                    (other) => other.key === item.key,
                                  ),
                              )
                              .map((item) => ({
                                value: item.key,
                                label: item.label,
                              }))}
                            onChange={(value) =>
                              updateTile(tile.id, {
                                key: value ?? "",
                                value: "",
                              })
                            }
                          />
                          {tile.key &&
                            (choices[tile.key] ? (
                              <Select
                                aria-label={
                                  criteria.find((item) => item.key === tile.key)
                                    ?.label
                                }
                                variant="unstyled"
                                size="sm"
                                w={170}
                                searchable
                                placeholder={t("pleaseSelect")}
                                data={choices[tile.key]}
                                value={tile.value || null}
                                onChange={(value) =>
                                  updateTile(tile.id, { value: value ?? "" })
                                }
                              />
                            ) : (
                              <TextInput
                                variant="unstyled"
                                size="sm"
                                w={190}
                                autoFocus
                                aria-label={
                                  criteria.find((item) => item.key === tile.key)
                                    ?.label
                                }
                                placeholder={
                                  tile.key === "name"
                                    ? t("inputDeviceName")
                                    : criteria.find(
                                        (item) => item.key === tile.key,
                                      )?.label
                                }
                                value={tile.value}
                                onChange={(event) =>
                                  updateTile(tile.id, {
                                    value: event.currentTarget.value,
                                  })
                                }
                                onKeyDown={(event) => {
                                  if (event.key === "Enter") search();
                                }}
                              />
                            ))}
                          <ActionIcon
                            variant="subtle"
                            aria-label={t("removeCriterion")}
                            onClick={() => {
                              const next = tiles.filter(
                                (item) => item.id !== tile.id,
                              );
                              setTiles(next);
                              if (!next.length) onSearch({});
                            }}
                          >
                            <IconX size={14} />
                          </ActionIcon>
                        </Group>
                      </Paper>
                    ))}
                    <Tooltip label={t("addSearchTag")}>
                      <ActionIcon
                        aria-label={t("addCriterion")}
                        className="entgra-filter-action entgra-filter-dashed"
                        variant="default"
                        size="lg"
                        disabled={tiles.length >= criteria.length || loading}
                        onClick={() =>
                          setTiles((previous) => [
                            ...previous,
                            { id: Date.now(), key: "", value: "" },
                          ])
                        }
                      >
                        <IconPlus />
                      </ActionIcon>
                    </Tooltip>
                  </>
                )}
                <Tooltip label={t("search")}>
                  <ActionIcon
                    className="entgra-filter-action"
                    aria-label={t("search")}
                    size="lg"
                    disabled={
                      loading || (!advanced && !tiles.some((tile) => tile.key))
                    }
                    onClick={search}
                  >
                    <IconSearch size={20} />
                  </ActionIcon>
                </Tooltip>
              </Group>
              <Group gap={5}>
                <Tooltip label={t("clearSearch")}>
                  <ActionIcon
                    aria-label={t("clearSearch")}
                    color="red"
                    size="lg"
                    className="entgra-filter-action entgra-filter-dashed"
                    variant="outline"
                    onClick={clear}
                    disabled={loading}
                  >
                    <IconEraser />
                  </ActionIcon>
                </Tooltip>
                <Tooltip label={t(advanced ? "close" : "advancedSearch")}>
                  <ActionIcon
                    aria-label={t(advanced ? "close" : "advancedSearch")}
                    size="lg"
                    onClick={() => setAdvanced((value) => !value)}
                  >
                    {advanced ? <IconX /> : <IconAdjustments />}
                  </ActionIcon>
                </Tooltip>
              </Group>
            </Group>
          </Accordion.Panel>
        </Accordion.Item>
      </Accordion>
      {modal && (
        <Box>
          <QueryModal
            initial={conditions}
            fields={fields}
            onClose={() => setModal(false)}
            onConfirm={(rows) => {
              setConditions(rows);
              setModal(false);
            }}
          />
        </Box>
      )}
    </Paper>
  );
}
