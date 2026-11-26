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
import { Button, Stack, Title } from "@mantine/core";
import { IconCheck, IconX } from "@tabler/icons-react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
export default function FinishStep({
  result,
  onBack,
}: {
  result?: { success: boolean; message: string };
  onBack: () => void;
}) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  return result ? (
    <Stack align="center" py="xl">
      {result.success ? (
        <IconCheck size={64} color="var(--mantine-color-green-6)" />
      ) : (
        <IconX size={64} color="var(--mantine-color-red-6)" />
      )}
      <Title order={3}>{result.message}</Title>
      {result.success ? (
        <Button onClick={() => navigate("/groups/")}>{t("done")}</Button>
      ) : (
        <Button onClick={onBack}>{t("back")}</Button>
      )}
    </Stack>
  ) : null;
}
