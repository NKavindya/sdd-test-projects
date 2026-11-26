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
  Center,
  Loader,
  Pagination,
  Paper,
  SegmentedControl,
  Stack,
  Text,
} from "@mantine/core";
import { useTranslation } from "react-i18next";
import { useSession } from "../../contexts/SessionContext";
import { Permission } from "../../components/feedback";
import EmptyRecords from "../../components/feedback/EmptyRecords";
import PageHeader from "../../components/PageHeader";
import TypedConfirmation from "../../components/TypedConfirmation";
import { useInbox } from "./hooks/useInbox";
import InboxBulkBar from "./components/InboxBulkBar";
import NotificationGroups from "./components/NotificationGroups";
export default function Notifications() {
  return useSession().can(["dm:notifications:view"]) ? (
    <InboxContent />
  ) : (
    <Permission />
  );
}
function InboxContent() {
  const { t } = useTranslation();
  const flow = useInbox();
  if (flow.resource.forbidden) return <Permission />;
  return (
    <>
      <PageHeader
        title={t("notifications")}
        actions={
          <SegmentedControl
            aria-label={t("notificationFilter")}
            value={flow.unread ? "unread" : "all"}
            onChange={(v) => flow.filter(v === "unread")}
            data={[
              { value: "all", label: t("allNotifications") },
              { value: "unread", label: t("unreadNotifications") },
            ]}
          />
        }
      />
      <Paper p="xl">
        {flow.resource.loading ? (
          <Stack align="center" mih={300} justify="center">
            <Loader />
            <Text>{t("loadingNotifications")}</Text>
          </Stack>
        ) : !flow.items.length ? (
          <EmptyRecords title={t("notificationsEmpty")} />
        ) : (
          <>
            <InboxBulkBar flow={flow} />
            <NotificationGroups flow={flow} />
            <Center mt="lg">
              <Pagination
                size="sm"
                value={flow.page}
                total={Math.max(
                  1,
                  Math.ceil((flow.resource.value?.totalCount ?? 0) / 15),
                )}
                onChange={flow.setPage}
              />
            </Center>
          </>
        )}
      </Paper>
      {flow.confirmation && (
        <TypedConfirmation
          title={t(
            flow.confirmation.action === "archive"
              ? "inboxArchiveTitle"
              : "inboxDeleteTitle",
          )}
          body={t("inboxDanger_" + flow.confirmation.action)}
          phrase={flow.username}
          confirmLabel={t(
            flow.confirmation.action === "archive"
              ? "inboxArchiveAction"
              : "inboxDeleteAction",
          )}
          busy={flow.busy}
          onClose={() => flow.setConfirmation(undefined)}
          onConfirm={() => {
            if (flow.confirmation)
              void flow.act(flow.confirmation.action, flow.confirmation.ids);
          }}
        />
      )}
    </>
  );
}
