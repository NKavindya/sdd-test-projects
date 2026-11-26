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
  Checkbox,
  Modal,
  Stack,
  TagsInput,
  TextInput,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { useTranslation } from "react-i18next";
import {
  assignAbmProfile,
  assignAbmUser,
  type AbmDevice,
} from "../../../services/api/enrollment";
import { actionFailure } from "../../../services/utils/errors";
export default function AssignmentForm({
  device,
  profileUuid,
  edit = false,
  close,
}: {
  device?: AbmDevice;
  profileUuid?: string;
  edit?: boolean;
  close: () => void;
}) {
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);
  const [username, setUsername] = useState(device?.username ?? "");
  const [uuid, setUuid] = useState("");
  const [serials, setSerials] = useState<string[]>([]);
  const [auth, setAuth] = useState(device?.requireBasicAuth ?? false);
  const [agent, setAgent] = useState(device?.requireAgentInstall ?? false);
  async function save() {
    setBusy(true);
    try {
      if (edit && device)
        await assignAbmUser({
          serial: [device.serial_number],
          username,
          requireBasicAuth: auth,
          requireAgentInstall: agent,
        });
      else
        await assignAbmProfile({
          profile_uuid: profileUuid ?? uuid,
          devices: device ? [device.serial_number] : serials,
        });
      notifications.show({
        title: t("success"),
        message: t(
          edit
            ? "abmEnrollmentUpdated"
            : profileUuid
              ? "abmProfileAdded"
              : "abmProfileAssigned",
        ),
        autoClose: 4000,
      });
      close();
    } catch (error) {
      notifications.show({
        title: t("error"),
        ...actionFailure(error, t("abmAssignError")),
      });
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal
      opened
      onClose={close}
      title={t("updateAbmProfile")}
      closeOnClickOutside={false}
      withCloseButton={!busy}
    >
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        <Stack>
          {edit ? (
            <>
              <TextInput
                label={t("assignedUsername")}
                placeholder={t("typeUsername")}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
              <Checkbox
                label={t("loginRequired")}
                checked={auth}
                onChange={(e) => setAuth(e.currentTarget.checked)}
              />
              <Checkbox
                label={t("agentInstallRequired")}
                checked={agent}
                onChange={(e) => setAgent(e.currentTarget.checked)}
              />
            </>
          ) : profileUuid ? (
            <TagsInput
              label={t("abmProfileUuid")}
              placeholder={t("typeDeviceSerials")}
              value={serials}
              onChange={setSerials}
              splitChars={[","]}
            />
          ) : (
            <TextInput
              label={t("abmProfileUuid")}
              placeholder={t("typeAbmUuid")}
              value={uuid}
              onChange={(e) => setUuid(e.target.value)}
            />
          )}
          <Button type="submit" loading={busy}>
            {t("save")}
          </Button>
        </Stack>
      </form>
    </Modal>
  );
}
