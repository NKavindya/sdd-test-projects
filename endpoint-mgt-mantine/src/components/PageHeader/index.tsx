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
import type { ReactNode } from "react";
import {
  Anchor,
  Breadcrumbs,
  Group,
  Paper,
  Stack,
  Text,
  Title,
} from "@mantine/core";
import { IconLayoutGrid } from "@tabler/icons-react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
export default function PageHeader({
  title,
  breadcrumb,
  breadcrumbs,
  description,
  actions,
  help,
}: {
  title: string;
  breadcrumb?: string;
  breadcrumbs?: { label: string; to?: string }[];
  description?: string;
  actions?: ReactNode;
  help?: ReactNode;
}) {
  const { t } = useTranslation();
  return (
    <Paper p="lg" mb="md">
      <Stack gap="sm">
        <Breadcrumbs fz="sm">
          <Anchor component={Link} to="/" c="dimmed">
            {t("home")}
          </Anchor>
          {breadcrumbs ? (
            breadcrumbs.map((item, index) =>
              item.to ? (
                <Anchor key={index} component={Link} to={item.to} c="dimmed">
                  {item.label}
                </Anchor>
              ) : (
                <Text key={index} size="sm">
                  {item.label}
                </Text>
              ),
            )
          ) : (
            <Text size="sm">{breadcrumb ?? title}</Text>
          )}
        </Breadcrumbs>
        <Group justify="space-between">
          <Group gap="xs">
            <IconLayoutGrid size={32} color="#666" />
            <Title order={1} fw={400}>
              {title}
            </Title>
          </Group>
          {actions}
        </Group>
        {description && <Text size="sm">{description}</Text>}
        {help}
      </Stack>
    </Paper>
  );
}
