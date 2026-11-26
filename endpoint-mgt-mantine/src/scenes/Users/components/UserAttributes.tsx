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
  ActionIcon,
  Alert,
  Button,
  Group,
  Modal,
  PasswordInput,
  Select,
  Stack,
  Text,
  TextInput,
} from "@mantine/core";
import { IconMinus, IconPlus } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { getUserClaims, saveUserClaims } from "../../../services/api/users";
import {
  directoryFailure,
  directorySuccess,
} from "../../../components/Directory/feedback";
export default function UserAttributes({
  username,
  onClose,
}: {
  username: string;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const [section, setSection] = useState("vpp");
  return (
    <Modal
      closeButtonProps={{ "aria-label": t("close") }}
      opened
      onClose={onClose}
      title={t("deviceAttributesTitle")}
      size="40%"
      closeOnClickOutside={false}
    >
      <Stack>
        <Select
          label={t("selectDeviceAttribute")}
          value={section}
          onChange={(v) => setSection(v ?? "vpp")}
          data={[
            { value: "vpp", label: t("vppCredentials") },
            { value: "claims", label: t("deviceProperties") },
          ]}
        />
        {section === "claims" ? (
          <Claims username={username} onClose={onClose} />
        ) : (
          <>
            <Alert color="yellow">{t("vppConfigurationWarning")}</Alert>
            <TextInput label={t("clientUserId")} required />
            <TextInput label={t("email")} required />
            <TextInput label={t("appleId")} />
            <PasswordInput label={t("password")} />

            <Group justify="end">
              <Button disabled>{t("submit")}</Button>
            </Group>
          </>
        )}
      </Stack>
    </Modal>
  );
}
function Claims({
  username,
  onClose,
}: {
  username: string;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const [claims, setClaims] = useState([""]);
  const [errors, setErrors] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    getUserClaims(username, controller.signal)
      .then((data) => {
        const raw = data["http://wso2.org/claims/devices"];
        if (raw) {
          const values: unknown = JSON.parse(raw);
          if (
            Array.isArray(values) &&
            values.every((x) => typeof x === "string")
          )
            setClaims(values.length ? values : [""]);
        }
      })
      .catch((e) => {
        if (!controller.signal.aborted)
          directoryFailure(e, "userClaimsLoadError");
      });
    return () => controller.abort();
  }, [username]);
  return (
    <Stack>
      <Text>{t("externalDeviceIntro")}</Text>
      {claims.map((value, i) => (
        <Group key={i} align="start">
          <TextInput
            label={t("deviceMac")}
            value={value}
            w="60%"
            onChange={(e) => {
              const next = e.currentTarget.value;
              setClaims((old) => old.map((v, n) => (n === i ? next : v)));
            }}
            error={errors && !value.trim() ? t("deviceMacRequired") : undefined}
          />
          {claims.length > 1 && (
            <ActionIcon
              mt={28}
              variant="subtle"
              aria-label={t("removeField")}
              onClick={() => setClaims((old) => old.filter((_, n) => n !== i))}
            >
              <IconMinus size={16} />
            </ActionIcon>
          )}
        </Group>
      ))}
      <Button
        variant="dashed"
        leftSection={<IconPlus size={16} />}
        onClick={() => setClaims((old) => [...old, ""])}
      >
        {t("addField")}
      </Button>
      <Group justify="end">
        <Button
          loading={busy}
          onClick={async () => {
            setErrors(true);
            if (claims.some((v) => !v.trim())) return;
            setBusy(true);
            try {
              await saveUserClaims(username, claims);
              directorySuccess("userClaimsUpdated");
              onClose();
            } catch (e) {
              directoryFailure(e, "userClaimsUpdateError");
            } finally {
              setBusy(false);
            }
          }}
        >
          {t("submit")}
        </Button>
      </Group>
    </Stack>
  );
}
