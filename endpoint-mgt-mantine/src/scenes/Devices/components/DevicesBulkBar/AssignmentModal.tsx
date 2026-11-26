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
  Alert,
  Button,
  Checkbox,
  Group,
  Loader,
  Modal,
  MultiSelect,
  Select,
  Stack,
  Text,
  TextInput,
} from "@mantine/core";

import { notifications } from "@mantine/notifications";
import { useTranslation } from "react-i18next";
import { useSession } from "../../../../contexts/SessionContext";
import {
  assignGroups,
  addDevicesToGroup,
  loadGroups,
  loadOwners,
  loadTags,
  mapTags,
  updateEnrollmentOwner,
  type Device,
  type Group as DeviceGroup,
} from "../../../../services/api/devices";
export type AssignmentKind = "groups" | "owner" | "assignTags" | "unassignTags";
import { actionFailure } from "../../../../services/utils/errors";
export default function AssignmentModal({
  kind,
  devices,
  onClose,
  onDone,
}: {
  kind: AssignmentKind;
  devices: Device[];
  onClose: () => void;
  onDone: () => void;
}) {
  const { t } = useTranslation();
  const session = useSession();
  const [groups, setGroups] = useState<DeviceGroup[]>([]);
  const [options, setOptions] = useState<string[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const admin = session.can(["gm:admin:groups:view"]);
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    const task =
      kind === "groups"
        ? loadGroups(admin, 99, 99).then((result) => {
            if (!cancelled) setGroups(result.list);
          })
        : kind === "owner"
          ? loadOwners().then((result) => {
              if (!cancelled)
                setOptions(result.users.map((user) => user.username));
            })
          : loadTags().then((result) => {
              if (!cancelled) setOptions(result.map((tag) => tag.name));
            });
    task
      .catch(() =>
        notifications.show({
          title: t("error"),
          message: t("devicesLoadError"),
          color: "red",
        }),
      )
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [kind, admin, t]);
  async function confirm() {
    if (!selected.length) {
      notifications.show({
        title: t("error"),
        message: t("pleaseSelect"),
        color: "red",
        autoClose: false,
      });
      return;
    }
    setBusy(true);
    try {
      if (kind === "owner") await updateEnrollmentOwner(devices, selected[0]);
      else if (kind === "groups") {
        if (devices.length === 1)
          await assignGroups(devices[0], selected.map(Number));
        else await addDevicesToGroup(devices, Number(selected[0]));
      } else await mapTags(devices, selected, kind === "unassignTags");
      notifications.show({
        title: t(kind === "owner" || kind === "groups" ? "done" : "success"),
        message: t(
          kind === "owner"
            ? "device_bulk_update_enrollment_success"
            : kind === "groups"
              ? "label_device_added_to_group"
              : kind === "assignTags"
                ? "tagsAdded"
                : "tagsRemoved",
          { owner: selected[0] },
        ),
        color: "green",
      });
      onClose();
      onDone();
    } catch (error) {
      notifications.show({
        title: t("error"),
        ...actionFailure(
          error,
          t(
            kind === "owner"
              ? "label_error_enrollment_update"
              : kind === "groups"
                ? "label_error_device_added_to_group"
                : "deviceActionError",
          ),
        ),
        autoClose: 10000,
      });
    } finally {
      setBusy(false);
    }
  }
  function renderGroups(list: DeviceGroup[], depth = 0) {
    return list
      .filter((group) => !["BYOD", "COPE"].includes(group.name))
      .map((group) => (
        <Stack key={group.id} gap="xs" ml={depth * 12}>
          {(!search ||
            group.name.toLowerCase().includes(search.toLowerCase())) && (
            <Checkbox
              label={group.name}
              checked={selected.includes(String(group.id))}
              onChange={(event) => {
                const checked = event.currentTarget.checked;
                setSelected((previous) =>
                  checked
                    ? [...previous, String(group.id)]
                    : previous.filter((value) => value !== String(group.id)),
                );
              }}
            />
          )}{" "}
          {renderGroups(group.children ?? [], depth + 1)}
        </Stack>
      ));
  }
  const title =
    kind === "groups"
      ? "groupingDevices"
      : kind === "owner"
        ? "updateEnrollment"
        : kind;
  return (
    <Modal
      opened
      onClose={onClose}
      title={t(title)}
      centered
      size={kind === "groups" ? "md" : "sm"}
    >
      <Stack>
        {kind === "owner" ? (
          <>
            <Text size="sm">{t("updateEnrollmentDescription")}</Text>
            <Alert color="yellow">{t("ownerWarning")}</Alert>
          </>
        ) : (
          <Text size="sm">
            {t("selectedDevices", { count: devices.length })}
          </Text>
        )}
        {loading && <Loader size="sm" />}
        {kind === "groups" ? (
          <>
            <TextInput
              placeholder={t("pleaseSelect")}
              aria-label={t("searchGroups")}
              value={search}
              onChange={(event) => setSearch(event.currentTarget.value)}
            />
            {renderGroups(groups)}
          </>
        ) : kind === "owner" ? (
          <Select
            searchable
            label={t("owner")}
            withAsterisk
            placeholder={t("inputOwner")}
            data={options}
            value={selected[0] ?? null}
            onSearchChange={setSearch}
            onChange={(value) => setSelected(value ? [value] : [])}
          />
        ) : (
          <MultiSelect
            searchable
            label={t("tags")}
            withAsterisk
            placeholder={t("addTag")}
            data={options}
            value={selected}
            onChange={setSelected}
          />
        )}
        <Group justify="flex-end">
          <Button variant="default" onClick={onClose}>
            {t("cancel")}
          </Button>
          <Button
            onClick={() => {
              void confirm();
            }}
            loading={busy}
            disabled={
              (kind === "assignTags" || kind === "unassignTags") &&
              !selected.length
            }
          >
            {t("ok")}
          </Button>
        </Group>
      </Stack>
    </Modal>
  );
}
