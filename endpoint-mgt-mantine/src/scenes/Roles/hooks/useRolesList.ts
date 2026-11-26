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
import { useCallback, useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useSession } from "../../../contexts/SessionContext";
import { directoryFailure } from "../../../components/Directory/feedback";
import { useAsyncResource } from "../../../hooks/useAsyncResource";
import { listRoles, getRole } from "../../../services/api/roles";
import type { Role } from "../../../services/directory/types";
export function useRolesList() {
  const session = useSession();
  const location = useLocation();
  const navigate = useNavigate();
  const [revision, setRevision] = useState(0);
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(10);
  const [filter, setFilter] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [edit, setEdit] = useState<{ original: string; role: Role }>();
  const [permissions, setPermissions] = useState<string>();
  const [members, setMembers] = useState<string[]>();
  const [removed, setRemoved] = useState<Record<string, string[]>>({});
  const add =
    new URLSearchParams(location.search).get("add-new-role") === "true";
  const load = useCallback(
    (signal: AbortSignal) => listRoles(page, size, filter, signal),
    [page, size, filter],
  );
  const resource = useAsyncResource(load, revision);
  useEffect(() => {
    if (resource.error) directoryFailure(resource.error, "rolesLoadError");
  }, [resource.error]);
  const reload = () => setRevision((v) => v + 1);
  const rows = resource.value?.roles ?? [];
  const manage = session.can(["rm:roles:update"]);
  async function openRole(name: string, mode: "edit" | "users") {
    try {
      const role = await getRole(name);
      if (mode === "edit") setEdit({ original: name, role });
      else setMembers(role.users ?? []);
    } catch (e) {
      directoryFailure(e, mode === "edit" ? "roleLoadError" : "usersLoadError");
    }
  }

  return {
    session,
    location,
    navigate,
    page,
    setPage,
    size,
    setSize,
    filter,
    setFilter,
    selected,
    setSelected,
    edit,
    setEdit,
    permissions,
    setPermissions,
    members,
    setMembers,
    removed,
    setRemoved,
    add,
    resource,
    reload,
    rows,
    manage,
    openRole,
  };
}
