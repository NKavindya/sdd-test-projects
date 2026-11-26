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
  ColorInput,
  Divider,
  Group,
  PasswordInput,
  Stack,
  TagsInput,
  Textarea,
  TextInput,
} from "@mantine/core";
import { useTranslation } from "react-i18next";
import ThemeEditor from "../../../components/ThemeEditor";
import type { useReportingConfiguration } from "../hooks/useReportingConfiguration";
const textFields = [
  "mailSender",
  "mailSenderName",
  "mailSenderPassword",
  "mailSubject",
  "mailLogoUrl",
  "mailGreeting",
  "mailBody",
  "mailSignature",
];
export default function ReportingMail({
  flow,
}: {
  flow: ReturnType<typeof useReportingConfiguration>;
}) {
  const { t } = useTranslation();
  const [v, setValues] = useState<Record<string, unknown>>(() => ({
    ...Object.fromEntries(
      [...textFields, "mailFooterText"].map((k) => [k, ""]),
    ),
    mailReceivers: [],
    ...flow.value,
  }));
  const [invalid, setInvalid] = useState(false);
  const change = (name: string, value: unknown) =>
    setValues((v) => ({ ...v, [name]: value }));
  const receivers = v.mailReceivers as string[];
  const receiverError = !receivers.length
    ? "raRequired"
    : receivers.some((value) => !/^\w+@[A-Za-z_]+\.[A-Za-z]{2,3}$/.test(value))
      ? "gaInvalidEmail"
      : null;
  const text = (name: string) => {
    const Input =
      name === "mailSenderPassword"
        ? PasswordInput
        : name === "mailBody" || name === "mailSignature"
          ? Textarea
          : TextInput;
    return (
      <Input
        key={name}
        label={t("ra" + name)}
        aria-label={t("ra" + name)}
        value={String(v[name] ?? "")}
        placeholder={t("ra" + name + "Placeholder", { defaultValue: "" })}
        description={
          name === "mailSenderPassword" ? t("raPasswordHelp") : undefined
        }
        onChange={(e) => change(name, e.currentTarget.value)}
        error={
          invalid &&
          ["mailSender", "mailSenderPassword", "mailSubject"].includes(name) &&
          !v[name]
            ? t("raRequired", { label: t("ra" + name) })
            : undefined
        }
        {...(name === "mailBody" || name === "mailSignature"
          ? { rows: 4 }
          : {})}
      />
    );
  };
  return (
    <form
      noValidate
      className="directory-form"
      onSubmit={(e) => {
        e.preventDefault();
        setInvalid(true);
        if (
          v.mailSender &&
          v.mailSenderPassword &&
          v.mailSubject &&
          !receiverError
        )
          void flow.save(v);
      }}
    >
      <Stack maw={760} mx="auto">
        {text("mailSender")}
        {text("mailSenderName")}
        {text("mailSenderPassword")}
        <TagsInput
          label={t("ramailReceivers")}
          aria-label={t("ramailReceivers")}
          splitChars={[","]}
          value={receivers}
          onChange={(v) => change("mailReceivers", v)}
          error={
            invalid && receiverError
              ? t(receiverError, { label: t("ramailReceivers") })
              : undefined
          }
        />
        <Divider label={t("raTemplateHeading")} />
        {[
          "mailSubject",
          "mailLogoUrl",
          "mailGreeting",
          "mailBody",
          "mailSignature",
        ].map(text)}
        <ThemeEditor
          value={String(v.mailFooterText)}
          label={t("ramailFooterText")}
          placeholder={t("pcCompanyName")}
          onChange={(v) => change("mailFooterText", v)}
        />
        <Divider label={t("raColorsHeading")} />
        {["mailHeaderColor", "mailFooterColor"].map((name) => (
          <ColorInput
            key={name}
            format="hex"
            label={t("ra" + name)}
            value={String(v[name] ?? "#FFFFFF")}
            onChange={(v) => change(name, v)}
          />
        ))}
        <Group justify="end">
          <Button type="submit" loading={flow.busy}>
            {t("save")}
          </Button>
        </Group>
      </Stack>
    </form>
  );
}
