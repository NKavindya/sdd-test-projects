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
import { Center, Paper, Text, Stack } from "@mantine/core";
import { IconQrcode } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
export default function QrPlaceholder({ small = false }: { small?: boolean }) {
  const { t } = useTranslation();
  return (
    <Paper withBorder p="md" w={small ? 200 : 300} maw="100%">
      <Center mih={small ? 160 : 260}>
        <Stack align="center">
          <IconQrcode size={small ? 130 : 190} color="#a4d8f1" />
          <Text size="xs" c="dimmed">
            {t("enrollmentQrPlaceholder")}
          </Text>
        </Stack>
      </Center>
    </Paper>
  );
}
