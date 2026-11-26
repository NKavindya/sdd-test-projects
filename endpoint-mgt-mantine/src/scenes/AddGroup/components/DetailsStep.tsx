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
import { Button, Group, Stack, TextInput } from "@mantine/core";
import { useTranslation } from "react-i18next";
export default function DetailsStep({
  owner,
  name,
  description,
  onName,
  onDescription,
  onBack,
  onContinue,
}: {
  owner: string;
  name: string;
  description: string;
  onName: (value: string) => void;
  onDescription: (value: string) => void;
  onBack: () => void;
  onContinue: () => void;
}) {
  const { t } = useTranslation();
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  return (
    <Stack>
      <div className="directory-form">
        <Stack maw={650}>
          <TextInput label={t("groupOwner")} value={owner} readOnly />
          <TextInput
            required
            label={t("groupName")}
            placeholder={t("inputGroupName")}
            value={name}
            onChange={(e) => onName(e.currentTarget.value)}
            onBlur={() => setTouched((old) => ({ ...old, name: true }))}
            error={touched.name && !name ? t("groupNameRequired") : undefined}
          />
          <TextInput
            required
            label={t("groupDescription")}
            placeholder={t("inputGroupDescription")}
            value={description}
            onChange={(e) => onDescription(e.currentTarget.value)}
            onBlur={() => setTouched((old) => ({ ...old, description: true }))}
            error={
              touched.description && !description
                ? t("fieldRequired")
                : undefined
            }
          />
        </Stack>
      </div>
      <Group justify="end">
        <Button variant="default" onClick={onBack}>
          {t("back")}
        </Button>
        <Button disabled={!name || !description} onClick={onContinue}>
          {t("continue")}
        </Button>
      </Group>
    </Stack>
  );
}
