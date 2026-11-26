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
import { useAsyncResource } from "../../../hooks/useAsyncResource";
import { listCertificates } from "../../../services/api/certificates";
import { getMetadata, parseMetadata } from "../../../services/api/metadata";
import { directoryFailure } from "../../../components/Directory/feedback";
export function useCertificates() {
  const session = useSession();
  const location = useLocation();
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(10);
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [revision, setRevision] = useState(0);
  const [canDelete, setCanDelete] = useState(false);
  const metadataView = session.can(["dm:metadata:view"]);
  const load = useCallback(
    (signal: AbortSignal) => listCertificates(page, size, filters, signal),
    [page, size, filters],
  );
  const resource = useAsyncResource(load, revision);
  useEffect(() => {
    if (resource.error)
      directoryFailure(resource.error, "certificatesLoadError");
  }, [resource.error]);
  useEffect(() => {
    if (!metadataView) {
      setCanDelete(false);
      return;
    }
    const controller = new AbortController();
    getMetadata("CERTIFICATE_DELETE", controller.signal)
      .then((value) =>
        setCanDelete(
          parseMetadata<{ isCertificateDelete?: boolean }>(value, {})
            .isCertificateDelete === true,
        ),
      )
      .catch((e) => {
        if (!controller.signal.aborted) {
          setCanDelete(false);
          directoryFailure(e, "certificateDeleteSettingError");
        }
      });
    return () => controller.abort();
  }, [metadataView]);
  const reload = () => setRevision((v) => v + 1);
  const closeAdd = () => {
    const params = new URLSearchParams(location.search);
    params.delete("add-new-certificate");
    navigate(location.pathname + (params.size ? "?" + params.toString() : ""));
  };
  const add =
    !resource.loading &&
    session.can(["cm:cert:add"]) &&
    new URLSearchParams(location.search).get("add-new-certificate") === "true";
  return {
    session,
    location,
    page,
    setPage,
    size,
    setSize,
    resource,
    canDelete,
    reload,
    closeAdd,
    add,
    search: (next: Record<string, string>) => {
      setFilters(next);
      setPage(1);
      reload();
    },
    create: () => navigate(location.pathname + "?add-new-certificate=true"),
  };
}
