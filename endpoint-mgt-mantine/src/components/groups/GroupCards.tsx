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
  Anchor,
  Avatar,
  Card,
  Divider,
  Group,
  Pagination,
  Select,
  Stack,
  Text,
} from "@mantine/core";
import { IconPlus } from "@tabler/icons-react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useSession } from "../../contexts/SessionContext";
import type { DeviceGroup } from "../../services/groups/types";
import { getGroupCount } from "../../services/api/groups";
import { stripGroupMarkup } from "../../services/groups/types";
import GroupActions, { type GroupAction } from "./GroupActions";
export default function GroupCards({
  groups,
  onAction,
  onReload,
  page,
  size,
  onPage,
}: {
  groups: DeviceGroup[];
  onAction: (action: GroupAction, group: DeviceGroup) => void;
  onReload: () => void;
  page: number;
  size: number;
  onPage: (page: number, size: number) => void;
}) {
  const { t } = useTranslation();
  const session = useSession();
  return (
    <Stack>
      <Group align="start" gap={24} py="lg">
        {session.can([["gm:admin:groups:add", "gm:groups:add"]]) && (
          <Card
            component={Link}
            to="/groups/add-group"
            withBorder
            radius="md"
            p="lg"
            w={461}
            h={150}
            style={{
              borderStyle: "dashed",
              color: "inherit",
              textDecoration: "none",
            }}
          >
            <Group align="start">
              <Avatar radius="sm" color="gray">
                <IconPlus />
              </Avatar>
              <Stack gap={6}>
                <Text fw={600}>{t("moreGroups")}</Text>
                <Text c="dimmed" size="sm">
                  {t("moreGroupsHint")}
                </Text>
              </Stack>
            </Group>
          </Card>
        )}
        {groups.slice((page - 1) * size, page * size).map((group) => (
          <GroupCard
            key={group.id}
            group={group}
            onAction={onAction}
            onReload={onReload}
          />
        ))}
      </Group>
      <Divider />
      <Group justify="end">
        <Text size="xs">
          {t("groupsRange", {
            from: (page - 1) * size + 1,
            to: page * size,
            total: groups.length,
          })}
        </Text>
        <Select
          aria-label={t("pageSize")}
          data={["5", "10", "20", "50", "100"]}
          value={String(size)}
          w={80}
          onChange={(v) => onPage(1, Number(v))}
        />
        <Pagination
          value={page}
          total={Math.max(1, Math.ceil(groups.length / size))}
          onChange={(p) => onPage(p, size)}
        />
      </Group>
    </Stack>
  );
}
function GroupCard({
  group,
  onAction,
  onReload,
}: {
  group: DeviceGroup;
  onAction: (action: GroupAction, group: DeviceGroup) => void;
  onReload: () => void;
}) {
  const { t } = useTranslation();
  const session = useSession();
  const [count, setCount] = useState<number>();
  const permitted = session.can(["gm:devices:count"]);
  useEffect(() => {
    if (!permitted) return;
    const controller = new AbortController();
    getGroupCount(group.id, controller.signal)
      .then(setCount)
      .catch(() => {});
    return () => controller.abort();
  }, [group, permitted]);
  return (
    <Card
      component="article"
      aria-label={group.name}
      withBorder
      radius="md"
      shadow="sm"
      p="lg"
      w={461}
      mih={150}
    >
      <Group align="start" wrap="nowrap">
        <Anchor component={Link} to={"/groups/" + group.id}>
          <Avatar
            color={["green", "pink", "teal", "violet"][group.name.length % 4]}
            radius="sm"
          >
            {group.name[0]}
          </Avatar>
        </Anchor>
        <Stack gap={5} style={{ minWidth: 0, flex: 1 }}>
          <Anchor component={Link} to={"/groups/" + group.id} c="dark" fw={600}>
            {stripGroupMarkup(group.name)}
          </Anchor>
          <Anchor
            component={Link}
            to={"/groups/" + group.id}
            c="dimmed"
            size="sm"
            lineClamp={1}
          >
            {stripGroupMarkup(group.description ?? "")}
          </Anchor>
          <Text c="dimmed" size="sm" lineClamp={1}>
            {t("groupOwnerLine", { owner: group.owner ?? "" })}
          </Text>
        </Stack>
      </Group>
      <Group justify="space-between" gap="xs" mt="sm">
        <Group gap="sm">
          <Anchor component={Link} to={"/geo/history/" + group.id} size="xs">
            {t("devicesHistory")}
          </Anchor>
          {session.can(["gm:devices:view"]) && (
            <Anchor
              component="button"
              size="xs"
              onClick={() => onAction("devices", group)}
            >
              {t("devices")}
              {count !== undefined ? " (" + count + ")" : ""}
            </Anchor>
          )}
        </Group>
        <GroupActions
          history={false}
          group={group}
          onAction={onAction}
          onReload={onReload}
        />
      </Group>
    </Card>
  );
}
