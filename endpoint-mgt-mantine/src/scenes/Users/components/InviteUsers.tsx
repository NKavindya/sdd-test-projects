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
  Group,
  Modal,
  MultiSelect,
  Stack,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { useTranslation } from "react-i18next";
import { inviteUsers } from "../../../services/api/users";
import { directoryFailure } from "../../../components/Directory/feedback";
const platforms = [
  {
    key: "android",
    label: "Android",
    options: ["BYOD", "COPE", "COSU", "FULLY_MANAGED", "GOOGLE_WORK_PROFILE"],
  },
  { key: "ios", label: "iOS", options: ["BYOD", "ABM"] },
  { key: "windows", label: "Windows", options: ["WINDOWS"] },
  { key: "macos", label: "Mac OS", options: ["MACOS"] },
];
export default function InviteUsers({
  usernames,
  onClose,
}: {
  usernames: string[];
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const [checked, setChecked] = useState<string[]>([]);
  const [types, setTypes] = useState<Record<string, string[]>>({});
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  return (
    <Modal
      closeButtonProps={{ "aria-label": t("close") }}
      opened
      onClose={onClose}
      title={t("selectEnrollmentTypes")}
      closeOnClickOutside={false}
    >
      <Stack>
        {error && <Alert color="red">{t("inviteEnrollmentRequired")}</Alert>}
        {platforms.map((p) => (
          <Stack key={p.key} gap="xs">
            <Checkbox
              label={p.label}
              checked={checked.includes(p.key)}
              onChange={(e) => {
                const value = e.currentTarget.checked;
                setChecked((old) =>
                  value ? [...old, p.key] : old.filter((x) => x !== p.key),
                );
              }}
            />
            <MultiSelect
              aria-label={p.label + " " + t("enrollmentTypes")}
              disabled={!checked.includes(p.key)}
              placeholder={t("selectEnrollmentType")}
              data={p.options.map((value) => ({
                value,
                label:
                  value === "COSU"
                    ? "COSU(KIOSK)"
                    : value === "WINDOWS"
                      ? "Windows"
                      : value === "MACOS"
                        ? "MacOS"
                        : value,
              }))}
              value={types[p.key] ?? []}
              onChange={(v) => setTypes((old) => ({ ...old, [p.key]: v }))}
            />
          </Stack>
        ))}
        <Group justify="end">
          <Button
            loading={busy}
            onClick={async () => {
              if (!checked.length || checked.some((p) => !types[p]?.length)) {
                setError(true);
                return;
              }
              setBusy(true);
              try {
                await inviteUsers(
                  usernames,
                  checked.map((deviceType) => ({
                    deviceType,
                    enrollmentType: types[deviceType],
                  })),
                );
                notifications.show({
                  title: t("done"),
                  message: t("usersInvited"),
                  color: "green",
                  autoClose: 4000,
                });
                onClose();
              } catch (e) {
                directoryFailure(e, "usersInviteError");
              } finally {
                setBusy(false);
              }
            }}
          >
            {t("send")}
          </Button>
        </Group>
      </Stack>
    </Modal>
  );
}
