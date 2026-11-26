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
import { useState } from "react";
import {
  Button,
  Checkbox,
  Group,
  Loader,
  Select,
  Stack,
  Textarea,
  TextInput,
  Tooltip,
} from "@mantine/core";
import { useTranslation } from "react-i18next";
import {
  windowsLockDefaults,
  windowsLockPayload,
  type WindowsLockValues,
} from "../../../services/platform/windowsLock";
import { useWindowsLock } from "../hooks/useWindowsLock";
export default function WindowsLock() {
  const flow = useWindowsLock();
  if (flow.loading) return <Loader />;
  return <LockForm flow={flow} />;
}
function LockForm({ flow }: { flow: ReturnType<typeof useWindowsLock> }) {
  const { t } = useTranslation();
  const [v, setValues] = useState<WindowsLockValues>({
    ...windowsLockDefaults,
    ...flow.value?.values,
  });
  const [invalid, setInvalid] = useState(false);
  const change = <K extends keyof WindowsLockValues>(
    name: K,
    value: WindowsLockValues[K],
  ) => setValues((v) => ({ ...v, [name]: value }));
  const type = v.appType || "desktop";
  const fields = [
    "appType",
    type === "uwp" ? "aumid" : "appPath",
    "accountName",
    "lockMessage",
    ...(v.breakoutSequenceEnabled ? ["breakoutSequence"] : []),
  ];
  const label = (name: string) =>
    name === "accountName"
      ? v.autoLogonEnabled
        ? "wlAutoName"
        : "wlAccountName"
      : "wl" + name;
  const input = (
    name: "appPath" | "appArgs" | "aumid" | "accountName" | "breakoutSequence",
  ) => (
    <TextInput
      label={t(label(name))}
      aria-label={t(label(name))}
      placeholder={t(
        name === "accountName"
          ? v.autoLogonEnabled
            ? "wlAutoNamePlaceholder"
            : "wlAccountNamePlaceholder"
          : "wl" + name + "Placeholder",
      )}
      description={t(
        name === "accountName"
          ? v.autoLogonEnabled
            ? "wlAutoNameHelp"
            : "wlAccountNameHelp"
          : "wl" + name + "Help",
      )}
      value={v[name]}
      onChange={(e) => change(name, e.currentTarget.value)}
      error={
        invalid && fields.includes(name) && !v[name]
          ? t("wlRequired", { label: t(label(name)) })
          : undefined
      }
    />
  );
  return (
    <form
      noValidate
      className="directory-form"
      onSubmit={(e) => {
        e.preventDefault();
        setInvalid(true);
        if (fields.every((name) => v[name as keyof WindowsLockValues]))
          void flow.save(windowsLockPayload(v));
      }}
    >
      <Stack maw={760} mx="auto">
        <Select
          label={t("wlappType")}
          aria-label={t("wlappType")}
          description={t("wlappTypeHelp")}
          placeholder={t("select")}
          data={[
            { value: "desktop", label: t("wlDesktop") },
            { value: "uwp", label: t("wlUwp") },
          ]}
          value={v.appType || null}
          onChange={(value) => change("appType", value ?? "")}
          error={
            invalid && !v.appType
              ? t("wlRequired", { label: t("wlappType") })
              : undefined
          }
        />
        {type === "desktop" ? (
          <>
            {input("appPath")}
            {input("appArgs")}
          </>
        ) : (
          input("aumid")
        )}
        <Tooltip label={t("wlAutoHelp")}>
          <Checkbox
            label={t("wlAutoEnabled")}
            checked={v.autoLogonEnabled}
            onChange={(e) =>
              change("autoLogonEnabled", e.currentTarget.checked)
            }
          />
        </Tooltip>
        {input("accountName")}
        <Tooltip label={t("wlBreakoutHelp")}>
          <Checkbox
            label={t("wlBreakoutEnabled")}
            checked={v.breakoutSequenceEnabled}
            onChange={(e) =>
              change("breakoutSequenceEnabled", e.currentTarget.checked)
            }
          />
        </Tooltip>
        {v.breakoutSequenceEnabled && input("breakoutSequence")}
        <Textarea
          rows={3}
          label={t("wllockMessage")}
          aria-label={t("wllockMessage")}
          placeholder={t("wlMessagePlaceholder")}
          description={t("wlMessageHelp")}
          value={v.lockMessage}
          onChange={(e) => change("lockMessage", e.currentTarget.value)}
          error={
            invalid && !v.lockMessage
              ? t("wlRequired", { label: t("wllockMessage") })
              : undefined
          }
        />
        <Group justify="end">
          <Button type="submit" loading={flow.busy}>
            {t("save")}
          </Button>
        </Group>
      </Stack>
    </form>
  );
}
