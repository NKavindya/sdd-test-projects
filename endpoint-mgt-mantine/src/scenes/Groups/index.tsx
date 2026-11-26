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
import { Loader, Paper, Tabs } from "@mantine/core";
import { useTranslation } from "react-i18next";
import { useSession } from "../../contexts/SessionContext";
import { Permission } from "../../components/feedback";
import PageHeader from "../../components/PageHeader";
import CriterionFilter from "../../components/Directory/CriterionFilter";
import { directoryFailure } from "../../components/Directory/feedback";
import { groupHierarchy } from "../../services/api/groups";
import { filterGroups, type DeviceGroup } from "../../services/groups/types";
import { useAsyncResource } from "../../hooks/useAsyncResource";
import GroupCards from "../../components/groups/GroupCards";
import GroupDialogs from "../../components/groups/GroupDialogs";
import type { GroupAction } from "../../components/groups/GroupActions";
import HierarchyBrowser from "../../components/groups/HierarchyBrowser";
export default function Groups() {
  return useSession().can([["gm:admin:groups:view", "gm:groups:view"]]) ? (
    <GroupsContent />
  ) : (
    <Permission />
  );
}
function GroupsContent() {
  const { t } = useTranslation();
  const session = useSession();
  const admin = session.can(["gm:admin:groups:view"]);
  const [tab, setTab] = useState("groups");
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(5);
  const [revision, setRevision] = useState(0);
  const [dialog, setDialog] = useState<{
    action: GroupAction;
    group: DeviceGroup;
  }>();
  const load = useCallback(
    (signal: AbortSignal) => groupHierarchy(admin, "grid", signal),
    [admin],
  );
  const resource = useAsyncResource(load, revision);
  useEffect(() => {
    if (resource.error) directoryFailure(resource.error, "groupsLoadError");
  }, [resource.error]);
  const reload = () => setRevision((v) => v + 1);
  if (resource.forbidden) return <Permission />;
  return (
    <>
      <PageHeader
        title={t("deviceGroups")}
        breadcrumb={t("groups")}
        description={t("groupsDescription")}
      />
      <Paper p="xl" px={{ base: 16, sm: 70 }}>
        <CriterionFilter
          title="searchGroupsTitle"
          criteria={[
            { key: "name", label: "groupName", placeholder: "inputGroupName" },
            { key: "owner", label: "owner", placeholder: "scopedInputOwner" },
          ]}
          onSearch={(next) => {
            setFilters(next);
            setTab("groups");
          }}
        />
        <Tabs value={tab} onChange={(v) => setTab(v ?? "groups")}>
          <Tabs.List>
            <Tabs.Tab value="groups">{t("groups")}</Tabs.Tab>
            <Tabs.Tab value="tree">{t("hierarchicalView")}</Tabs.Tab>
          </Tabs.List>
        </Tabs>
        <Paper p="md">
          {tab === "tree" ? (
            <HierarchyBrowser />
          ) : resource.loading ? (
            <Loader aria-label={t("loading")} />
          ) : (
            <GroupCards
              groups={filterGroups(
                resource.value?.list ?? [],
                filters.name ?? "",
                filters.owner ?? "",
              )}
              page={page}
              size={size}
              onPage={(p, s) => {
                setPage(p);
                setSize(s);
              }}
              onAction={(action, group) => setDialog({ action, group })}
              onReload={reload}
            />
          )}
        </Paper>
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
