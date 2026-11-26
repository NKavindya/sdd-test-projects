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
  Group,
  Modal,
  MultiSelect,
  Stack,
  Text,
} from "@mantine/core";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useSession } from "../../contexts/SessionContext";
import {
  getGroupRoles,
  groupRoleOptions,
  shareGroup,
} from "../../services/api/groups";
import type { DeviceGroup } from "../../services/groups/types";
import { directoryFailure, directorySuccess } from "../Directory/feedback";
export default function GroupShare({
  group,
  onClose,
  onReload,
}: {
  group: DeviceGroup;
  onClose: () => void;
  onReload: () => void;
}) {
  const { t } = useTranslation();
  const session = useSession();
  const canList = session.can(["rm:roles:view"]);
  const canCurrent = session.can(["gm:roles:view"]);
  const [roles, setRoles] = useState<string[]>([]);
  const [options, setOptions] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    if (canCurrent)
      void getGroupRoles(group.id, controller.signal)
        .then(setRoles)
        .catch((e) => {
          if (!controller.signal.aborted)
            directoryFailure(e, "groupRolesLoadError");
        });
    if (canList)
      void groupRoleOptions(controller.signal)
        .then((v) => setOptions(v.roles))
        .catch((e) => {
          if (!controller.signal.aborted) directoryFailure(e, "rolesLoadError");
        });
    return () => controller.abort();
  }, [group.id, canList, canCurrent]);
  return (
    <Modal
      opened
      onClose={onClose}
      closeButtonProps={{ "aria-label": t("close") }}
      title={t("shareGroup")}
      size={500}
      closeOnClickOutside={false}
    >
      <Stack>
        {!canList && (
          <Alert color="yellow">{t("directoryFieldsRestricted")}</Alert>
        )}
        <Text size="sm">{t("selectUserRoles")}</Text>
        <MultiSelect
          aria-label={t("selectUserRoles")}
          searchable
          value={roles}
          data={[...new Set([...roles, ...options])]}
          onChange={setRoles}
          disabled={!canList}
        />
        <Group justify="end">
          <Button
            component={Link}
            to="/roles?add-new-role=true"
            variant="default"
          >
            {t("newRole")}
          </Button>
          <Button
            loading={busy}
            onClick={() => {
              setBusy(true);
              onClose();
              void shareGroup(group, roles)
                .then(() => {
                  directorySuccess("groupShared");
                  onReload();
                })
                .catch((e) => directoryFailure(e, "groupShareError"));
            }}
          >
            {t("share")}
          </Button>
        </Group>
      </Stack>
    </Modal>
  );
}
