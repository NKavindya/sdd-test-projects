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
import {
  ActionIcon,
  Alert,
  Button,
  Group,
  MultiSelect,
  Stack,
  Text,
  Tooltip,
} from "@mantine/core";
import { IconPlus } from "@tabler/icons-react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
export default function RolesStep({
  roles,
  options,
  enabled,
  onChange,
  onBack,
  onContinue,
}: {
  roles: string[];
  options: string[];
  enabled: boolean;
  onChange: (value: string[]) => void;
  onBack: () => void;
  onContinue: () => void;
}) {
  const { t } = useTranslation();
  return (
    <Stack>
      <Text size="sm">{t("groupRolesIntro")}</Text>
      {!enabled && (
        <Alert color="yellow">{t("directoryFieldsRestricted")}</Alert>
      )}
      <Group>
        <Text fw={600}>{t("searchUserRoles")}</Text>
        <MultiSelect
          w="45%"
          aria-label={t("searchUserRoles")}
          data={options}
          searchable
          disabled={!enabled}
          value={roles}
          onChange={onChange}
        />
        <Tooltip label={t("addNewRole")}>
          <ActionIcon
            component={Link}
            to="/roles?add-new-role=true"
            aria-label={t("addNewRole")}
          >
            <IconPlus size={18} />
          </ActionIcon>
        </Tooltip>
      </Group>
      <Group justify="end">
        <Button variant="default" onClick={onBack}>
          {t("back")}
        </Button>
        <Button onClick={onContinue}>{t("continue")}</Button>
      </Group>
    </Stack>
  );
}
