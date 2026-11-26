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
import { useDebouncedValue } from "@mantine/hooks";
import {
  Alert,
  MultiSelect,
  Radio,
  Select,
  Stack,
  TagsInput,
} from "@mantine/core";
import { useTranslation } from "react-i18next";
import { atPath, record } from "../../../../services/policies/engine";
import {
  invokeWidget,
  UnmappedWidgetEndpoint,
} from "../../../../services/policies/runtimeTransport";
import { useAsyncResource } from "../../../../hooks/useAsyncResource";
import type { WidgetProps } from "./Widget";
export default function PolicySelect({
  item,
  disabled,
  error,
  onChange,
}: WidgetProps) {
  const { t } = useTranslation();
  const config =
    item.select ?? item.searchInput ?? item.packageSearchInput ?? {};
  const searchMode = !!(item.searchInput || item.packageSearchInput);
  const [search, setSearch] = useState("");
  const [criterion, setCriterion] = useState(
    item.packageSearchInput ? "packageName" : "appName",
  );
  const [keyword] = useDebouncedValue(
    search,
    item.packageSearchInput ? 500 : 800,
  );
  const url = config.apiUrl ?? config.url;
  const resource = useAsyncResource(
    useCallback(
      async (signal: AbortSignal) => {
        if (!url || config.options || (searchMode && !keyword)) return [];
        const result = await invokeWidget<unknown>(url, {
          params: searchMode ? { [criterion]: keyword } : undefined,
          signal,
        });
        const found = searchMode
          ? record(result)[config.iteratorKeyValue ?? ""]
          : atPath(result, config.arrayPath);
        return Array.isArray(found) ? found : [];
      },
      [
        url,
        config.options,
        searchMode,
        keyword,
        criterion,
        config.iteratorKeyValue,
        config.arrayPath,
      ],
    ),
  );
  const loadedOptions =
    config.options?.map((option) => ({
      value: String(option.definedValue),
      label: t(option.displayingValue),
    })) ??
    resource.value
      ?.map((row) => ({
        value: String(
          record(row)[config.defineValueKey ?? "packageName"] ?? "",
        ),
        label: String(
          record(row)[config.displayValueKey ?? "appName"] ??
            record(row).packageName ??
            "",
        ),
      }))
      .filter(
        (option, index, array) =>
          option.value &&
          array.findIndex((o) => o.value === option.value) === index,
      ) ??
    [];
  const stored = record(item.value);
  const currentPackage = String(stored.packageName ?? "");
  const savedValues = searchMode
    ? currentPackage
      ? [
          {
            value: currentPackage,
            label: String(stored.appName ?? currentPackage),
          },
        ]
      : []
    : Array.isArray(item.value)
      ? item.value.map((value) => ({
          value: String(value),
          label: String(value),
        }))
      : item.value !== undefined && item.value !== null && item.value !== ""
        ? [{ value: String(item.value), label: String(item.value) }]
        : [];
  const options = [
    ...loadedOptions,
    ...savedValues.filter(
      (saved) => !loadedOptions.some((option) => option.value === saved.value),
    ),
  ];
  const label = t(item.label ?? item.name ?? item.key);
  const convert = (value: string | null) =>
    config.valueType === "Integer" && value !== null
      ? parseInt(value, 10)
      : value;
  let field;
  if (config.mode === "tags")
    field = (
      <TagsInput
        aria-label={label}
        value={Array.isArray(item.value) ? item.value.map(String) : []}
        data={options}
        onChange={(values) => onChange(values.map(convert))}
        disabled={disabled}
        error={error ? t(error) : undefined}
      />
    );
  else if (config.mode === "multiple")
    field = (
      <MultiSelect
        aria-label={label}
        searchable
        data={options}
        value={Array.isArray(item.value) ? item.value.map(String) : []}
        onChange={(values) => onChange(values.map(convert))}
        disabled={disabled}
        error={error ? t(error) : undefined}
      />
    );
  else
    field = (
      <Select
        aria-label={label}
        searchable
        data={options}
        value={
          searchMode
            ? String(
                record(item.value)[config.defineValueKey ?? "packageName"] ??
                  "",
              )
            : item.value === undefined || item.value === null
              ? null
              : String(item.value)
        }
        searchValue={search}
        onSearchChange={setSearch}
        onChange={(value) => {
          if (searchMode) {
            const row = resource.value?.find(
              (r) =>
                String(record(r)[config.defineValueKey ?? "packageName"]) ===
                value,
            );
            onChange(
              item.packageSearchInput
                ? { packageName: record(row).packageName ?? value }
                : {
                    appName:
                      record(row).appName ??
                      record(row)[config.displayValueKey ?? "appName"] ??
                      "",
                    packageName: record(row).packageName ?? value,
                  },
            );
          } else onChange(convert(value));
        }}
        disabled={disabled}
        error={error ? t(error) : undefined}
        nothingFoundMessage={
          resource.loading
            ? t("loading")
            : item.packageSearchInput
              ? t("packageNotFound")
              : t("noData")
        }
      />
    );
  return (
    <Stack gap="xs">
      {searchMode && !item.packageSearchInput && (
        <Radio.Group value={criterion} onChange={setCriterion}>
          <Radio value="appName" label={t("appName")} disabled={disabled} />
          <Radio
            value="packageName"
            label={t("packageName")}
            disabled={disabled}
          />
        </Radio.Group>
      )}
      {!!resource.error && (
        <Alert color="yellow">
          {t(
            resource.error instanceof UnmappedWidgetEndpoint
              ? "unmappedWidgetEndpoint"
              : "loadError",
          )}
        </Alert>
      )}
      {field}
    </Stack>
  );
}
