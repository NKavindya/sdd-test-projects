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
import { useState } from "react";
import { Button, Group, Modal, Stack, Text, TextInput } from "@mantine/core";
import { useForm } from "@mantine/form";
import { useTranslation } from "react-i18next";
import type { DeviceGroup } from "../../services/groups/types";
import { updateGroup } from "../../services/api/groups";
import { directoryFailure, directorySuccess } from "../Directory/feedback";
export default function GroupEdit({
  group,
  onClose,
  onReload,
}: {
  group: DeviceGroup;
  onClose: () => void;
  onReload: () => void;
}) {
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);
  const form = useForm({
    initialValues: { name: group.name, description: group.description ?? "" },
    validate: {
      name: (v) => (v ? null : t("fieldRequired")),
      description: (v) => (v ? null : t("fieldRequired")),
    },
  });
  return (
    <Modal
      opened
      onClose={onClose}
      closeButtonProps={{ "aria-label": t("close") }}
      title={t("updateGroup")}
      closeOnClickOutside={false}
    >
      <form
        className="directory-form"
        noValidate
        onSubmit={form.onSubmit(async (v) => {
          setBusy(true);
          try {
            await updateGroup(group.id, {
              name: v.name.trim(),
              description: v.description,
            });
            directorySuccess("groupUpdated");
            onReload();
            onClose();
          } catch (e) {
            directoryFailure(e, "groupUpdateError");
          } finally {
            setBusy(false);
          }
        })}
      >
        <Stack>
          <Text size="sm">{t("updateGroupIntro")}</Text>
          <TextInput
            required
            label={t("name")}
            {...form.getInputProps("name")}
          />
          <TextInput
            required
            label={t("description")}
            {...form.getInputProps("description")}
          />
          <Group justify="end">
            <Button type="submit" loading={busy}>
              {t("update")}
            </Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  );
}
