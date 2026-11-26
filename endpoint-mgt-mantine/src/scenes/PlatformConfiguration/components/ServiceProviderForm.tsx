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
import { Button, Group, Modal, Stack, TextInput } from "@mantine/core";
import { useForm } from "@mantine/form";
import { useTranslation } from "react-i18next";
import type { ServiceProvider } from "../../../services/api/serviceProviders";
export default function ServiceProviderForm({
  opened,
  onClose,
  onSave,
}: {
  opened: boolean;
  onClose: () => void;
  onSave: (value: ServiceProvider) => Promise<boolean>;
}) {
  const { t } = useTranslation();
  const form = useForm({
    initialValues: { name: "", description: "" },
    validate: {
      name: (v) => (v.trim() ? null : t("pcRequiredField")),
      description: (v) => (v.trim() ? null : t("pcRequiredField")),
    },
  });
  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={t("pcAddProvider")}
      closeButtonProps={{ "aria-label": t("close") }}
    >
      <form
        className="directory-form"
        noValidate
        onSubmit={form.onSubmit(async (values) => {
          if (await onSave(values)) form.reset();
        })}
      >
        <Stack>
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
            <Button type="submit">{t("add")}</Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  );
}
