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
  Button,
  Group,
  Modal,
  SegmentedControl,
  Stack,
  Textarea,
  TextInput,
} from "@mantine/core";
import { useTranslation } from "react-i18next";
import {
  safeReportUrl,
  type ReportCategory,
} from "../../../services/platform/reportCatalogue";
import type { useReportCatalogue } from "../hooks/useReportCatalogue";
export default function ReportCategoryForm({
  flow,
  category,
  onClose,
}: {
  flow: ReturnType<typeof useReportCatalogue>;
  category?: ReportCategory;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const [name, setName] = useState(category?.name ?? "");
  const [description, setDescription] = useState(category?.description ?? "");
  const [source, setSource] = useState("upload");
  const [url, setUrl] = useState("");
  const [invalid, setInvalid] = useState(false);
  const duplicate = flow.categories.some(
    (c) =>
      c.name.toLowerCase() === name.trim().toLowerCase() &&
      c.name !== category?.name,
  );
  const nameError = !name.trim()
    ? "required"
    : name.trim().toLowerCase() === "default"
      ? "rcReserved"
      : duplicate
        ? "rcDuplicate"
        : null;
  const iconError =
    source === "url" && url && !safeReportUrl(url)
      ? "rtInvalidUrl"
      : !category && (source === "upload" || !url)
        ? "required"
        : null;
  return (
    <Modal
      opened
      onClose={onClose}
      title={t(category ? "rcEdit" : "rcAdd")}
      closeOnClickOutside={false}
      size="lg"
    >
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          setInvalid(true);
          if (nameError || iconError) return;
          void flow
            .mutate(
              (current) => {
                const next = {
                  name: name.trim(),
                  description,
                  icon:
                    source === "url" && url ? url : (category?.icon ?? null),
                  reports: category?.reports ?? [],
                };
                return (
                  category
                    ? current.map((c) => (c.name === category.name ? next : c))
                    : [...current, next]
                ).map(({ name, description, icon, reports }) => ({
                  name,
                  description,
                  icon,
                  reports,
                }));
              },
              "rcSaved",
              "rcSaveError",
            )
            .then((saved) => {
              if (saved) onClose();
            });
        }}
      >
        <Stack>
          <TextInput
            label={t("rcName")}
            aria-label={t("rcName")}
            value={name}
            onChange={(e) => setName(e.currentTarget.value)}
            error={invalid && nameError ? t(nameError) : undefined}
          />
          <Textarea
            rows={3}
            label={t("rcDescription")}
            value={description}
            onChange={(e) => setDescription(e.currentTarget.value)}
          />
          <SegmentedControl
            aria-label={t(category ? "rcKeepIcon" : "rcIcon")}
            value={source}
            onChange={setSource}
            data={[
              { value: "upload", label: t("upload") },
              { value: "url", label: "URL" },
            ]}
          />
          {source === "upload" ? (
            <>
              <Button variant="default" disabled>
                {t("select")}
              </Button>
            </>
          ) : (
            <TextInput
              label="URL"
              placeholder="https://example.com/icon.png"
              value={url}
              onChange={(e) => setUrl(e.currentTarget.value)}
              error={invalid && iconError ? t(iconError) : undefined}
            />
          )}
          <Group justify="end">
            <Button variant="default" onClick={onClose}>
              {t("cancel")}
            </Button>
            <Button type="submit" loading={flow.busy}>
              {t(category ? "save" : "add")}
            </Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  );
}
