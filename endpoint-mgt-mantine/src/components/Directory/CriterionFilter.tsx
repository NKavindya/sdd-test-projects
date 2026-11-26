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
import { useRef, useState } from "react";
import {
  ActionIcon,
  Autocomplete,
  Box,
  Group,
  Paper,
  Select,
  TextInput,
  Tooltip,
} from "@mantine/core";
import { IconSearch, IconPlus, IconEraser, IconX } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import SearchPanel from "./SearchPanel";
export interface Criterion {
  key: string;
  label: string;
  placeholder?: string;
  options?: { value: string; label: string }[];
  suggestions?: string[];
  onLookup?: (value: string) => void;
}
interface Tile {
  id: number;
  key: string;
  value: string;
}
export default function CriterionFilter({
  title,
  criteria,
  loading = false,
  onSearch,
}: {
  title: string;
  criteria: Criterion[];
  loading?: boolean;
  onSearch: (filters: Record<string, string>) => void;
}) {
  const { t } = useTranslation();
  const sequence = useRef(0);
  const [tiles, setTiles] = useState<Tile[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [openId, setOpenId] = useState<number>();
  const change = (id: number, patch: Partial<Tile>) =>
    setTiles((old) =>
      old.map((tile) => (tile.id === id ? { ...tile, ...patch } : tile)),
    );
  function search() {
    const next: Record<string, string> = {};
    tiles.forEach((tile) => {
      if (!tile.key) next[tile.id + "key"] = t("filterRequired");
      else if (!tile.value) next[tile.id + "value"] = t("valueRequired");
    });
    setErrors(next);
    if (!Object.keys(next).length)
      onSearch(
        Object.fromEntries(
          tiles
            .filter((tile) => tile.value !== "All")
            .map((tile) => [tile.key, tile.value]),
        ),
      );
  }
  return (
    <SearchPanel title={title}>
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          search();
        }}
      >
        <Box className="entgra-filter-row">
          <Box className="entgra-filter-main">
            {tiles.map((tile) => {
              const criterion = criteria.find((item) => item.key === tile.key);
              const input = {
                variant: "unstyled" as const,
                size: "sm" as const,
                w: 180,
                autoFocus: true,
                "aria-label": criterion ? t(criterion.label) : t("value"),
                placeholder: t(criterion?.placeholder ?? "value"),
                value: tile.value,
                error: errors[tile.id + "value"],
              };
              return (
                <Paper key={tile.id} className="entgra-filter-tile">
                  <Group gap={3} wrap="nowrap">
                    <Select
                      variant="unstyled"
                      size="sm"
                      w={165}
                      aria-label={t("filter")}
                      autoFocus={!tile.key}
                      data={criteria
                        .filter(
                          (item) =>
                            item.key === tile.key ||
                            !tiles.some((other) => other.key === item.key),
                        )
                        .map((item) => ({
                          value: item.key,
                          label: t(item.label),
                        }))}
                      value={tile.key || null}
                      dropdownOpened={openId === tile.id}
                      onDropdownOpen={() => setOpenId(tile.id)}
                      onDropdownClose={() => setOpenId(undefined)}
                      onChange={(key) => {
                        change(tile.id, { key: key ?? "", value: "" });
                        setOpenId(undefined);
                      }}
                      error={errors[tile.id + "key"]}
                    />
                    {criterion &&
                      (criterion.options ? (
                        <Select
                          {...input}
                          value={tile.value || null}
                          data={criterion.options.map((option) => ({
                            value: option.value,
                            label: t(option.label),
                          }))}
                          onChange={(value) =>
                            change(tile.id, { value: value ?? "" })
                          }
                        />
                      ) : criterion.onLookup ? (
                        <Autocomplete
                          {...input}
                          filter={({ options }) => options}
                          data={criterion.suggestions ?? []}
                          onFocus={() => criterion.onLookup?.("")}
                          onChange={(value) => {
                            change(tile.id, { value });
                            criterion.onLookup?.(value);
                          }}
                        />
                      ) : (
                        <TextInput
                          {...input}
                          onChange={(event) =>
                            change(tile.id, {
                              value: event.currentTarget.value,
                            })
                          }
                        />
                      ))}
                    <ActionIcon
                      variant="subtle"
                      aria-label={t("removeFilter")}
                      mr={7}
                      onClick={() => {
                        const next = tiles.filter(
                          (other) => other.id !== tile.id,
                        );
                        setTiles(next);
                        if (!next.length) onSearch({});
                      }}
                    >
                      <IconX size={16} />
                    </ActionIcon>
                  </Group>
                </Paper>
              );
            })}
            <Tooltip label={t("addSearchTag")}>
              <ActionIcon
                className="entgra-filter-action entgra-filter-dashed"
                variant="default"
                aria-label={t("addSearchTag")}
                disabled={loading || tiles.length >= criteria.length}
                onClick={() => {
                  const id = ++sequence.current;
                  setTiles((old) => [...old, { id, key: "", value: "" }]);
                  setOpenId(id);
                }}
              >
                <IconPlus size={20} />
              </ActionIcon>
            </Tooltip>
            <Tooltip label={t("search")}>
              <ActionIcon
                type="submit"
                className="entgra-filter-action"
                variant="filled"
                aria-label={t("search")}
                disabled={!tiles.some((tile) => tile.key) || loading}
              >
                <IconSearch size={20} />
              </ActionIcon>
            </Tooltip>
          </Box>
          <Box className="entgra-filter-clear">
            <Tooltip label={t("clearSearchTags")}>
              <ActionIcon
                className="entgra-filter-action entgra-filter-dashed"
                variant="outline"
                color="red"
                radius={10}
                aria-label={t("clearSearchTags")}
                disabled={!tiles.length || loading}
                onClick={() => {
                  setTiles([]);
                  setErrors({});
                  onSearch({});
                }}
              >
                <IconEraser size={20} />
              </ActionIcon>
            </Tooltip>
          </Box>
        </Box>
      </form>
    </SearchPanel>
  );
}
