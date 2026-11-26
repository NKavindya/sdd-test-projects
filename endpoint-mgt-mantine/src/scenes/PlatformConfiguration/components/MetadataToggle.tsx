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
import { Button, Checkbox, Group, Loader, Stack } from "@mantine/core";
import { useTranslation } from "react-i18next";
import { useSession } from "../../../contexts/SessionContext";
import { Permission } from "../../../components/feedback";
import { useAsyncResource } from "../../../hooks/useAsyncResource";
import { getMetadata } from "../../../services/api/metadata";
import { writeTaskMetadata } from "../../../services/api/scriptTasks";
import {
  directoryFailure,
  directorySuccess,
} from "../../../components/Directory/feedback";
export default function MetadataToggle({
  metaKey,
  field,
  label,
  loadError,
  saveError,
  success,
}: {
  metaKey: string;
  field: string;
  label: string;
  loadError: string;
  saveError: string;
  success: string;
}) {
  return useSession().can(["dm:metadata:view"]) ? (
    <Form
      key={metaKey}
      {...{ metaKey, field, label, loadError, saveError, success }}
    />
  ) : (
    <Permission />
  );
}
function Form({
  metaKey,
  field,
  label,
  loadError,
  saveError,
  success,
}: {
  metaKey: string;
  field: string;
  label: string;
  loadError: string;
  saveError: string;
  success: string;
}) {
  const { t } = useTranslation();
  const [checked, setChecked] = useState(false);
  const [busy, setBusy] = useState(false);
  const resource = useAsyncResource(
    useCallback(
      (signal: AbortSignal) => getMetadata(metaKey, signal),
      [metaKey],
    ),
  );
  useEffect(() => {
    if (resource.value?.metaValue) {
      try {
        setChecked(JSON.parse(resource.value.metaValue)[field] === true);
      } catch (e) {
        directoryFailure(e, loadError);
      }
    }
    if (resource.error) directoryFailure(resource.error, loadError);
  }, [resource.value, resource.error, field, loadError]);
  const save = async () => {
    setBusy(true);
    try {
      await writeTaskMetadata(metaKey, JSON.stringify({ [field]: checked }));
      directorySuccess(success);
    } catch (e) {
      directoryFailure(e, saveError);
    } finally {
      setBusy(false);
    }
  };
  return resource.loading ? (
    <Loader />
  ) : (
    <Stack maw={650} mx="auto">
      <Checkbox
        label={t(label)}
        checked={checked}
        onChange={(e) => setChecked(e.currentTarget.checked)}
      />
      <Group justify="end">
        <Button loading={busy} onClick={() => void save()}>
          {t("save")}
        </Button>
      </Group>
    </Stack>
  );
}
