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
import type { DeviceGroup } from "../../services/groups/types";
import type { GroupAction } from "./GroupActions";
import GroupEdit from "./GroupEdit";
import GroupShare from "./GroupShare";
import GroupPolicies from "./GroupPolicies";
import GroupDevices from "./GroupDevices";
import GroupOperations from "./GroupOperations";
export default function GroupDialogs({
  action,
  group,
  onClose,
  onReload,
}: {
  action: GroupAction;
  group: DeviceGroup;
  onClose: () => void;
  onReload: () => void;
}) {
  switch (action) {
    case "edit":
      return <GroupEdit group={group} onClose={onClose} onReload={onReload} />;
    case "share":
      return <GroupShare group={group} onClose={onClose} onReload={onReload} />;
    case "policies":
      return <GroupPolicies group={group} onClose={onClose} />;
    case "devices":
      return (
        <GroupDevices
          group={group}
          onClose={() => {
            onClose();
            onReload();
          }}
        />
      );
    case "operations":
      return (
        <GroupOperations groupIds={[String(group.id)]} onClose={onClose} />
      );
  }
}
