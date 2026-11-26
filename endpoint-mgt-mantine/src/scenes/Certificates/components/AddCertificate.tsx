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
import { Button, Group, Modal, Stack, Text, TextInput } from "@mantine/core";
import { Dropzone } from "@mantine/dropzone";
import { IconUpload } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { createCertificate } from "../../../services/api/certificates";
import { pemBody } from "../../../services/certificates/types";
import {
  directoryFailure,
  directorySuccess,
} from "../../../components/Directory/feedback";
export default function AddCertificate({
  onClose,
  onSaved,
}: {
  onClose: () => void;
  onSaved: () => void;
}) {
  const { t } = useTranslation();
  const [serial, setSerial] = useState("");
  const [pem, setPem] = useState("");
  const [filename, setFilename] = useState("");
  const [touched, setTouched] = useState(false);
  const [fileTouched, setFileTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  return (
    <Modal
      opened
      onClose={() => {
        if (!busy) onClose();
      }}
      closeOnClickOutside={false}
      closeOnEscape={!busy}
      closeButtonProps={{ "aria-label": t("close"), disabled: busy }}
      title={t("addCertificateTitle")}
    >
      <form
        noValidate
        onSubmit={async (event) => {
          event.preventDefault();
          setTouched(true);
          setFileTouched(true);
          if (!serial || !pem) return;
          setBusy(true);
          try {
            await createCertificate(serial, pem);
            directorySuccess("certificateAdded");
            onSaved();
          } catch (e) {
            directoryFailure(e, "certificateCreateError");
          } finally {
            setBusy(false);
          }
        }}
      >
        <Stack>
          <TextInput
            label={t("certificateSerialLabel")}
            placeholder={t("certificateSerialPlaceholder")}
            required
            disabled={busy}
            value={serial}
            onChange={(e) => setSerial(e.currentTarget.value)}
            onBlur={() => setTouched(true)}
            error={touched && !serial ? t("certificateSerialLabel") : undefined}
          />
          <Text size="sm" fw={500}>
            {t("certificate")}
          </Text>
          <Dropzone
            multiple={false}
            maxFiles={1}
            disabled={busy}
            aria-label={t("certificateUploadHint")}
            onDrop={(files) => {
              setFileTouched(true);
              const file = files[0];
              if (!file) return;
              setFilename(file.name);
              void file
                .text()
                .then((value) => setPem(pemBody(value)))
                .catch((e) => directoryFailure(e, "certificateFileError"));
            }}
          >
            <Stack align="center" gap="xs" py="md">
              <IconUpload size={32} />
              <Text ta="center" size="sm">
                {filename || t("certificateUploadHint")}
              </Text>
            </Stack>
          </Dropzone>
          {fileTouched && !pem && (
            <Text size="xs" c="red" role="alert">
              {t("certificateRequired")}
            </Text>
          )}
          <Group justify="end">
            <Button type="submit" loading={busy} disabled={!serial || !pem}>
              {t("save")}
            </Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  );
}
