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
import { Modal, Paper } from "@mantine/core";
import { useTranslation } from "react-i18next";
import { useSession } from "../../contexts/SessionContext";
import { Permission } from "../../components/feedback";
import PageHeader from "../../components/PageHeader";
import CriterionFilter from "../../components/Directory/CriterionFilter";
import TagForm from "./components/TagForm";
import TagDevices from "./components/TagDevices";
import { useTagsList } from "./hooks/useTagsList";
import TagsTable from "./components/TagsTable";
export default function Tags() {
  return useSession().can(["tm:tags:view"]) ? <TagsContent /> : <Permission />;
}
function TagsContent() {
  const { t } = useTranslation();
  const flow = useTagsList();
  const {
    location,
    setPage,
    setFilter,
    edit,
    setEdit,
    editDrafts,
    devices,
    add,
    resource,
    reload,
    closeAdd,
    closeDevices,
  } = flow;
  if (flow.resource.forbidden) return <Permission />;
  return (
    <>
      <PageHeader title={t("tags")} description={t("tagsDescription")} />
      <Paper p="xl">
        <CriterionFilter
          title="searchTags"
          criteria={[
            { key: "filter", label: "name", placeholder: "inputTagName" },
          ]}
          loading={resource.loading}
          onSearch={(f) => {
            setFilter(f.filter ?? "");
            setPage(1);
            reload();
          }}
        />
        <TagsTable flow={flow} />
      </Paper>
      <Modal
        closeButtonProps={{ "aria-label": t("close") }}
        opened={add}
        onClose={closeAdd}
        title={t("addTagTitle")}
        closeOnClickOutside={false}
      >
        {add && (
          <TagForm
            key={location.key}
            onSaved={() => {
              closeAdd();
              reload();
            }}
          />
        )}
      </Modal>
      <Modal
        closeButtonProps={{ "aria-label": t("close") }}
        opened={!!edit}
        onClose={() => setEdit(undefined)}
        title={t("editTagTitle")}
        closeOnClickOutside={false}
      >
        {edit && (
          <TagForm
            key={edit.id}
            tag={edit}
            onDraft={(values) =>
              editDrafts.current.set(edit.id, { ...edit, ...values })
            }
            onSaved={() => {
              editDrafts.current.delete(edit.id);
              setEdit(undefined);
              reload();
            }}
          />
        )}
      </Modal>
      {devices && <TagDevices tag={devices} onClose={closeDevices} />}
    </>
  );
}
