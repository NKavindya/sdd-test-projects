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
  Group,
  Modal,
  MultiSelect,
  Select,
  Stack,
  Switch,
  Text,
  TextInput,
  Tooltip,
} from "@mantine/core";
import { useTranslation } from "react-i18next";
import { useSession } from "../../../contexts/SessionContext";
import {
  notificationConfigPayload,
  type NotificationConfiguration,
  type NotificationKind,
} from "../../../services/platform/notificationConfiguration";
import { useNotificationConfigForm } from "../hooks/useNotificationConfigForm";
import NotificationSettingsFields from "./NotificationSettingsFields";
export default function NotificationConfigForm({
  type,
  existing,
  onClose,
  onSave,
}: {
  type: NotificationKind;
  existing?: NotificationConfiguration;
  onClose: () => void;
  onSave: (config: NotificationConfiguration) => Promise<void>;
}) {
  const { t } = useTranslation();
  const session = useSession();
  const flow = useNotificationConfigForm(type, existing);
  const form = flow.form;
  return (
    <Modal
      opened
      onClose={onClose}
      title={t("ncAddTitle")}
      size={600}
      closeOnClickOutside={false}
      closeButtonProps={{ "aria-label": t("close") }}
    >
      <form
        noValidate
        onSubmit={form.onSubmit(
          (values) =>
            void onSave(
              notificationConfigPayload(
                values,
                type,
                session.username,
                existing?.id,
              ),
            ),
        )}
      >
        <Stack>
          <Tooltip
            label={t(type === "task" ? "ncTaskDeviceLocked" : "ncEditLocked")}
          >
            <Select
              label={t("deviceType")}
              withAsterisk
              placeholder={t("ncSelectDeviceType")}
              disabled={type === "task" || !!existing}
              data={
                type === "task"
                  ? ["ALL", "NONE", "android", "windows", "ios"]
                  : ["android", "windows", "ios"]
              }
              {...form.getInputProps("deviceType")}
            />
          </Tooltip>
          <Switch
            label={t("ncEnabled")}
            {...form.getInputProps("enabled", { type: "checkbox" })}
          />
          <Select
            searchable
            label={t("ncOperationCode")}
            withAsterisk
            placeholder={t("ncEnterCode")}
            disabled={!!existing}
            data={flow.codes.map((option) => ({
              value: option.operationCode,
              label:
                type === "task"
                  ? option.operationCode + " — " + option.name
                  : option.operationCode,
            }))}
            filter={({ options }) => options}
            value={form.values.code || null}
            onChange={(value) => void flow.choose(value)}
            onSearchChange={(value) => void flow.search(value)}
            error={form.errors.code}
            nothingFoundMessage={flow.loading ? "Loading…" : "No results"}
          />
          <Tooltip label={t("ncAutofillHint")}>
            <TextInput
              label={t("ncName")}
              disabled
              {...form.getInputProps("name")}
            />
          </Tooltip>
          <Tooltip label={t("ncAutofillHint")}>
            <TextInput
              label={t("description")}
              disabled
              {...form.getInputProps("description")}
            />
          </Tooltip>
          <Tooltip label={t("ncTypeLocked")}>
            <Select
              label={t("type")}
              disabled
              value={type}
              data={[
                { value: "operation", label: t("ncOperation") },
                { value: "task", label: t("ncTask") },
              ]}
            />
          </Tooltip>
          <MultiSelect
            searchable
            label={t("ncSelectUsers")}
            data={flow.users}
            {...form.getInputProps("users")}
            onChange={(value) => {
              form.setFieldValue("users", value);
              form.validateField("users");
            }}
          />
          <MultiSelect
            searchable
            label={t("ncSelectRoles")}
            data={flow.roles}
            {...form.getInputProps("roles")}
            onChange={(value) => {
              form.setFieldValue("roles", value);
              form.validateField("users");
            }}
          />
          <NotificationSettingsFields form={form} type={type} />
          <Group justify="end">
            <Button type="submit">{t("submit")}</Button>
          </Group>
        </Stack>
      </form>
      <Modal
        opened={!!flow.warning}
        onClose={() => flow.setWarning(undefined)}
        title={t(flow.warning?.title ?? "")}
      >
        <Stack>
          <Text>{t(flow.warning?.body ?? "")}</Text>
          <Button onClick={() => flow.setWarning(undefined)}>{t("ok")}</Button>
        </Stack>
      </Modal>
    </Modal>
  );
}
