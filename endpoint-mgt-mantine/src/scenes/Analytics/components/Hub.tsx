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
import { Card, SimpleGrid, Stack, Text, Title } from "@mantine/core";
import { IconChartBar } from "@tabler/icons-react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
export default function Hub({
  cards,
  base,
}: {
  cards: string[][];
  base: string;
}) {
  const { t } = useTranslation();
  return (
    <SimpleGrid cols={{ base: 1, xl: 3 }}>
      {cards.map(([title, description, path]) => (
        <Card
          component={Link}
          to={base + "/" + path}
          key={path}
          withBorder
          shadow="sm"
          p="xl"
          style={{ color: "inherit", textDecoration: "none" }}
        >
          <Stack>
            <IconChartBar size={32} />
            <Title order={4}>
              {t("analyticsTitle" + path, { defaultValue: title })}
            </Title>
            <Text size="sm">
              {t("analyticsDescription" + path, { defaultValue: description })}
            </Text>
          </Stack>
        </Card>
      ))}
    </SimpleGrid>
  );
}
