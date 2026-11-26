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
import { useCallback, useEffect, useState } from "react";
import { Divider, Loader, Paper, Stack, Tabs, Text } from "@mantine/core";
import { useNavigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import PageHeader from "../../components/PageHeader";
import { Permission } from "../../components/feedback";
import { getGroup, getGroupRoles } from "../../services/api/groups";
import { useAsyncResource } from "../../hooks/useAsyncResource";
import { directoryFailure } from "../../components/Directory/feedback";
import GroupCards from "../../components/groups/GroupCards";
import GroupDialogs from "../../components/groups/GroupDialogs";
import HierarchyBrowser from "../../components/groups/HierarchyBrowser";
import type { GroupAction } from "../../components/groups/GroupActions";
import {
  stripGroupMarkup,
  visibleGroups,
  type DeviceGroup,
} from "../../services/groups/types";
import GroupInformation from "./components/GroupInformation";
export default function SingleGroup() {
  const { t } = useTranslation();
  const { groupId } = useParams();
  const navigate = useNavigate();
  const id = Number(groupId);
  const [revision, setRevision] = useState(0);
  const [tab, setTab] = useState("details");
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(5);
  const [dialog, setDialog] = useState<{
    action: GroupAction;
    group: DeviceGroup;
  }>();
  const load = useCallback(
    async (signal: AbortSignal) => {
      const [group, roles] = await Promise.all([
        getGroup(id, signal),
        getGroupRoles(id, signal),
      ]);
      return { group, roles };
    },
    [id],
  );
  const resource = useAsyncResource(load, revision);
  useEffect(() => {
    setTab("details");
    setPage(1);
  }, [id]);
  useEffect(() => {
    if (resource.error) directoryFailure(resource.error, "groupLoadError");
  }, [resource.error]);
  const reload = () => setRevision((v) => v + 1);
  if (resource.forbidden) return <Permission />;
  const group = resource.value?.group;
  const action = (action: GroupAction, group: DeviceGroup) =>
    setDialog({ action, group });
  return (
    <>
      <PageHeader
        title={t("deviceGroups")}
        breadcrumbs={[
          { label: t("groups"), to: "/groups" },
          { label: group ? stripGroupMarkup(group.name) : t("subGroups") },
        ]}
        description={t("groupsDescription")}
      />
      <Paper p="xl" px={{ base: 16, sm: 70 }}>
        <Tabs value={tab} onChange={(v) => setTab(v ?? "details")} mb="md">
          <Tabs.List>
            <Tabs.Tab value="details">{t("details")}</Tabs.Tab>
            <Tabs.Tab value="tree">{t("hierarchicalView")}</Tabs.Tab>
          </Tabs.List>
        </Tabs>
        {tab === "tree" ? (
          <HierarchyBrowser />
        ) : resource.loading ? (
          <Loader aria-label={t("loading")} />
        ) : group ? (
          <Stack>
            <Divider
              label={<Text fz={40}>{stripGroupMarkup(group.name)}</Text>}
              labelPosition="center"
            />
            <GroupInformation
              key={group.id}
              group={group}
              roles={resource.value?.roles ?? []}
              onAction={action}
              onReload={reload}
              onDeleted={() => navigate("/groups")}
            />
            <Divider label={t("subGroups")} labelPosition="left" />
            {!visibleGroups(group.children ?? []).length && (
              <Text>
                {t("noSubGroups", { name: stripGroupMarkup(group.name) })}
              </Text>
            )}
            <GroupCards
              groups={visibleGroups(group.children ?? [])}
              page={page}
              size={size}
              onPage={(p, s) => {
                setPage(p);
                setSize(s);
              }}
              onAction={action}
              onReload={reload}
            />
          </Stack>
        ) : null}
      </Paper>
      {dialog && (
        <GroupDialogs
          {...dialog}
          onClose={() => setDialog(undefined)}
          onReload={reload}
        />
      )}
    </>
  );
}
