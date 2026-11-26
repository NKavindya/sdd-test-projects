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
import {
  Alert,
  Button,
  Group,
  Stack,
  TextInput,
  Textarea,
} from "@mantine/core";
import { useForm } from "@mantine/form";
import { useTranslation } from "react-i18next";
import type { Tag } from "../../../services/directory/types";
import { createTag, updateTag } from "../../../services/api/tags";
import { useSession } from "../../../contexts/SessionContext";
import { ApiError } from "../../../services/api/client";
import {
  directorySuccess,
  directoryFailure,
} from "../../../components/Directory/feedback";
export default function TagForm({
  tag,
  onSaved,
  onDraft,
}: {
  tag?: Tag;
  onSaved: () => void;
  onDraft?: (values: { name: string; description: string }) => void;
}) {
  const { t } = useTranslation();
  const session = useSession();
  const [busy, setBusy] = useState(false);
  const form = useForm({
    initialValues: {
      name: tag?.name ?? "",
      description: tag?.description ?? "",
    },
    onValuesChange: (values) => onDraft?.(values),
    validate: { name: (v) => (v ? null : t("fieldRequired")) },
  });
  return (
    <form
      className="directory-form"
      noValidate
      onSubmit={form.onSubmit(async (values) => {
        setBusy(true);
        try {
          if (tag) await updateTag(tag.id, values);
          else await createTag(values);
          directorySuccess(tag ? "tagUpdated" : "tagAdded");
          onSaved();
        } catch (e) {
          if (!tag && e instanceof ApiError && e.status === 400)
            directoryFailure(null, "tagDuplicate");
          else directoryFailure(e, tag ? "tagUpdateError" : "tagCreateError");
        } finally {
          setBusy(false);
        }
      })}
    >
      <Stack>
        {!session.can(["tm:tags:view"]) && (
          <Alert color="yellow">{t("directoryFieldsRestricted")}</Alert>
        )}
        <TextInput label={t("name")} required {...form.getInputProps("name")} />
        <Textarea
          label={t("description")}
          rows={3}
          {...form.getInputProps("description")}
        />
        <Group justify="end">
          <Button type="submit" loading={busy}>
            {t(tag ? "update" : "add")}
          </Button>
        </Group>
      </Stack>
    </form>
  );
}
