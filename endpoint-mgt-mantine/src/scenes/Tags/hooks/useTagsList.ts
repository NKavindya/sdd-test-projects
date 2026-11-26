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
import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useSession } from "../../../contexts/SessionContext";
import { directoryFailure } from "../../../components/Directory/feedback";
import { useAsyncResource } from "../../../hooks/useAsyncResource";
import { listTags } from "../../../services/api/tags";
import type { Tag } from "../../../services/directory/types";
export function useTagsList() {
  const session = useSession();
  const location = useLocation();
  const navigate = useNavigate();
  const [revision, setRevision] = useState(0);
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(10);
  const [filter, setFilter] = useState("");
  const [edit, setEdit] = useState<Tag>();
  const editDrafts = useRef(new Map<number, Tag>());
  const [devices, setDevices] = useState<Tag>();
  const add =
    new URLSearchParams(location.search).get("add-new-tag") === "true";
  const load = useCallback(
    (signal: AbortSignal) => {
      void page;
      void size;
      void filter;
      return listTags(signal);
    },
    [page, size, filter],
  );
  const resource = useAsyncResource(load, revision);
  useEffect(() => {
    if (resource.error) directoryFailure(resource.error, "tagsLoadError");
  }, [resource.error]);
  const reload = () => setRevision((v) => v + 1);
  const closeAdd = () => navigate(location.pathname);
  const closeDevices = () => {
    setDevices(undefined);
    reload();
  };
  const filtered = (resource.value ?? []).filter((tag) =>
    tag.name.toLowerCase().includes(filter.toLowerCase()),
  );
  const rows = filtered.slice((page - 1) * size, page * size);
  const manage = session.can(["tm:tags:update"]);

  return {
    session,
    location,
    page,
    setPage,
    size,
    setSize,
    filter,
    setFilter,
    edit,
    setEdit,
    editDrafts,
    devices,
    setDevices,
    add,
    resource,
    reload,
    closeAdd,
    closeDevices,
    filtered,
    rows,
    manage,
  };
}
