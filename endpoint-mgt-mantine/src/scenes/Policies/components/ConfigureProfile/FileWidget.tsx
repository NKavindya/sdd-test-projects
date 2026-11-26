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
  Checkbox,
  FileButton,
  Group,
  Stack,
  Text,
  Textarea,
} from "@mantine/core";
import { useTranslation } from "react-i18next";
import type { WidgetProps } from "./Widget";
export default function FileWidget({
  item,
  disabled,
  error,
  onChange,
}: WidgetProps) {
  const { t } = useTranslation();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState("");
  const [failure, setFailure] = useState(false);
  return (
    <Stack gap="xs">
      <Group>
        <FileButton
          accept={
            Array.isArray(item.upload?.fileTypes)
              ? item.upload.fileTypes.join(",")
              : item.upload?.fileTypes
          }
          onChange={(file) => {
            if (!file) return;
            file
              .text()
              .then((value) => {
                setName(file.name);
                setFailure(false);
                onChange(
                  value,
                  undefined,
                  item.upload?.setFileName ? file.name : undefined,
                );
              })
              .catch(() => setFailure(true));
          }}
          disabled={disabled}
        >
          {(props) => (
            <Button {...props} disabled={disabled}>
              {t("chooseFile")}
            </Button>
          )}
        </FileButton>
        {item.value !== undefined && item.value !== "" && (
          <Text size="sm">✓ {name || t(item.label ?? item.key)}</Text>
        )}
      </Group>
      {item.upload?.showContent && !!item.value && (
        <>
          <Checkbox
            disabled={disabled}
            label={t("editContent")}
            checked={editing}
            onChange={(e) => setEditing(e.currentTarget.checked)}
          />
          {editing && (
            <Textarea
              disabled={disabled}
              autosize
              minRows={4}
              aria-label={t("editContent")}
              value={String(item.value ?? "")}
              onChange={(e) => onChange(e.currentTarget.value)}
            />
          )}
        </>
      )}
      {(error || failure) && (
        <Alert color="red">{t(error ?? "fileReadError")}</Alert>
      )}
    </Stack>
  );
}
