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
  Divider,
  Group,
  Modal,
  Stack,
  Text,
  TextInput,
  Tooltip,
} from "@mantine/core";
import { Dropzone } from "@mantine/dropzone";
import { useTranslation } from "react-i18next";
import dayjs from "dayjs";
import { admxNamespace, admxPayload } from "../../../services/platform/admx";
import { fileData } from "../../../services/platform/theme";
import { directoryFailure } from "../../../components/Directory/feedback";
import type { useAdmx } from "../hooks/useAdmx";
export default function AdmxImport({
  flow,
}: {
  flow: ReturnType<typeof useAdmx>;
}) {
  const { t } = useTranslation();
  const [file, setFile] = useState<File>();
  const [namespace, setNamespace] = useState("");
  const [feature, setFeature] = useState("");
  const [uri, setUri] = useState("");
  const [invalid, setInvalid] = useState(false);
  const choose = async (file: File) => {
    try {
      setNamespace(admxNamespace(await file.text()));
      setFile(file);
    } catch (e) {
      setNamespace("");
      setFile(undefined);
      directoryFailure(e, "admxNamespaceError");
    }
  };
  const submit = async () => {
    setInvalid(true);
    if (!file || !feature || !uri) return;
    let payload;
    try {
      payload = admxPayload(
        file.name,
        namespace,
        feature,
        uri,
        (await fileData(file)).split(",")[1],
        dayjs().format("YYYY-MM-DD"),
      );
    } catch (e) {
      directoryFailure(e, "admxProcessingError");
      return;
    }
    if (await flow.create(payload)) {
      setFile(undefined);
      setNamespace("");
      setFeature("");
      setUri("");
      setInvalid(false);
    }
  };
  return (
    <Modal
      opened={flow.opened}
      onClose={() => flow.setOpened(false)}
      title={t("admxModal")}
      size={800}
      closeOnClickOutside={false}
      closeButtonProps={{ "aria-label": t("close") }}
    >
      <form
        noValidate
        className="directory-form"
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <Stack>
          <Divider label={t("admxImportSettings")} />
          <Tooltip label={t("admxFileHelp")}>
            <Text fw={500}>{t("admxFile")}</Text>
          </Tooltip>
          <Dropzone
            multiple={false}
            disabled={flow.busy}
            onDrop={(files) => {
              if (files[0]) void choose(files[0]);
            }}
          >
            <Text p="xl" ta="center">
              {t("admxDrop")}
            </Text>
          </Dropzone>
          {file && (
            <Group>
              <Text>{file.name}</Text>
              <Button
                variant="subtle"
                onClick={() => {
                  setFile(undefined);
                  setNamespace("");
                }}
              >
                {t("remove")}
              </Button>
            </Group>
          )}
          {invalid && !file && <Text c="red">{t("admxFileRequired")}</Text>}
          <TextInput
            label={t("admxFeature")}
            aria-label={t("admxFeature")}
            placeholder="Ex: Firefox"
            description={t("admxFeatureHelp")}
            value={feature}
            onChange={(e) => setFeature(e.currentTarget.value)}
            error={invalid && !feature ? t("admxFeatureRequired") : undefined}
          />
          <TextInput
            label={t("admxUri")}
            aria-label={t("admxUri")}
            placeholder="./Device/Vendor/MSFT/Policy/Config/FIreFox~Policy~FireFox"
            description={t("admxUriHelp")}
            value={uri}
            onChange={(e) => setUri(e.currentTarget.value)}
            error={invalid && !uri ? t("admxUriRequired") : undefined}
          />
          <Group justify="end">
            <Button type="submit" loading={flow.busy}>
              {t("save")}
            </Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  );
}
