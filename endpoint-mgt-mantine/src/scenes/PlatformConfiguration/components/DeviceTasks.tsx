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
  Button,
  Group,
  Loader,
  Pagination,
  Radio,
  Select,
  Stack,
  Table,
  Text,
  TextInput,
  UnstyledButton,
} from "@mantine/core";
import { useTranslation } from "react-i18next";
import { useScriptTasks } from "../hooks/useScriptTasks";
import TaskScriptModal from "./TaskScriptModal";
import TaskRow from "./TaskRow";
import { directoryFailure } from "../../../components/Directory/feedback";
export default function DeviceTasks() {
  const { t } = useTranslation();
  const flow = useScriptTasks();
  const [sort, setSort] = useState(false);
  useEffect(() => {
    if (flow.resource.error)
      directoryFailure(flow.resource.error, "pcTaskLoadError");
  }, [flow.resource.error]);
  let tasks = flow.resource.value ?? [];
  if (sort) tasks = [...tasks].sort((a, b) => a.name.localeCompare(b.name));
  const from = (flow.page - 1) * flow.size;
  return (
    <Stack>
      <Radio.Group
        value={flow.platform}
        onChange={flow.setPlatform}
        aria-label={t("platform")}
      >
        <Group justify="center">
          {[
            ["android", "Android"],
            ["windows", "Windows"],
            ["ios", "iOS"],
          ].map(([value, label]) => (
            <Radio key={value} value={value} label={label} />
          ))}
        </Group>
      </Radio.Group>
      <Text ta="center" size="sm">
        {t("pcTaskDescription")}
      </Text>
      <Group justify="space-between">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            flow.search();
          }}
        >
          <Group>
            <TextInput
              placeholder={t("pcTaskSearch")}
              aria-label={t("pcTaskSearch")}
              value={flow.query}
              onChange={(e) => flow.setQuery(e.currentTarget.value)}
              rightSection={
                flow.query ? (
                  <UnstyledButton
                    aria-label={t("clear")}
                    onClick={() => flow.setQuery("")}
                  >
                    ×
                  </UnstyledButton>
                ) : undefined
              }
            />
            <Button type="submit" variant="default">
              {t("search")}
            </Button>
          </Group>
        </form>
        <Button onClick={() => flow.setEdit(null)}>
          {t("pcTaskCreate")} +
        </Button>
      </Group>
      {flow.resource.loading ? (
        <Loader />
      ) : (
        <Table withTableBorder>
          <Table.Thead>
            <Table.Tr>
              <Table.Th>
                <UnstyledButton onClick={() => setSort((v) => !v)}>
                  {t("name")} ↕
                </UnstyledButton>
              </Table.Th>
              <Table.Th>{t("description")}</Table.Th>
              <Table.Th>{t("action")}</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {tasks.slice(from, from + flow.size).map((task) => (
              <TaskRow
                key={task.id}
                task={task}
                onView={() => flow.setView(task)}
                onEdit={() => flow.setEdit(task)}
                onDelete={() => flow.remove(task)}
              />
            ))}
            {!tasks.length && (
              <Table.Tr>
                <Table.Td colSpan={3}>
                  <Text c="dimmed" ta="center" p="xl">
                    {t("noData")}
                  </Text>
                </Table.Td>
              </Table.Tr>
            )}
          </Table.Tbody>
        </Table>
      )}
      <Group justify="space-between">
        <Text size="xs">
          {tasks.length ? from + 1 : 0}-
          {Math.min(from + flow.size, tasks.length)} {t("of")} {tasks.length}{" "}
          {t("items")}
        </Text>
        <Group>
          <Select
            aria-label={t("pageSize")}
            w={80}
            data={["10", "20", "50"]}
            value={String(flow.size)}
            onChange={(v) => {
              flow.setSize(Number(v));
              flow.setPage(1);
            }}
          />
          <Pagination
            total={Math.max(1, Math.ceil(tasks.length / flow.size))}
            value={flow.page}
            onChange={flow.setPage}
          />
        </Group>
      </Group>
      {flow.edit !== undefined && (
        <TaskScriptModal
          task={flow.edit}
          onClose={() => flow.setEdit(undefined)}
          onSave={flow.save}
        />
      )}
      {flow.view && (
        <TaskScriptModal
          task={flow.view}
          view
          onClose={() => flow.setView(undefined)}
        />
      )}
    </Stack>
  );
}
