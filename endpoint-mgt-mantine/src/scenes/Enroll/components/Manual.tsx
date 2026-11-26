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
import { Button, Grid, Group, Paper, Stack, Text, Title } from "@mantine/core";
import { IconDeviceMobile } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { useSession } from "../../../contexts/SessionContext";
export default function Manual({ back }: { back: () => void }) {
  const { t } = useTranslation();
  const { username, domain } = useSession();
  return (
    <Stack>
      {[1, 2, 3, 4].map((n) => (
        <Paper withBorder p="lg" key={n}>
          <Grid align="center">
            <Grid.Col span={8}>
              <Title order={4}>{t("stepNumber", { number: n })}</Title>
              <Text mt="sm">{t("manualStep" + n)}</Text>
              {n === 4 && (
                <Stack gap={4} mt="sm">
                  <Text>
                    {t("organization")}: {domain}
                  </Text>
                  <Text>
                    {t("username")}: {username.replace(/@[^@]+$/, "")}
                  </Text>
                  <Text>
                    {t("password")}: {t("yourPassword")}
                  </Text>
                </Stack>
              )}
            </Grid.Col>
            <Grid.Col span={4}>
              <IconDeviceMobile size={120} stroke={1} color="#4288BA" />
            </Grid.Col>
          </Grid>
        </Paper>
      ))}
      <Group justify="end">
        <Button variant="default" onClick={back}>
          {t("back")}
        </Button>
        <Button onClick={back}>{t("finish")}</Button>
      </Group>
    </Stack>
  );
}
