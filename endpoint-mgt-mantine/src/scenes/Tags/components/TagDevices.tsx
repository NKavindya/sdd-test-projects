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
import { ActionIcon, Button, Group, Modal, Tabs, Tooltip } from "@mantine/core";
import { IconClearAll } from "@tabler/icons-react";
import { notifications } from "@mantine/notifications";
import { useTranslation } from "react-i18next";
import type { Tag } from "../../../services/directory/types";
import { mapTag } from "../../../services/api/tags";
import ScopedDevices, {
  type DeviceSelection,
} from "../../../components/Directory/ScopedDevices";
import ConfirmAction from "../../../components/Directory/ConfirmAction";
import { directoryFailure } from "../../../components/Directory/feedback";
export default function TagDevices({
  tag,
  onClose,
}: {
  tag: Tag;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const [tab, setTab] = useState("assigned");
  const [busy, setBusy] = useState(false);
  async function save(remove: boolean, selection: DeviceSelection) {
    if (!selection.chosen.length) {
      notifications.show({
        title: t("noDevicesSelected"),
        message: t("selectDevicesToAssign"),
        color: "red",
        autoClose: 4000,
      });
      return;
    }
    if (new Set(selection.chosen.map((d) => d.type)).size !== 1) {
      notifications.show({
        title: t("error"),
        message: t("tagMixedTypes"),
        color: "red",
        autoClose: 5000,
      });
      return;
    }
    setBusy(true);
    try {
      await mapTag(
        remove,
        selection.chosen.map((d) => d.deviceIdentifier),
        selection.chosen[0].type,
        tag.name,
      );
      notifications.show({
        title: t("done"),
        message: t(remove ? "tagDevicesRemoved" : "tagDevicesAdded"),
        color: "green",
        autoClose: 4000,
      });
      selection.reload();
      if (!remove) onClose();
    } catch (e) {
      directoryFailure(e, "tagMappingError");
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal
      closeButtonProps={{ "aria-label": t("close") }}
      opened
      onClose={onClose}
      title={t("tagDevicesTitle")}
      size="80%"
      closeOnClickOutside={false}
    >
      <Tabs value={tab} onChange={(v) => setTab(v ?? "assigned")} mb="md">
        <Tabs.List>
          <Tabs.Tab value="assigned">{t("alreadyAssignedDevices")}</Tabs.Tab>
          <Tabs.Tab value="assign">{t("assignNewDevices")}</Tabs.Tab>
        </Tabs.List>
      </Tabs>
      <ScopedDevices
        persistSelection={tab === "assign"}
        key={tab}
        filters={
          tab === "assigned"
            ? { tag: tag.name }
            : { excludeTagId: String(tag.id) }
        }
        emptyTitle={
          tab === "assigned" ? "tagAssignedEmpty" : "tagAvailableEmpty"
        }
        emptyHint={tab === "assigned" ? "tagAssignedHint" : "tagAvailableHint"}
        emptyAction={
          tab === "assigned" ? "assignDevicesToTag" : "assignNewDevicesToGroup"
        }
        onEmptyAction={tab === "assigned" ? () => setTab("assign") : undefined}
        extra={
          tab === "assigned"
            ? (selection) => (
                <ConfirmAction onConfirm={() => save(true, selection)}>
                  {(open) => (
                    <Tooltip
                      label={t(
                        selection.chosen.length
                          ? "tagRemoveDevice"
                          : "removeDeviceSelectionHint",
                      )}
                    >
                      <ActionIcon
                        variant="subtle"
                        disabled={
                          !selection.chosen.length || selection.global || busy
                        }
                        aria-label={t("tagRemoveDevice")}
                        onClick={open}
                      >
                        <IconClearAll size={20} />
                      </ActionIcon>
                    </Tooltip>
                  )}
                </ConfirmAction>
              )
            : undefined
        }
        footer={
          tab === "assign"
            ? (selection) => (
                <Group justify="end">
                  <Button
                    loading={busy}
                    onClick={() => void save(false, selection)}
                  >
                    {t("assignDevices")}
                  </Button>
                </Group>
              )
            : undefined
        }
      />
      <Group justify="end" mt="lg">
        <Button variant="default" onClick={onClose}>
          {t("cancel")}
        </Button>
        <Button onClick={onClose}>{t("ok")}</Button>
      </Group>
    </Modal>
  );
}
