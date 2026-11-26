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
import { Checkbox, Stack, Group, ActionIcon, Text } from "@mantine/core";
import { useState } from "react";
import { IconChevronDown, IconChevronRight } from "@tabler/icons-react";
import type { DeviceGroup } from "../../../services/groups/types";
import { useTranslation } from "react-i18next";
export default function GroupPicker({
  groups,
  value,
  onChange,
  disabled,
  error,
}: {
  groups: DeviceGroup[];
  value: number[];
  onChange: (v: number[]) => void;
  disabled: boolean;
  error?: string;
}) {
  const [closed, setClosed] = useState<Record<number, boolean>>({});
  const { t } = useTranslation();
  const tree = (items: DeviceGroup[], depth = 0) =>
    items.map((g) => (
      <Stack key={g.id} gap={4}>
        <Group pl={depth * 22} gap={4}>
          <ActionIcon
            aria-label={t(closed[g.id] ? "expandGroup" : "collapseGroup", {
              name: g.name,
            })}
            disabled={!g.children?.length}
            variant="subtle"
            onClick={() => setClosed((s) => ({ ...s, [g.id]: !s[g.id] }))}
          >
            {closed[g.id] ? (
              <IconChevronRight size={14} />
            ) : (
              <IconChevronDown size={14} />
            )}
          </ActionIcon>
          <Checkbox
            label={g.name}
            checked={value.includes(g.id)}
            disabled={disabled}
            onChange={() =>
              onChange(
                value.includes(g.id)
                  ? value.filter((id) => id !== g.id)
                  : [...value, g.id],
              )
            }
          />
        </Group>
        {!closed[g.id] && tree(g.children ?? [], depth + 1)}
      </Stack>
    ));
  return (
    <Stack gap={4} role="group" aria-label={t("geoDeviceGroups")}>
      <Text size="sm" fw={500}>
        {t("geoDeviceGroups")} *
      </Text>
      {tree(groups)}
      {error && (
        <Text size="xs" c="red">
          {error}
        </Text>
      )}
    </Stack>
  );
}
