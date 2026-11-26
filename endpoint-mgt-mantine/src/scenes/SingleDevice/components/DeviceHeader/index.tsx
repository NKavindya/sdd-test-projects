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
  Anchor,
  Breadcrumbs,
  Button,
  Group,
  Modal,
  Paper,
  Stack,
  Text,
  Title,
} from "@mantine/core";
import { IconPencil } from "@tabler/icons-react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useSession } from "../../../../contexts/SessionContext";
import type { DeviceDetails } from "../../../../services/api/singleDevice";
import { relativeTime } from "../../../../services/utils/dates";
import PlatformIcon from "../../../../components/devices/PlatformIcon";
import DeviceRenameInline from "../../../Devices/components/DeviceRenameInline";
export default function DeviceHeader({
  device,
  onReload,
}: {
  device: DeviceDetails;
  onReload: () => void;
}) {
  const { t, i18n } = useTranslation();
  const session = useSession();
  const [modal, setModal] = useState<"groups" | "tags" | null>(null);
  const [rename, setRename] = useState(false);
  const date = device.enrolmentInfo.dateOfEnrolment;
  const updated = device.enrolmentInfo.dateOfLastUpdate;
  return (
    <Paper p="lg" mb="md">
      <Stack>
        <Breadcrumbs>
          <Anchor component={Link} to="/">
            {t("home")}
          </Anchor>
          <Anchor component={Link} to="/devices">
            {t("devices")}
          </Anchor>
          <Text>{device.name}</Text>
        </Breadcrumbs>
        <Group>
          <PlatformIcon type={device.type} size={36} />
          <Title order={1} fw={400}>
            {t("ownedDevice", {
              owner: device.enrolmentInfo.owner,
              name: device.name,
            })}
          </Title>
          {rename ? (
            <DeviceRenameInline
              device={device}
              onCancel={() => setRename(false)}
              onDone={onReload}
            />
          ) : (
            <Anchor
              component="button"
              aria-label={t("editDevice")}
              onClick={() => setRename(true)}
            >
              <IconPencil size={18} />
            </Anchor>
          )}
        </Group>
        {updated && (
          <Text size="xs" c="dimmed">
            {new Date(updated).toLocaleString(i18n.language.slice(0, 2), {
              dateStyle: "full",
              timeStyle: "short",
            }) +
              " (" +
              relativeTime(updated, i18n.language) +
              ")"}
          </Text>
        )}
        <Group gap="xl">
          {[
            [t("owner"), device.enrolmentInfo.owner],
            [t("ownership"), device.enrolmentInfo.ownership],
            [t("deviceType"), device.type],
            [t("osVersion"), device.deviceInfo?.osVersion],
            [
              t("enrollmentDate"),
              date
                ? new Date(date).toLocaleDateString(i18n.language.slice(0, 2))
                : undefined,
            ],
          ]
            .filter(([, value]) => value)
            .map(([label, value]) => (
              <Text size="sm" key={label}>
                {label}: {value}
              </Text>
            ))}
        </Group>
        <Group>
          <Button
            variant="subtle"
            onClick={() => setModal("groups")}
            disabled={!session.can(["gm:groups:device:view"])}
          >
            {t("groups")}
          </Button>
          <Button variant="subtle" onClick={() => setModal("tags")}>
            {t("tags")}
          </Button>
        </Group>
      </Stack>
      {modal && (
        <Modal
          opened
          onClose={() => setModal(null)}
          title={t(modal === "groups" ? "relatedGroups" : "relatedTags")}
          centered
        >
          <Stack>
            {modal === "tags" ? (
              device.enrolmentInfo.tags?.length ? (
                device.enrolmentInfo.tags.map((tag) => (
                  <Text key={tag}>{tag}</Text>
                ))
              ) : (
                <Text>{t("noDeviceTags")}</Text>
              )
            ) : (
              <Text>{t("contractUnavailable")}</Text>
            )}
          </Stack>
        </Modal>
      )}
    </Paper>
  );
}
