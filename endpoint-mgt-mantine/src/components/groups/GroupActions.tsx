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
import { ActionIcon, Anchor, Group, Tooltip } from "@mantine/core";
import {
  IconPencil,
  IconTrash,
  IconShare,
  IconSettings,
  IconFileCheck,
} from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { useSession } from "../../contexts/SessionContext";
import type { DeviceGroup } from "../../services/groups/types";
import { defaultGroup } from "../../services/groups/types";
import { deleteGroup } from "../../services/api/groups";
import ConfirmAction from "../Directory/ConfirmAction";
import { directorySuccess, directoryFailure } from "../Directory/feedback";
export type GroupAction =
  "share" | "edit" | "devices" | "operations" | "policies";
export default function GroupActions({
  group,
  onAction,
  onReload,
  edit = true,
  history = true,
  related = true,
  onDeleted,
}: {
  group: DeviceGroup;
  onAction: (action: GroupAction, group: DeviceGroup) => void;
  onReload: () => void;
  edit?: boolean;
  history?: boolean;
  related?: boolean;
  onDeleted?: () => void;
}) {
  const { t } = useTranslation();
  const session = useSession();
  const reserved = defaultGroup(group.name);
  const icon = (
    action: GroupAction,
    label: string,
    element: React.ReactNode,
  ) => (
    <Tooltip label={t(label)}>
      <ActionIcon
        variant="subtle"
        aria-label={t(label)}
        onClick={() => onAction(action, group)}
      >
        {element}
      </ActionIcon>
    </Tooltip>
  );
  return (
    <Group gap={4} wrap="wrap">
      {!reserved &&
        session.can(["gm:roles:share", "gm:roles:view"]) &&
        icon("share", "shareGroup", <IconShare size={16} />)}
      {!reserved &&
        edit &&
        session.can(["gm:groups:update"]) &&
        icon("edit", "updateGroup", <IconPencil size={16} />)}
      {!reserved && session.can(["gm:groups:remove"]) && (
        <ConfirmAction
          onConfirm={async () => {
            try {
              await deleteGroup(group.id);
              directorySuccess("groupDeleted");
              onReload();
              onDeleted?.();
            } catch (e) {
              directoryFailure(e, "groupDeleteError");
            }
          }}
        >
          {(open) => (
            <Tooltip label={t("deleteGroup")}>
              <ActionIcon
                variant="subtle"
                color="red"
                aria-label={t("deleteGroup")}
                onClick={open}
              >
                <IconTrash size={16} />
              </ActionIcon>
            </Tooltip>
          )}
        </ConfirmAction>
      )}
      {session.can([["gm:admin:groups:view", "gm:groups:view"]]) &&
        icon("operations", "operations", <IconSettings size={16} />)}
      {related &&
        session.can(["dm:policies:view"]) &&
        icon("policies", "viewAssignedPolicies", <IconFileCheck size={16} />)}
      {history && (
        <Anchor component={Link} to={"/geo/history/" + group.id} size="xs">
          {t("devicesHistory")}
        </Anchor>
      )}
    </Group>
  );
}
