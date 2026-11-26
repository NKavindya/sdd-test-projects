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
import { listUsers } from "../../../services/api/users";
export function useUsersList() {
  const session = useSession();
  const location = useLocation();
  const navigate = useNavigate();
  const [revision, setRevision] = useState(0);
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(10);
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [selected, setSelected] = useState<string[]>([]);
  const [invite, setInvite] = useState(false);
  const add =
    new URLSearchParams(location.search).get("add-new-user") === "true";
  const load = useCallback(
    (signal: AbortSignal) => listUsers(page, size, filters, signal),
    [page, size, filters],
  );
  const resource = useAsyncResource(load, revision);
  useEffect(() => {
    if (resource.error)
      directoryFailure(resource.error, "usersLoadError", true);
  }, [resource.error]);
  const reload = () => setRevision((v) => v + 1);
  const closeAdd = () => navigate(location.pathname);
  const rows = (resource.value?.users ?? []).filter(
    (u) => u.username !== "apim_reserved_user",
  );
  const all =
    rows.length > 0 && rows.every((u) => selected.includes(u.username));
  const manage = session.can([["um:users:update", "um:users:delete"]]);

  return {
    session,
    location,
    revision,
    page,
    size,
    filters,
    selected,
    setSelected,
    invite,
    setInvite,
    add,
    resource,
    reload,
    closeAdd,
    rows,
    all,
    manage,
    setFilters,
    setPage,
    setSize,
  };
}
