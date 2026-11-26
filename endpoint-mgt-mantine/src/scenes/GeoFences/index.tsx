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
import {
  Modal,
  Button,
  Checkbox,
  Loader,
  Paper,
  SegmentedControl,
  Stack,
} from "@mantine/core";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useSession } from "../../contexts/SessionContext";
import { Permission } from "../../components/feedback";
import PageHeader from "../../components/PageHeader";
import CriterionFilter from "../../components/Directory/CriterionFilter";
import { getFence, removeFence } from "../../services/api/geo";
import type { FenceRecord } from "../../services/geo/types";
import FenceMap from "./components/FenceMap";
import FenceTable from "./components/FenceTable";
import Pager from "../../components/Directory/Pager";
import EmptyRecords from "../../components/feedback/EmptyRecords";
import {
  directorySuccess,
  directoryFailure,
} from "../../components/Directory/feedback";
import FenceForm from "./components/FenceForm";
import { useFences } from "./hooks/useFences";
export default function GeoFences() {
  return useSession().can(["dm:geo:geo-fence:manage"]) ? (
    <Content />
  ) : (
    <Permission />
  );
}
function Content() {
  const { t } = useTranslation();
  const flow = useFences();
  const [names, setNames] = useState(false);
  const [editing, setEditing] = useState<FenceRecord>();
  const [deleting, setDeleting] = useState<FenceRecord>();
  const edit = async (fence: FenceRecord) => {
    try {
      const detail = await getFence(fence.id);
      setEditing({
        ...detail,
        eventConfig: detail.eventConfig ?? [],
        groupIds: detail.groupIds ?? [],
      });
    } catch (error) {
      directoryFailure(error, "geoLoadError");
    }
  };
  const remove = async (fence: FenceRecord) => {
    try {
      await removeFence(fence.id, fence.eventConfig ?? []);
      directorySuccess("geoDeleted");
      setDeleting(undefined);
      flow.reload();
    } catch (error) {
      directoryFailure(error, "geoDeleteError");
    }
  };
  if (flow.resource.forbidden) return <Permission />;
  return (
    <>
      <PageHeader
        title={t("geoFences")}
        actions={
          <SegmentedControl
            value={flow.view}
            onChange={flow.setView}
            data={[
              { value: "list", label: t("geoListView") },
              { value: "map", label: t("geoMapView") },
            ]}
          />
        }
      />
      <Paper p="xl">
        <Stack>
          <CriterionFilter
            title="geoSearch"
            criteria={[
              { key: "name", label: "geoName", placeholder: "geoName" },
            ]}
            onSearch={flow.search}
            loading={flow.resource.loading}
          />
          <Button w="fit-content" onClick={flow.create}>
            {t("geoCreate")}
          </Button>
          {flow.resource.loading ? (
            <Loader />
          ) : flow.resource.error ? null : flow.view === "list" ? (
            flow.rows.length ? (
              <>
                <FenceTable
                  rows={flow.rows}
                  edit={(fence) => void edit(fence)}
                  remove={remove}
                />
                <Pager
                  page={flow.page}
                  size={flow.size}
                  total={flow.total}
                  kind="geoFences"
                  loading={false}
                  onChange={flow.paging}
                />
              </>
            ) : (
              <EmptyRecords
                title="There are no geo fences to show"
                hint="You can create a new geo fence."
              />
            )
          ) : (
            <>
              <Checkbox
                label={t(names ? "geoHideNames" : "geoShowNames")}
                checked={names}
                onChange={(event) => setNames(event.currentTarget.checked)}
              />
              <FenceMap
                fences={flow.rows}
                names={names}
                onEdit={(fence) => void edit(fence)}
                onDelete={setDeleting}
              />
            </>
          )}
        </Stack>
      </Paper>
      {deleting && (
        <Modal
          opened
          onClose={() => setDeleting(undefined)}
          title="Sure to Delete?"
        >
          <Button onClick={() => void remove(deleting)}>{t("delete")}</Button>
        </Modal>
      )}
      {editing && (
        <FenceForm
          fenceId={editing.id}
          existing={editing}
          onClose={() => setEditing(undefined)}
          onSaved={() => {
            setEditing(undefined);
            flow.reload();
          }}
        />
      )}
      {flow.add && <FenceForm onClose={flow.close} onSaved={flow.saved} />}
    </>
  );
}
