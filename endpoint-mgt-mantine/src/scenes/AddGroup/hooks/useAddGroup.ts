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
import { useTranslation } from "react-i18next";
import { useSession } from "../../../contexts/SessionContext";
import {
  directoryFailure,
  directorySuccess,
} from "../../../components/Directory/feedback";
import {
  groupHierarchy,
  groupRoleOptions,
  createGroup,
} from "../../../services/api/groups";
import { groupCreateBody } from "../../../services/groups/types";
import { ApiError } from "../../../services/api/client";
import { actionFailure } from "../../../services/utils/errors";
import { useAsyncResource } from "../../../hooks/useAsyncResource";
export function useAddGroup() {
  const { t } = useTranslation();
  const session = useSession();
  const [step, setStep] = useState(0);
  const [type, setType] = useState("top");
  const [parent, setParent] = useState<number>();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [roles, setRoles] = useState<string[]>([]);
  const [options, setOptions] = useState<string[]>([]);
  const [result, setResult] = useState<{ success: boolean; message: string }>();
  const admin = session.can(["gm:admin:groups:view"]);
  const canRoles = session.can(["rm:roles:view"]);
  const load = useCallback(
    (signal: AbortSignal) => groupHierarchy(admin, "tree", signal),
    [admin],
  );
  const resource = useAsyncResource(load);
  useEffect(() => {
    if (resource.error) directoryFailure(resource.error, "groupsLoadError");
  }, [resource.error]);
  useEffect(() => {
    if (!canRoles) return;
    const controller = new AbortController();
    groupRoleOptions(controller.signal)
      .then((v) => setOptions(v.roles))
      .catch((e) => {
        if (!controller.signal.aborted) directoryFailure(e, "rolesLoadError");
      });
    return () => controller.abort();
  }, [canRoles]);
  async function finish() {
    setStep(3);
    setResult(undefined);
    try {
      await createGroup(
        groupCreateBody(
          name,
          description,
          session.username,
          roles,
          type === "nested" ? parent : undefined,
        ),
      );
      directorySuccess("groupAdded");
      setResult({ success: true, message: t("groupAdded") });
    } catch (e) {
      const message =
        e instanceof ApiError && e.status === 409 && type === "top"
          ? t("groupDuplicate", { name: name.trim() })
          : actionFailure(e, t("groupCreateError")).message;
      directoryFailure(null, message);
      setResult({ success: false, message });
    }
  }
  return {
    session,
    step,
    setStep,
    type,
    setType,
    parent,
    setParent,
    name,
    setName,
    description,
    setDescription,
    roles,
    setRoles,
    options,
    result,
    canRoles,
    resource,
    finish,
  };
}
