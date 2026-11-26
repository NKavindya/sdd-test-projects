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
import { useEffect, useRef, useState } from "react";
import { useForm } from "@mantine/form";
import { useTranslation } from "react-i18next";
import { ApiError } from "../../../services/api/client";
import {
  notificationCodes,
  notificationUsers,
  notificationRoles,
  checkNotificationConfiguration,
} from "../../../services/api/notificationConfiguration";
import {
  notificationDraft,
  type CodeOption,
  type NotificationConfiguration,
  type NotificationKind,
} from "../../../services/platform/notificationConfiguration";
import { directoryFailure } from "../../../components/Directory/feedback";
export function useNotificationConfigForm(
  type: NotificationKind,
  existing?: NotificationConfiguration,
) {
  const { t } = useTranslation();
  const form = useForm({
    initialValues: notificationDraft(existing),
    validate: {
      deviceType: (v) => (v ? null : t("ncSelectDeviceType")),
      code: (v) => (v ? null : t("required")),
      users: (_, v) =>
        v.users.length || v.roles.length ? null : t("ncRecipientRequired"),
      criteria: (_, v) =>
        !v.critical || v.criteria.length ? null : t("ncCriteriaRequired"),
      triggers: (v) => (type === "task" || v.length ? null : t("required")),
    },
  });
  const [users, setUsers] = useState<string[]>([]);
  const [roles, setRoles] = useState<string[]>([]);
  const [codes, setCodes] = useState<CodeOption[]>(
    existing
      ? [
          {
            operationCode: existing.code,
            name: existing.name,
            description: existing.description,
            deviceType: existing.deviceType,
          },
        ]
      : [],
  );
  const [warning, setWarning] = useState<{ title: string; body: string }>();
  const [loading, setLoading] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    void Promise.all([
      notificationUsers(controller.signal),
      notificationRoles(controller.signal),
    ])
      .then(([users, roles]) => {
        setUsers(users.users.map((u) => u.username));
        setRoles(roles.roles);
      })
      .catch((e) => {
        if (!controller.signal.aborted)
          directoryFailure(e, "ncUsersRolesError");
      });
    if (type === "task" && !existing)
      void notificationCodes(type, undefined, controller.signal)
        .then(setCodes)
        .catch((e) => {
          if (!controller.signal.aborted)
            directoryFailure(e, "ncCodeLoadError");
        });
    return () => controller.abort();
  }, [type, existing]);
  const searchSequence = useRef(0);
  const search = async (code: string) => {
    if (existing) return;
    const sequence = ++searchSequence.current;
    if (type === "operation" && !code.trim()) {
      setCodes([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const result = await notificationCodes(type, code ? { code } : undefined);
      if (sequence === searchSequence.current) setCodes(result);
    } catch (e) {
      if (sequence === searchSequence.current) {
        setCodes([]);
        directoryFailure(e, "ncCodeLoadError");
      }
    } finally {
      if (sequence === searchSequence.current) setLoading(false);
    }
  };
  const choose = async (code: string | null) => {
    if (!code) {
      form.setValues({ code: "", name: "", description: "" });
      return;
    }
    const option = codes.find((c) => c.operationCode === code);
    const deviceType =
      type === "task" ? option?.deviceType : form.values.deviceType;
    if (!deviceType) {
      setWarning({
        title: type === "task" ? "ncOperationCode" : "ncDeviceTypeFirstTitle",
        body: type === "task" ? "ncDeviceTypeError" : "ncDeviceTypeFirstBody",
      });
      form.setValues({ code: "", deviceType: "" });
      return;
    }
    try {
      await checkNotificationConfiguration(deviceType, code);
      form.setValues({
        code,
        deviceType,
        name: option ? option.name + " Notifications" : "",
        description: option?.description ?? "",
      });
    } catch (e) {
      form.setFieldValue("code", "");
      if (e instanceof ApiError && e.status === 409)
        setWarning({ title: "ncDuplicateTitle", body: "ncDuplicateBody" });
      else directoryFailure(e, "ncDuplicateError");
    }
  };
  return {
    form,
    users,
    roles,
    codes,
    warning,
    setWarning,
    loading,
    search,
    choose,
  };
}
