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
import { Alert, Button, Group, Modal, Stack, Text } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { useTranslation } from "react-i18next";
import {
  applyPolicyChanges,
  policyAction,
} from "../../../services/api/policies";
import { actionFailure } from "../../../services/utils/errors";
import type { Policy } from "../../../services/policies/types";
export type PolicyAction = "remove" | "activate" | "deactivate" | "apply";
export default function PolicyConfirm({
  action,
  selected = [],
  close,
  done,
}: {
  action: PolicyAction;
  selected?: Policy[];
  close: () => void;
  done: () => void;
}) {
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);
  const [invalid, setInvalid] = useState(false);
  const blocked =
    action === "remove" || action === "activate"
      ? selected.some((p) => p.active)
      : action === "deactivate"
        ? !selected.some((p) => p.active)
        : false;
  async function confirm() {
    if (blocked) {
      setInvalid(true);
      return;
    }
    setBusy(true);
    try {
      if (action === "apply") await applyPolicyChanges();
      else
        await policyAction(
          action,
          selected.map((p) => p.id),
        );
      notifications.show({
        title: t("success"),
        message: t("policyActionSuccess_" + action),
      });
      done();
      close();
    } catch (error) {
      notifications.show({
        title: t("error"),
        ...actionFailure(error, t("policyActionError_" + action)),
      });
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal
      opened
      title={t("policyAction_" + action)}
      onClose={close}
      closeOnClickOutside={!busy}
      closeOnEscape={!busy}
      withCloseButton={!busy}
    >
      <Stack>
        <Text>{t("policyConfirm_" + action)}</Text>
        {invalid && (
          <Alert color="yellow">
            {t(
              action === "deactivate"
                ? "policyInactiveWarning"
                : "policyActiveWarning",
            )}
          </Alert>
        )}
        <Group justify="end">
          <Button variant="default" onClick={close} disabled={busy}>
            {t("cancel")}
          </Button>
          <Button
            color={action === "remove" ? "red" : undefined}
            loading={busy}
            onClick={() => void confirm()}
          >
            {t("ok")}
          </Button>
        </Group>
      </Stack>
    </Modal>
  );
}
