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
import { Group, Paper, Stack, Switch, Text, Title } from "@mantine/core";
import { useTranslation } from "react-i18next";
import type { PolicyPanel as Panel } from "../../../../services/policies/types";
import { Feature } from "./PolicyContent";
export default function PolicyPanel({
  panel,
  deviceType,
  disabled,
  errors,
  update,
}: {
  panel: Panel;
  deviceType: string;
  disabled: boolean;
  errors: Record<string, string>;
  update: (updater: (previous: Panel) => Panel) => void;
}) {
  const { t } = useTranslation();
  return (
    <Paper p="lg" bg="#f7fcff">
      <Stack>
        <Group justify="space-between">
          <Title order={4}>{t(panel.name)}</Title>
          <Switch
            aria-label={t(panel.name) + " " + t("enabled")}
            onLabel={t("on")}
            offLabel={t("off")}
            checked={panel.isActivePolicy}
            disabled={disabled}
            onChange={(event) => {
              const checked = event.currentTarget.checked;
              update((previous) => ({ ...previous, isActivePolicy: checked }));
            }}
          />
        </Group>
        {panel.description && <Text size="sm">{t(panel.description)}</Text>}
        {panel.isActivePolicy &&
          panel.features.map((feature) => (
            <Feature
              key={feature.featureCode}
              feature={feature}
              deviceType={deviceType}
              disabled={disabled}
              errors={errors}
              update={(updater) =>
                update((previous) => ({
                  ...previous,
                  features: previous.features.map((old) =>
                    old.featureCode === feature.featureCode
                      ? updater(old)
                      : old,
                  ),
                }))
              }
            />
          ))}
      </Stack>
    </Paper>
  );
}
