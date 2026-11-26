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
import { useEffect, useState } from "react";
import {
  Button,
  Code,
  Group,
  Loader,
  Modal,
  Stack,
  Text,
  Textarea,
  TextInput,
  Tooltip,
} from "@mantine/core";
import { useForm } from "@mantine/form";
import { useTranslation } from "react-i18next";
import { getMetadata } from "../../../services/api/metadata";
import type { ScriptTask } from "../../../services/platform/tasks";
import { directoryFailure } from "../../../components/Directory/feedback";
import { useSession } from "../../../contexts/SessionContext";
export default function TaskScriptModal({
  task,
  view = false,
  onClose,
  onSave,
}: {
  task: ScriptTask | null;
  view?: boolean;
  onClose: () => void;
  onSave?: (v: {
    name: string;
    description: string;
    taskScript: string;
  }) => Promise<string | undefined>;
}) {
  const { t } = useTranslation();
  const session = useSession();
  const [loading, setLoading] = useState(!!task);
  const [busy, setBusy] = useState(false);
  const form = useForm({
    initialValues: {
      name: task?.name ?? "",
      description: task?.description ?? "",
      taskScript: "",
    },
    validate: {
      name: (v) => (v.trim() ? null : t("pcTaskNameRequired")),
      description: (v) => (v.trim() ? null : t("pcTaskDescriptionRequired")),
      taskScript: (v) => {
        if (!v.trim()) return t("pcTaskScriptRequired");
        try {
          JSON.parse(v);
          return null;
        } catch {
          return t("pcTaskScriptInvalid");
        }
      },
    },
  });
  const setFieldValue = form.setFieldValue;
  useEffect(() => {
    if (!task) {
      setLoading(false);
      return;
    }
    if (!session.can(["dm:metadata:view"])) {
      setLoading(false);
      return;
    }
    let active = true;
    getMetadata(task.scriptRef)
      .then((entry) => {
        if (active) setFieldValue("taskScript", entry?.metaValue ?? "");
      })
      .catch((e) => directoryFailure(e, "pcTaskScriptLoadError"))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [task, session, setFieldValue]);
  let preview = "";
  try {
    preview = JSON.stringify(JSON.parse(form.values.taskScript), null, 2);
  } catch {
    /* Preview only parses valid JSON. */
  }
  return (
    <Modal
      opened
      onClose={onClose}
      size={view ? 960 : 720}
      title={t(view ? "pcTaskDetails" : task ? "pcTaskEdit" : "pcTaskAdd")}
      closeOnClickOutside={false}
      closeButtonProps={{ "aria-label": t("close") }}
    >
      {view ? (
        <Stack>
          {loading ? (
            <Loader />
          ) : (
            <>
              <Text>
                {t("name")}: {task?.name}
              </Text>
              <Text>{t("pcTaskScript")}:</Text>
              <Code block>{preview || form.values.taskScript || "—"}</Code>
            </>
          )}
        </Stack>
      ) : (
        <form
          noValidate
          onSubmit={form.onSubmit(async (values) => {
            setBusy(true);
            const error = await onSave?.(values);
            if (error === "pcTaskDuplicate")
              form.setFieldError("name", t(error));
            setBusy(false);
          })}
        >
          <Stack>
            <TextInput
              label={t("name")}
              placeholder={t("pcTaskNamePlaceholder")}
              required
              {...form.getInputProps("name")}
            />
            <Textarea
              label={t("description")}
              rows={3}
              placeholder={t("pcTaskDescriptionPlaceholder")}
              required
              {...form.getInputProps("description")}
            />
            <Tooltip label={t("pcTaskSample")} multiline w={400}>
              <Textarea
                label={t("pcTaskScript")}
                placeholder={t("pcTaskPaste")}
                rows={6}
                required
                disabled={loading}
                {...form.getInputProps("taskScript")}
              />
            </Tooltip>
            {preview && <Code block>{preview}</Code>}
            <Group justify="end">
              <Button variant="default" onClick={onClose}>
                {t("cancel")}
              </Button>
              <Button
                type="submit"
                disabled={loading}
                loading={busy || loading}
              >
                {t(task ? "save" : "add")}
              </Button>
            </Group>
          </Stack>
        </form>
      )}
    </Modal>
  );
}
