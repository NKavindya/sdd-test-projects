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
  Button,
  Card,
  Loader,
  SimpleGrid,
  Stack,
  Tabs,
  Text,
} from "@mantine/core";
import { useTranslation } from "react-i18next";
import { useSession } from "../../../contexts/SessionContext";
import { Permission } from "../../../components/feedback";
import Pager from "../../../components/Directory/Pager";
import TypedConfirmation from "../../../components/TypedConfirmation";
import { useNotificationConfigurations } from "../hooks/useNotificationConfigurations";
import ArchiveDefaults from "./ArchiveDefaults";
import NotificationConfigSearch from "./NotificationConfigSearch";
import NotificationConfigCard from "./NotificationConfigCard";
import NotificationConfigDetails from "./NotificationConfigDetails";
import NotificationConfigForm from "./NotificationConfigForm";
import type { NotificationKind } from "../../../services/platform/notificationConfiguration";
export default function NotificationConfigurations() {
  return useSession().can(["dm:notificationConfig:view"]) ? (
    <Content />
  ) : (
    <Permission />
  );
}
function Content() {
  const { t } = useTranslation();
  const session = useSession();
  const flow = useNotificationConfigurations();
  if (flow.resource.forbidden) return <Permission />;
  const data = flow.resource.value;
  return (
    <Stack>
      <ArchiveDefaults
        type={data?.defaultArchiveType}
        period={data?.defaultArchiveAfter}
      />
      <Tabs
        value={flow.type}
        onChange={(v) => flow.setType(v as NotificationKind)}
      >
        <Tabs.List>
          <Tabs.Tab value="operation">{t("ncOperations")}</Tabs.Tab>
          <Tabs.Tab value="task">{t("ncTasks")}</Tabs.Tab>
        </Tabs.List>
      </Tabs>
      <NotificationConfigSearch
        key={flow.type}
        type={flow.type}
        onSearch={flow.search}
      />
      {flow.resource.loading ? (
        <Loader />
      ) : (
        <SimpleGrid cols={{ base: 1, md: 2, xl: 3 }}>
          <Card withBorder p="xl">
            <Button
              variant="subtle"
              h="100%"
              styles={{
                label: { whiteSpace: "normal", overflowWrap: "anywhere" },
                inner: { whiteSpace: "normal" },
              }}
              mih={150}
              onClick={() => flow.setEdit(null)}
            >
              <Text style={{ whiteSpace: "normal" }}>{t("ncAddCard")} +</Text>
            </Button>
          </Card>
          {data?.notificationConfigurations.map((config) => (
            <NotificationConfigCard
              key={config.id}
              config={config}
              onEdit={() => flow.setEdit(config)}
              onDetails={() => flow.setDetails(config)}
              onRecipients={() => flow.setRecipients(config)}
              onDelete={() => flow.setRemove(config)}
            />
          ))}
        </SimpleGrid>
      )}
      <Pager
        page={flow.page}
        size={flow.size}
        total={data?.totalCount ?? data?.notificationConfigurations.length ?? 0}
        loading={flow.resource.loading}
        kind="ncItems"
        onChange={(page, size) => {
          flow.setPage(page);
          flow.setSize(size);
        }}
      />
      {flow.edit !== undefined && (
        <NotificationConfigForm
          type={flow.type}
          existing={flow.edit ?? undefined}
          onClose={() => flow.setEdit(undefined)}
          onSave={flow.save}
        />
      )}
      {flow.details && (
        <NotificationConfigDetails
          config={flow.details}
          defaultType={data?.defaultArchiveType}
          defaultPeriod={data?.defaultArchiveAfter}
          onClose={() => flow.setDetails(undefined)}
        />
      )}
      {flow.recipients && (
        <NotificationConfigDetails
          config={flow.recipients}
          recipientsOnly
          onClose={() => flow.setRecipients(undefined)}
        />
      )}
      {flow.remove && (
        <TypedConfirmation
          title={t("ncDeleteTitle")}
          body={t("ncDeleteHeading")}
          extra={t("ncDeleteNote")}
          phrase={session.username}
          confirmLabel={t("delete")}
          onClose={() => flow.setRemove(undefined)}
          onConfirm={() => void flow.confirmRemove()}
          busy={flow.busy}
        />
      )}
    </Stack>
  );
}
