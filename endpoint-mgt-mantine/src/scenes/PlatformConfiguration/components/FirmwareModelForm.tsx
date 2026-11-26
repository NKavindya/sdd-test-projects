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
  Select,
  Stack,
  Textarea,
  TextInput,
} from "@mantine/core";
import { useTranslation } from "react-i18next";
import { useSession } from "../../../contexts/SessionContext";
import { Permission } from "../../../components/feedback";
import type { useFirmwareModels } from "../hooks/useFirmwareModels";
export default function FirmwareModelForm({
  flow,
}: {
  flow: ReturnType<typeof useFirmwareModels>;
}) {
  const { t } = useTranslation();
  const session = useSession();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [invalid, setInvalid] = useState(false);
  return (
    <Modal
      opened={flow.opened}
      onClose={() => flow.setOpened(false)}
      title={t("fmAddHeading")}
      size={700}
      closeOnClickOutside={false}
      closeButtonProps={{ "aria-label": t("close") }}
    >
      {!session.can(["dm:conf:manage"]) ? (
        <Permission />
      ) : (
        <form
          noValidate
          className="directory-form"
          onSubmit={(e) => {
            e.preventDefault();
            setInvalid(true);
            if (name && description)
              void flow.create(name, description).then((saved) => {
                if (saved) {
                  setName("");
                  setDescription("");
                  setInvalid(false);
                }
              });
          }}
        >
          <Stack>
            <Select
              label={t("deviceType")}
              value={flow.platform}
              disabled
              description={t("fmTypeHelp")}
              data={[
                { value: "ANDROID", label: "Android" },
                { value: "IOS", label: "iOS" },
                { value: "WINDOWS", label: "Windows" },
              ]}
            />
            <TextInput
              label={t("fmName")}
              aria-label={t("fmName")}
              placeholder="e.g., Pixel 8 Pro"
              description={t("fmNameHelp")}
              value={name}
              onChange={(e) => setName(e.currentTarget.value)}
              error={invalid && !name ? t("fmNameRequired") : undefined}
            />
            <Textarea
              label={t("description")}
              aria-label={t("description")}
              autosize
              minRows={2}
              maxRows={6}
              placeholder="e.g., Firmware for Pixel 8 Pro with July update"
              description={t("fmDescriptionHelp")}
              value={description}
              onChange={(e) => setDescription(e.currentTarget.value)}
              error={
                invalid && !description ? t("fmDescriptionRequired") : undefined
              }
            />
            <Group justify="end">
              <Button type="submit" loading={flow.busy}>
                {t("add")}
              </Button>
            </Group>
          </Stack>
        </form>
      )}
    </Modal>
  );
}
