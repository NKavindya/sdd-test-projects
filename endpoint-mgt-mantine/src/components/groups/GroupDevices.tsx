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
import { useCallback, useState } from "react";
import { ActionIcon, Button, Group, Modal, Tabs, Tooltip } from "@mantine/core";
import { IconClearAll } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { useSession } from "../../contexts/SessionContext";
import type { DeviceGroup } from "../../services/groups/types";
import { defaultGroup } from "../../services/groups/types";
import type { DeviceQuery } from "../../services/api/devices";
import { changeGroupDevices, groupDevices } from "../../services/api/groups";
import ScopedDevices, {
  type DeviceSelection,
} from "../Directory/ScopedDevices";
import ConfirmAction from "../Directory/ConfirmAction";
import { directoryFailure, directorySuccess } from "../Directory/feedback";
export default function GroupDevices({
  group,
  onClose,
}: {
  group: DeviceGroup;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const session = useSession();
  const [tab, setTab] = useState("assigned");
  const [busy, setBusy] = useState(false);
  const assigned = useCallback(
    (q: DeviceQuery, signal: AbortSignal) => groupDevices(group.id, q, signal),
    [group.id],
  );
  const reserved = defaultGroup(group.name);
  async function save(remove: boolean, selection: DeviceSelection) {
    if (!selection.chosen.length) {
      directoryFailure(null, "selectDevicesToAssign");
      return;
    }
    setBusy(true);
    try {
      await changeGroupDevices(group.id, selection.chosen, remove);
      directorySuccess(remove ? "groupDevicesRemoved" : "groupDevicesAdded");
      selection.reload();
      if (!remove) onClose();
    } catch (e) {
      directoryFailure(
        e,
        remove ? "groupDevicesRemoveError" : "groupDevicesAddError",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal
      opened
      onClose={onClose}
      closeButtonProps={{ "aria-label": t("close") }}
      title={t("groupDevicesTitle")}
      size="80%"
      closeOnClickOutside={false}
    >
      <Tabs value={tab} onChange={(v) => setTab(v ?? "assigned")} mb="md">
        <Tabs.List>
          <Tabs.Tab value="assigned">{t("alreadyAssignedDevices")}</Tabs.Tab>
          {!reserved && session.can(["gm:devices:add"]) && (
            <Tabs.Tab value="assign">{t("assignNewDevices")}</Tabs.Tab>
          )}
        </Tabs.List>
      </Tabs>
      <ScopedDevices
        key={tab}
        filters={tab === "assign" ? { excludeGroupId: String(group.id) } : {}}
        loadOverride={tab === "assigned" ? assigned : undefined}
        persistSelection={tab === "assign"}
        emptyTitle={
          tab === "assigned" ? "groupAssignedEmpty" : "tagAvailableEmpty"
        }
        emptyHint={
          tab === "assigned" ? "groupAssignedHint" : "tagAvailableHint"
        }
        emptyAction={tab === "assigned" ? "" : "assignNewDevicesToGroup"}
        onEmptyAction={
          tab === "assigned" && !reserved && session.can(["gm:devices:add"])
            ? () => setTab("assign")
            : undefined
        }
        extra={
          tab === "assigned" && !reserved && session.can(["gm:devices:remove"])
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
                        className="entgra-bulk-action"
                        radius="xl"
                        size={40}
                        variant="subtle"
                        aria-label={t("removeFromGroup")}
                        disabled={
                          !selection.chosen.length || selection.global || busy
                        }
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
                  <ConfirmAction onConfirm={() => save(false, selection)}>
                    {(open) => (
                      <Button
                        loading={busy}
                        disabled={!selection.chosen.length}
                        onClick={open}
                      >
                        {t("assignDevices")}
                      </Button>
                    )}
                  </ConfirmAction>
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
