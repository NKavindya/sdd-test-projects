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
import { ActionIcon, Group, Stack, UnstyledButton } from "@mantine/core";
import { IconChevronDown, IconChevronRight } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import type { DeviceGroup } from "../../services/groups/types";
import { visibleGroups } from "../../services/groups/types";
export default function GroupTree({
  groups,
  selected,
  onSelect,
  expanded = false,
}: {
  groups: DeviceGroup[];
  selected?: number;
  onSelect: (id: number | undefined) => void;
  expanded?: boolean;
}) {
  const { t } = useTranslation();
  const [collapsed, setCollapsed] = useState<Record<number, boolean>>({});
  const tree = (items: DeviceGroup[], depth = 0) =>
    items.map((g) => {
      const children = g.children ?? [];
      const open = collapsed[g.id] === undefined ? expanded : !collapsed[g.id];
      return (
        <Stack key={g.id} gap={0}>
          <Group gap={2} pl={depth * 22} wrap="nowrap">
            <ActionIcon
              variant="subtle"
              aria-label={t(open ? "collapseGroup" : "expandGroup", {
                name: g.name,
              })}
              disabled={!children.length}
              onClick={() => setCollapsed((old) => ({ ...old, [g.id]: open }))}
            >
              {open ? (
                <IconChevronDown size={14} />
              ) : (
                <IconChevronRight size={14} />
              )}
            </ActionIcon>
            <UnstyledButton
              py={5}
              px={8}
              w="100%"
              aria-pressed={selected === g.id}
              onClick={() => onSelect(selected === g.id ? undefined : g.id)}
              style={{
                background:
                  selected === g.id ? "var(--mantine-color-blue-0)" : undefined,
                borderRadius: 4,
              }}
            >
              {g.name}
            </UnstyledButton>
          </Group>
          {open && tree(children, depth + 1)}
        </Stack>
      );
    });
  return (
    <Stack gap={2} role="group" aria-label={t("groupHierarchy")}>
      {tree(visibleGroups(groups))}
    </Stack>
  );
}
