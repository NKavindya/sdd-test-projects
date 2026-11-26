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
import {
  ActionIcon,
  Button,
  FileButton,
  Group,
  Image,
  Modal,
  Radio,
  Stack,
  Text,
  TextInput,
  Tooltip,
} from "@mantine/core";
import { useState } from "react";
import { IconTrash } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import {
  fileData,
  type ThemeImage,
  type ThemeImageName,
} from "../../../services/platform/theme";
export default function ThemeImageInput({
  name,
  value,
  onChange,
  error,
}: {
  name: ThemeImageName;
  value: ThemeImage;
  onChange: (v: ThemeImage) => void;
  error?: string;
}) {
  const { t } = useTranslation();
  const [preview, setPreview] = useState(false);
  const label = t("pcImage" + name);
  return (
    <Stack gap="xs" className="theme-image">
      <Text fw={500} size="sm">
        {label}
      </Text>
      <Radio.Group
        value={value.source}
        onChange={(source) =>
          onChange({ ...value, source: source as "URL" | "BASE64" })
        }
        aria-label={label + " " + t("pcSource")}
      >
        <Group>
          <Tooltip label={t("pcUploadTooltip")}>
            <Radio value="BASE64" label={t("upload")} />
          </Tooltip>
          <Tooltip label={t("pcUrlTooltip")}>
            <Radio value="URL" label="URL" />
          </Tooltip>
        </Group>
      </Radio.Group>
      {value.source === "URL" ? (
        <TextInput
          aria-label={label + " URL"}
          placeholder={
            "https://images/" +
            (name === "logoIcon" ? "logo-icon" : name) +
            ".png"
          }
          value={value.url}
          onChange={(e) => onChange({ ...value, url: e.currentTarget.value })}
        />
      ) : (
        <>
          <Group>
            {value.content ? (
              <>
                <Button
                  variant="default"
                  h={92}
                  p={5}
                  aria-label={t("pcPreviewImage", { name: label })}
                  onClick={() => setPreview(true)}
                >
                  <Image src={value.preview} w={80} h={80} fit="contain" />
                </Button>
                <ActionIcon
                  aria-label={t("pcRemoveImage", { name: label })}
                  color="red"
                  variant="subtle"
                  onClick={() =>
                    onChange({ ...value, content: "", preview: "", name: "" })
                  }
                >
                  <IconTrash size={16} />
                </ActionIcon>
              </>
            ) : (
              <Tooltip label={t("pcImageUploadHint")}>
                <FileButton
                  accept="image/jpeg,image/png,image/gif,image/svg+xml"
                  onChange={(file) => {
                    if (file)
                      void fileData(file).then((data) =>
                        onChange({
                          ...value,
                          content: data.split(",")[1] ?? "",
                          preview: data,
                          name: file.name,
                        }),
                      );
                  }}
                >
                  {(props) => (
                    <Button {...props} variant="default" h={90} w={90}>
                      {t("select")}
                    </Button>
                  )}
                </FileButton>
              </Tooltip>
            )}
          </Group>
          <Text c="dimmed" size="xs">
            {t("pcImageHint" + name)}
          </Text>
        </>
      )}
      {name === "logoIcon" && (
        <Text c="dimmed" size="xs">
          {t("pcLogoIconHint")}
        </Text>
      )}
      {error && (
        <Text c="red" size="xs">
          {t(error)}
        </Text>
      )}
      <Modal
        opened={preview}
        onClose={() => setPreview(false)}
        title={value.name}
        closeButtonProps={{ "aria-label": t("close") }}
      >
        <Image src={value.preview} w="100%" />
      </Modal>
    </Stack>
  );
}
