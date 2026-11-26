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
  ActionIcon,
  Button,
  Group,
  Modal,
  Stack,
  Text,
  Tooltip,
} from "@mantine/core";
import { IconTrash } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { deleteCertificate } from "../../../services/api/certificates";
import {
  certificateConfirmation,
  type Certificate,
} from "../../../services/certificates/types";
import {
  directoryFailure,
  directorySuccess,
} from "../../../components/Directory/feedback";
export default function CertificateDelete({
  certificate,
  onReload,
}: {
  certificate: Certificate;
  onReload: () => void;
}) {
  const { t } = useTranslation();
  const [opened, setOpened] = useState(false);
  const [busy, setBusy] = useState(false);
  const kind = certificateConfirmation(certificate);
  return (
    <>
      <Tooltip label={t("deleteCertificate")}>
        <ActionIcon
          color="red"
          variant="subtle"
          aria-label={t("deleteCertificate")}
          onClick={() => setOpened(true)}
        >
          <IconTrash size={16} />
        </ActionIcon>
      </Tooltip>
      <Modal
        opened={opened}
        onClose={() => {
          if (!busy) setOpened(false);
        }}
        closeButtonProps={{ "aria-label": t("close"), disabled: busy }}
        closeOnClickOutside={false}
        closeOnEscape={!busy}
        title={t("areYouSure")}
      >
        <Stack>
          {kind === "ios" ? (
            <Text>{t("certificateIosDeleteWarning")}</Text>
          ) : kind === "device" ? (
            <>
              <Text>
                {t("certificateDeviceDeleteWarning", {
                  id: certificate.deviceIdentifier,
                })}
              </Text>
              <Text>{t("certificateDeleteProceed")}</Text>
            </>
          ) : null}
          <Group justify="end">
            <Button
              variant="default"
              disabled={busy}
              onClick={() => setOpened(false)}
            >
              {t("cancel")}
            </Button>
            <Button
              color="red"
              loading={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  await deleteCertificate(certificate.serialNumber);
                  directorySuccess("certificateDeleted");
                  setOpened(false);
                  onReload();
                } catch (e) {
                  directoryFailure(e, "certificateDeleteError");
                } finally {
                  setBusy(false);
                }
              }}
            >
              {t("ok")}
            </Button>
          </Group>
        </Stack>
      </Modal>
    </>
  );
}
