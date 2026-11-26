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
  Alert,
  Button,
  Group,
  Stack,
  Textarea,
  TextInput,
} from "@mantine/core";
import { useTranslation } from "react-i18next";
export default function Publish({
  name,
  description,
  change,
  busy,
  back,
  save,
  error,
}: {
  name: string;
  description: string;
  change: (name: string, description: string) => void;
  busy: boolean;
  back: () => void;
  save: (active: boolean) => void;
  error?: string;
}) {
  const { t } = useTranslation();
  const [touched, setTouched] = useState(false);
  const valid = name.trim().length > 0 && name.length <= 30;
  const message = !name.trim()
    ? t("policyNameEmpty")
    : name.length > 30
      ? t("policyNameLength")
      : undefined;
  return (
    <Stack>
      <TextInput
        label={t("form_SetAPolicyName")}
        required
        placeholder={t("policyNameLength")}
        value={name}
        disabled={busy}
        onBlur={() => setTouched(true)}
        error={touched ? message : undefined}
        onChange={(e) => change(e.currentTarget.value, description)}
      />
      <Textarea
        label={t("addDescription")}
        value={description}
        disabled={busy}
        onChange={(e) => change(name, e.currentTarget.value)}
      />
      {error && <Alert color="red">{error}</Alert>}
      <Group justify="end">
        <Button variant="default" onClick={back} disabled={busy}>
          {t("back")}
        </Button>
        <Button loading={busy} disabled={!valid} onClick={() => save(true)}>
          {t("saveAndPublish")}
        </Button>
        <Button loading={busy} disabled={!valid} onClick={() => save(false)}>
          {t("save")}
        </Button>
      </Group>
    </Stack>
  );
}
