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
  Button,
  Checkbox,
  Group,
  Loader,
  Pagination,
  Paper,
  SimpleGrid,
  Stack,
  Text,
  TextInput,
} from "@mantine/core";
import { useTranslation } from "react-i18next";
import { record } from "../../../../services/policies/engine";
import {
  invokeWidget,
  UnmappedWidgetEndpoint,
} from "../../../../services/policies/runtimeTransport";
import { useAsyncResource } from "../../../../hooks/useAsyncResource";
import type { WidgetProps } from "./Widget";
const identity = (value: unknown) =>
  String(record(value).id ?? record(value).index ?? "");
function countIsComplete(
  value: Record<string, unknown> | undefined,
  length: number,
) {
  return Number(record(value?.pagination).count ?? length) <= length;
}
export default function ApiTable({
  item,
  disabled,
  deviceType,
  error,
  onChange,
}: WidgetProps) {
  const { t } = useTranslation();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [hadStoredSelection] = useState(
    Array.isArray(item.value) && item.value.length > 0,
  );
  const cfg = item.apiTable;
  const limit = 10;
  const result = useAsyncResource(
    useCallback(
      async (signal: AbortSignal) => {
        if (!cfg?.url) return {};
        return invokeWidget<Record<string, unknown>>(cfg.url, {
          method: "POST",
          data: {
            ...record(JSON.parse(cfg.payload ?? "{}")),
            offset: (page - 1) * limit,
            limit,
            deviceType,
          },
          signal,
        });
      },
      [cfg?.url, cfg?.payload, page, deviceType],
    ),
  );
  const raw = result.value?.[cfg?.mainAttribute ?? ""];
  const apps = Array.isArray(raw) ? raw : [];
  const selected = Array.isArray(item.value) ? item.value : [];
  const inventory = useAsyncResource(
    useCallback(
      async (signal: AbortSignal) => {
        if (!hadStoredSelection || !cfg?.url) return null;
        const ids: string[] = [];
        let offset = 0;
        let total = Infinity;
        while (offset < total) {
          const response = await invokeWidget<Record<string, unknown>>(
            cfg.url,
            {
              method: "POST",
              data: {
                ...record(JSON.parse(cfg.payload ?? "{}")),
                offset,
                limit,
                deviceType,
              },
              signal,
            },
          );
          const raw = response[cfg.mainAttribute ?? ""];
          const entries = Array.isArray(raw) ? raw : [];
          ids.push(...entries.map(identity));
          total = Number(record(response.pagination).count ?? entries.length);
          if (!entries.length) break;
          offset += limit;
        }
        return ids;
      },
      [
        hadStoredSelection,
        cfg?.url,
        cfg?.payload,
        cfg?.mainAttribute,
        deviceType,
      ],
    ),
  );
  const available = new Set(inventory.value ?? apps.map(identity));
  const missing = (
    hadStoredSelection
      ? !!inventory.value
      : countIsComplete(result.value, apps.length)
  )
    ? selected.filter((app) => !available.has(identity(app)))
    : [];
  const filtered = apps.filter((app) =>
    String(record(app).name ?? record(app).appName ?? "")
      .toLowerCase()
      .includes(search.toLowerCase()),
  );
  const count = Number(record(result.value?.pagination).count ?? apps.length);
  return (
    <Stack>
      <TextInput
        label={t("searchApps")}
        value={search}
        onChange={(e) => setSearch(e.currentTarget.value)}
        disabled={disabled}
      />
      {!!result.error && (
        <Alert color="yellow">
          {t(
            result.error instanceof UnmappedWidgetEndpoint
              ? "unmappedWidgetEndpoint"
              : "loadError",
          )}
        </Alert>
      )}
      {result.loading ? (
        <Loader />
      ) : (
        <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }}>
          {filtered.map((app) => (
            <Paper withBorder p="sm" key={identity(app)}>
              <Checkbox
                disabled={disabled}
                label={String(
                  record(app).name ?? record(app).appName ?? identity(app),
                )}
                checked={selected.some(
                  (value) => identity(value) === identity(app),
                )}
                onChange={(e) =>
                  onChange(
                    e.currentTarget.checked
                      ? [
                          ...selected,
                          { ...record(app), enrollmentAppInstall: true },
                        ]
                      : selected.filter(
                          (value) => identity(value) !== identity(app),
                        ),
                  )
                }
              />
            </Paper>
          ))}
        </SimpleGrid>
      )}
      <Pagination
        value={page}
        total={Math.max(1, Math.ceil(count / limit))}
        onChange={setPage}
        disabled={disabled || result.loading}
      />
      <Text fw={500}>
        {t("selectedApplications", { count: selected.length })}
      </Text>
      {selected.map((app) => (
        <Group key={identity(app)} justify="space-between">
          <Text>
            {String(record(app).name ?? record(app).appName ?? identity(app))}
          </Text>
          <Button
            variant="subtle"
            disabled={disabled}
            onClick={() =>
              onChange(
                selected.filter((value) => identity(value) !== identity(app)),
              )
            }
          >
            {t("remove")}
          </Button>
        </Group>
      ))}
      {!!missing.length && !result.loading && (
        <Alert color="yellow" title={t("unavailableApplications")}>
          {missing
            .map((app) =>
              String(record(app).name ?? record(app).appName ?? identity(app)),
            )
            .join(", ")}
        </Alert>
      )}
      {error && <Alert color="red">{t(error)}</Alert>}
    </Stack>
  );
}
