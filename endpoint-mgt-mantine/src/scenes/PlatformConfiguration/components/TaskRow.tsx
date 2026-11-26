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
  ActionIcon,
  Button,
  Group,
  Popover,
  Stack,
  Table,
  Text,
  Tooltip,
} from "@mantine/core";
import { IconEye, IconPencil, IconTrash } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import type { ScriptTask } from "../../../services/platform/tasks";
export default function TaskRow({
  task,
  onView,
  onEdit,
  onDelete,
}: {
  task: ScriptTask;
  onView: () => void;
  onEdit: () => void;
  onDelete: () => Promise<void>;
}) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  return (
    <Table.Tr>
      <Table.Td>{task.name || "—"}</Table.Td>
      <Table.Td maw={450}>
        <Text truncate size="sm">
          {task.description || "—"}
        </Text>
      </Table.Td>
      <Table.Td w={160}>
        <Group gap="xs">
          <Tooltip label={t("pcTaskView")}>
            <ActionIcon
              variant="subtle"
              aria-label={t("pcTaskView")}
              onClick={onView}
            >
              <IconEye size={16} />
            </ActionIcon>
          </Tooltip>
          <Tooltip label={t("pcTaskEditDetails")}>
            <ActionIcon
              variant="subtle"
              aria-label={t("pcTaskEditDetails")}
              onClick={onEdit}
            >
              <IconPencil size={16} />
            </ActionIcon>
          </Tooltip>
          <Popover opened={open} onChange={setOpen} withArrow>
            <Popover.Target>
              <ActionIcon
                variant="subtle"
                color="red"
                aria-label={t("delete")}
                onClick={() => setOpen((v) => !v)}
              >
                <IconTrash size={16} />
              </ActionIcon>
            </Popover.Target>
            <Popover.Dropdown>
              <Stack>
                <Text size="sm">{t("pcTaskDeleteConfirm")}</Text>
                <Group justify="end">
                  <Button
                    variant="default"
                    size="xs"
                    onClick={() => setOpen(false)}
                  >
                    {t("no")}
                  </Button>
                  <Button
                    size="xs"
                    loading={busy}
                    onClick={() => {
                      setBusy(true);
                      void onDelete().finally(() => {
                        setBusy(false);
                        setOpen(false);
                      });
                    }}
                  >
                    {t("yes")}
                  </Button>
                </Group>
              </Stack>
            </Popover.Dropdown>
          </Popover>
        </Group>
      </Table.Td>
    </Table.Tr>
  );
}
