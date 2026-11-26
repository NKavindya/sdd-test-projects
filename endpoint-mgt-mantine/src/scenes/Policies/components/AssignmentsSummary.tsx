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
import { Badge, Group, Paper, Stack, Text } from "@mantine/core";
import { useTranslation } from "react-i18next";
import type { Policy } from "../../../services/policies/types";
export default function AssignmentsSummary({
  policy,
}: {
  policy: Pick<Policy, "roles" | "users" | "deviceGroups">;
}) {
  const { t } = useTranslation();
  return (
    <Stack>
      {(["roles", "users", "deviceGroups"] as const).map((key) => {
        const entries =
          key === "deviceGroups"
            ? policy.deviceGroups?.map((group) => group.name)
            : policy[key];
        return (
          <Paper withBorder p="md" key={key}>
            <Text fw={500} mb="xs">
              {t(key)}
            </Text>
            <Group>
              {entries?.length ? (
                entries.map((entry) => (
                  <Badge key={entry} variant="light">
                    {entry}
                  </Badge>
                ))
              ) : (
                <Text c="dimmed">
                  {key === "deviceGroups" ? "ANY" : "NONE"}
                </Text>
              )}
            </Group>
          </Paper>
        );
      })}
    </Stack>
  );
}
