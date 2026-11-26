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
import { Card, Group, Loader, Stack, Text } from "@mantine/core";
import { IconCircleCheck, IconServer } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { useSession } from "../../../contexts/SessionContext";
import { Permission } from "../../../components/feedback";
import { useConditionalAccess } from "../hooks/useConditionalAccess";
import CeaDynamicForm from "./CeaDynamicForm";
export default function ConditionalAccess() {
  return useSession().can(["dm:admin:cea:view"]) ? <Content /> : <Permission />;
}
function Content() {
  const { t } = useTranslation();
  const flow = useConditionalAccess();
  if (!flow.servers) return <Loader />;
  const selected = flow.servers.find((s) => s.key === flow.selected);
  return (
    <Stack maw={760} mx="auto">
      <Group justify="center">
        {flow.servers.map((server) => (
          <Card
            key={server.key}
            component="button"
            type="button"
            withBorder
            onClick={() => flow.setSelected(server.key)}
            aria-pressed={server.key === flow.selected}
            style={{
              cursor: "pointer",
              borderColor:
                server.key === flow.selected
                  ? "var(--mantine-color-blue-5)"
                  : undefined,
            }}
          >
            <IconServer
              size={72}
              color="var(--mantine-color-blue-5)"
              style={{ alignSelf: "center", marginBottom: 12 }}
            />
            <Group>
              <Stack gap={4}>
                <Text fw={500}>{t(server.name)}</Text>
                <Text size="xs" c="dimmed">
                  {t(server.description)}
                </Text>
              </Stack>
              {server.key === flow.selected && <IconCircleCheck size={22} />}
            </Group>
          </Card>
        ))}
      </Group>
      {selected && (
        <CeaDynamicForm
          key={flow.selected + ":" + flow.version}
          server={selected}
          policy={flow.policy}
          busy={flow.busy}
          save={flow.save}
          sync={flow.sync}
          remove={flow.remove}
        />
      )}
    </Stack>
  );
}
