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
import { Alert, Center, Loader, Stack, Text, Title } from "@mantine/core";
import { IconLock, IconAlertTriangle } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
export function Loading() {
  const { t } = useTranslation();
  return (
    <Center mih="60vh">
      <Stack align="center">
        <Loader />
        <Text>{t("loading")}</Text>
      </Stack>
    </Center>
  );
}
export function ConfigurationError() {
  const { t } = useTranslation();
  return (
    <Center mih="80vh">
      <Stack align="center">
        <IconAlertTriangle size={72} color="#4288BA" />
        <Title order={2}>{t("configurationError")}</Title>
        <Text c="dimmed">{t("refreshBrowser")}</Text>
      </Stack>
    </Center>
  );
}
export function Permission() {
  const { t } = useTranslation();
  return (
    <Center mih="55vh">
      <Stack align="center" maw={700} ta="center">
        <IconLock size={64} color="#4288BA" />
        <Title order={3}>{t("permissionTitle")}</Title>
        <Text c="dimmed">{t("permissionSubtitle")}</Text>
      </Stack>
    </Center>
  );
}
export function Failure({ message }: { message: string }) {
  const { t } = useTranslation();
  return (
    <Alert color="red" title={t("error")}>
      {message}
    </Alert>
  );
}
