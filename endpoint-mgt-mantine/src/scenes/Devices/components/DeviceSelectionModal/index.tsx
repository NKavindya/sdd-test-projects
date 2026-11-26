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
  Text,
  Textarea,
} from "@mantine/core";
import { useTranslation } from "react-i18next";
export default function DeviceSelectionModal({
  onClose,
  onConfirm,
}: {
  onClose: () => void;
  onConfirm: (selection: {
    mode: "All" | "Custom";
    include: string[];
    exclude: string[];
  }) => void;
}) {
  const { t } = useTranslation();
  const [mode, setMode] = useState<"All" | "Custom">("All");
  const [include, setInclude] = useState("");
  const [exclude, setExclude] = useState("");
  const parse = (value: string) =>
    value
      .split(",")
      .map((value) => value.trim())
      .filter(Boolean);
  return (
    <Modal
      opened
      onClose={onClose}
      title={t("deviceSelectionOptions")}
      centered
    >
      <Stack>
        <Text size="sm">{t("selectionExplanation")}</Text>
        <SegmentedControl
          value={mode}
          onChange={(value) => setMode(value as "All" | "Custom")}
          data={[
            { value: "All", label: t("all") },
            { value: "Custom", label: t("custom") },
          ]}
        />
        {mode === "Custom" && (
          <>
            <Textarea
              label={t("extraDevices")}
              placeholder="identifier1, identifier2..."
              value={include}
              onChange={(event) => setInclude(event.currentTarget.value)}
            />
            <Textarea
              label={t("excludedDevices")}
              placeholder="identifier1, identifier2..."
              value={exclude}
              onChange={(event) => setExclude(event.currentTarget.value)}
            />
          </>
        )}
        <Group justify="flex-end">
          <Button variant="default" onClick={onClose}>
            {t("cancel")}
          </Button>
          <Button
            onClick={() =>
              onConfirm({
                mode,
                include: mode === "Custom" ? parse(include) : [],
                exclude: mode === "Custom" ? parse(exclude) : [],
              })
            }
          >
            {t("ok")}
          </Button>
        </Group>
      </Stack>
    </Modal>
  );
}
