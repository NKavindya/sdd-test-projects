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
import { useState, type ReactNode } from "react";
import {
  ActionIcon,
  Button,
  Checkbox,
  Group,
  Menu,
  Popover,
  Stack,
  Text,
  Tooltip,
} from "@mantine/core";
import {
  IconTrash,
  IconX,
  IconHierarchy,
  IconSettings,
  IconUser,
  IconTag,
} from "@tabler/icons-react";
import { notifications } from "@mantine/notifications";
import { useTranslation } from "react-i18next";
import { useSession } from "../../../../contexts/SessionContext";
import {
  disenrollDevices,
  permanentlyDeleteDevices,
  removeDevice,
  type Device,
} from "../../../../services/api/devices";
import TypedConfirmation from "../../../../components/TypedConfirmation";
import DeviceSelectionModal from "../DeviceSelectionModal";
import AssignmentModal, { type AssignmentKind } from "./AssignmentModal";
import "../../../../components/Directory/search-filter.css";
import { actionFailure } from "../../../../services/utils/errors";
export default function DevicesBulkBar({
  chosen,
  global,
  loading,
  onGlobal,
  onClear,
  onOperations,
  onReload,
  extra,
}: {
  chosen: Device[];
  global: boolean;
  loading: boolean;
  onGlobal: (selection: {
    mode: "All" | "Custom";
    include: string[];
    exclude: string[];
  }) => void;
  onClear: () => void;
  onOperations: () => void;
  onReload: () => void;
  extra?: ReactNode;
}) {
  const { t } = useTranslation();
  const session = useSession();
  const [selectionModal, setSelectionModal] = useState(false);
  const [danger, setDanger] = useState(false);
  const [confirm, setConfirm] = useState<"disenroll" | "delete" | null>(null);
  const [assignment, setAssignment] = useState<AssignmentKind | null>(null);
  const [busy, setBusy] = useState(false);
  const disabled = loading || !chosen.length || global;
  const pending =
    chosen.length > 0 &&
    chosen.every(
      (device) => device.enrolmentInfo.status === "DISENROLLMENT_REQUESTED",
    );
  const removable =
    chosen.length > 0 &&
    chosen.every((device) =>
      ["REMOVED", "DISENROLLMENT_REQUESTED"].includes(
        device.enrolmentInfo.status,
      ),
    );
  function sameType() {
    if (new Set(chosen.map((device) => device.type)).size > 1) {
      notifications.show({
        title: t("label_there_was_a_problem"),
        message: t("label_multiple_device_types_selected"),
        color: "red",
      });
      return false;
    }
    return true;
  }
  async function submit() {
    setBusy(true);
    try {
      if (confirm === "delete") await permanentlyDeleteDevices(chosen);
      else if (pending) for (const device of chosen) await removeDevice(device);
      else await disenrollDevices(chosen);
      notifications.show({
        title: t("success"),
        message: t(
          confirm === "delete"
            ? "device_deleteDeviceSuccess"
            : "disenrollSuccess",
          {
            devices: chosen
              .map(
                (device) =>
                  "'" + device.name + "' (" + device.deviceIdentifier + ")",
              )
              .join(", "),
          },
        ),
        color: "green",
      });
      setConfirm(null);
      onClear();
      onReload();
    } catch (error) {
      notifications.show({
        title: t("error"),
        ...actionFailure(error, t("deviceActionError")),
        autoClose: 10000,
      });
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <Group className="entgra-bulk-bar" gap={0} aria-label={t("bulkActions")}>
        <Tooltip
          label={t("selectionExplanation")}
          multiline
          w={320}
          position="bottom"
        >
          <Checkbox
            className="entgra-bulk-selection"
            aria-label={t("deviceSelectionOptions")}
            checked={global}
            onChange={() => {
              if (global) onClear();
              else setSelectionModal(true);
            }}
          />
        </Tooltip>
        {extra}
        {session.can(["dm:admin:devices:permanent-delete"]) && (
          <Tooltip label={t("permanentDelete")} position="bottom">
            <ActionIcon
              className="entgra-bulk-action"
              aria-label={t("permanentDelete")}
              variant="subtle"
              radius="xl"
              disabled={disabled || !removable}
              onClick={() => setConfirm("delete")}
            >
              <IconTrash size={18} />
            </ActionIcon>
          </Tooltip>
        )}
        <Popover
          opened={danger}
          onChange={setDanger}
          width={300}
          position="bottom"
        >
          <Popover.Target>
            <Tooltip
              label={t(pending ? "removeDevice" : "disenrollDevice")}
              position="bottom"
            >
              <ActionIcon
                className="entgra-bulk-action"
                aria-label={t(pending ? "removeDevice" : "disenrollDevice")}
                variant="subtle"
                radius="xl"
                disabled={disabled}
                onClick={() => setDanger((value) => !value)}
              >
                <IconX size={18} />
              </ActionIcon>
            </Tooltip>
          </Popover.Target>
          <Popover.Dropdown>
            <Stack>
              <Text fw={500}>{t("dangerZone")}</Text>
              <Text size="sm">
                {t(pending ? "removeDanger" : "disenrollDanger")}
              </Text>
              <Group justify="flex-end">
                <Button
                  size="xs"
                  variant="default"
                  onClick={() => setDanger(false)}
                >
                  {t("cancel")}
                </Button>
                <Button
                  size="xs"
                  color="red"
                  onClick={() => {
                    setDanger(false);
                    setConfirm("disenroll");
                  }}
                >
                  {t(pending ? "removeDevice" : "disenrollDevice")}
                </Button>
              </Group>
            </Stack>
          </Popover.Dropdown>
        </Popover>
        <Tooltip
          label={t("device_bulk_operation_valid_tooltip")}
          position="bottom"
        >
          <ActionIcon
            className="entgra-bulk-action"
            aria-label={t("assignGroups")}
            variant="subtle"
            radius="xl"
            disabled={
              disabled ||
              !session.can([["gm:devices:assign", "gm:devices:add"]])
            }
            onClick={() => setAssignment("groups")}
          >
            <IconHierarchy size={18} />
          </ActionIcon>
        </Tooltip>
        <Tooltip label={t("label_addOperations")} position="bottom">
          <ActionIcon
            className="entgra-bulk-action"
            aria-label={t("operations")}
            variant="subtle"
            radius="xl"
            disabled={
              loading ||
              (!global && !chosen.length) ||
              !session.can(["dm:devices:ops:view"])
            }
            onClick={() => {
              if (global || sameType()) onOperations();
            }}
          >
            <IconSettings size={18} />
          </ActionIcon>
        </Tooltip>
        {session.can(["dm:admin:enrollment:update"]) && (
          <Tooltip label={t("updateEnrollment")} position="bottom">
            <ActionIcon
              className="entgra-bulk-action"
              aria-label={t("updateEnrollment")}
              variant="subtle"
              radius="xl"
              disabled={disabled}
              onClick={() => setAssignment("owner")}
            >
              <IconUser size={18} />
            </ActionIcon>
          </Tooltip>
        )}
        <Menu position="bottom-start">
          <Menu.Target>
            <ActionIcon
              className="entgra-bulk-action"
              aria-label={t("tags")}
              variant="subtle"
              radius="xl"
              disabled={disabled}
            >
              <IconTag size={18} />
            </ActionIcon>
          </Menu.Target>
          <Menu.Dropdown>
            <Menu.Item
              disabled={!session.can(["tm:tags:mapping:create"])}
              onClick={() => {
                if (sameType()) setAssignment("assignTags");
              }}
            >
              {t("assignTags")}
            </Menu.Item>
            <Menu.Item
              disabled={!session.can(["tm:tags:mapping:delete"])}
              onClick={() => {
                if (sameType()) setAssignment("unassignTags");
              }}
            >
              {t("unassignTags")}
            </Menu.Item>
          </Menu.Dropdown>
        </Menu>
      </Group>
      {selectionModal && (
        <DeviceSelectionModal
          onClose={() => setSelectionModal(false)}
          onConfirm={(selection) => {
            onGlobal(selection);
            setSelectionModal(false);
          }}
        />
      )}
      {confirm && (
        <TypedConfirmation
          title={t(
            confirm === "delete"
              ? "delete"
              : pending
                ? "removeThisDevice"
                : "disenrollThisDevice",
          )}
          body={t(
            confirm === "delete"
              ? "permanentDeleteWarning"
              : "disenrollWarning",
          )}
          extra={pending ? t("pendingDisenrollWarning") : undefined}
          phrase={session.username}
          confirmLabel={t(
            confirm === "delete"
              ? "delete"
              : pending
                ? "removeDevice"
                : "disenrollDevice",
          )}
          busy={busy}
          onClose={() => setConfirm(null)}
          onConfirm={() => {
            void submit();
          }}
        />
      )}
      {assignment && (
        <AssignmentModal
          kind={assignment}
          devices={chosen}
          onClose={() => setAssignment(null)}
          onDone={onReload}
        />
      )}
    </>
  );
}
