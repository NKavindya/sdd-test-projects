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
import UserForm from "./components/UserForm";
import InviteUsers from "./components/InviteUsers";
import { useUsersList } from "./hooks/useUsersList";
import UsersTable from "./components/UsersTable";
export default function Users() {
  return useSession().can(["um:users:user-details:view"]) ? (
    <UsersContent />
  ) : (
    <Permission />
  );
}
function UsersContent() {
  const { t } = useTranslation();
  const flow = useUsersList();
  const {
    location,
    filters,
    selected,
    invite,
    setInvite,
    add,
    resource,
    reload,
    closeAdd,
    setFilters,
    setPage,
  } = flow;
  if (flow.resource.forbidden) return <Permission />;
  return (
    <>
      <PageHeader title={t("users")} description={t("usersDescription")} />
      <Paper p="xl">
        <CriterionFilter
          title="searchUsers"
          loading={resource.loading}
          criteria={[
            {
              key: "username",
              label: "username",
              placeholder: "inputUsername",
            },
            {
              key: "firstName",
              label: "firstName",
              placeholder: "inputFirstName",
            },
            {
              key: "lastName",
              label: "lastName",
              placeholder: "inputLastName",
            },
            {
              key: "emailAddress",
              label: "emailAddress",
              placeholder: "inputEmailAddress",
            },
          ]}
          onSearch={(next) => {
            if (JSON.stringify(next) !== JSON.stringify(filters)) {
              setFilters(next);
              setPage(1);
            }
          }}
        />
        <UsersTable flow={flow} />
      </Paper>
      <Modal
        closeButtonProps={{ "aria-label": t("close") }}
        opened={add}
        onClose={closeAdd}
        title={t("createUserTitle")}
        closeOnClickOutside={false}
      >
        {add && (
          <UserForm
            key={location.key}
            onSaved={() => {
              closeAdd();
              reload();
            }}
          />
        )}
      </Modal>
      {invite && (
        <InviteUsers usernames={selected} onClose={() => setInvite(false)} />
      )}
    </>
  );
}
