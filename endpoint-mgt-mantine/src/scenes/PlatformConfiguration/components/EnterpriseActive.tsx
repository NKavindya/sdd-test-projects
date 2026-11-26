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
import { useState } from "react";
import {
  Accordion,
  Alert,
  Anchor,
  Button,
  Card,
  Code,
  CopyButton,
  Divider,
  Group,
  Popover,
  Stack,
  Text,
  Title,
} from "@mantine/core";
import { useTranslation } from "react-i18next";
import type { useAndroidEnterprise } from "../hooks/useAndroidEnterprise";
export default function EnterpriseActive({
  flow,
}: {
  flow: ReturnType<typeof useAndroidEnterprise>;
}) {
  const { t } = useTranslation();
  const [confirm, setConfirm] = useState(false);
  const detail = (label: string, value: string) =>
    value ? (
      <Group
        justify="space-between"
        p="sm"
        bg="white"
        style={{
          border: "1px solid var(--mantine-color-green-3)",
          borderRadius: 4,
        }}
      >
        <Text size="sm">
          <b>{t(label)}:</b> {value}
        </Text>
        <CopyButton value={value}>
          {({ copy }) => (
            <Button variant="subtle" size="xs" onClick={copy}>
              {t("copy")}
            </Button>
          )}
        </CopyButton>
      </Group>
    ) : null;
  return (
    <Stack maw={620} mx="auto" w="100%">
      {flow.accountType === "play" && flow.upgradeUrl && !flow.dismissed && (
        <Alert
          withCloseButton
          onClose={() => flow.setDismissed(true)}
          color="blue"
        >
          <Stack>
            <Text size="sm">{t("afwUpgradeDescription")}</Text>
            <Group>
              <Anchor
                href="https://support.google.com/work/android/answer/16147675"
                target="_blank"
                rel="noopener noreferrer"
              >
                {t("afwLearnMore")}
              </Anchor>
              <Button
                component="a"
                href={flow.upgradeUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                {t("afwUpgradeFree")}
              </Button>
            </Group>
          </Stack>
        </Alert>
      )}
      <Card
        withBorder
        p="xl"
        style={{
          background: "var(--mantine-color-green-0)",
          borderColor: "var(--mantine-color-green-3)",
        }}
      >
        <Stack>
          <Group>
            <Text c="green">●</Text>
            <Title order={4} c="green">
              {t("afwActive")}
            </Title>
          </Group>
          <Text size="sm">{t("afwActiveDescription")}</Text>
          {detail(
            "afwAccountType",
            t(
              flow.accountType === "work"
                ? "afwWorkAccount"
                : flow.accountType === "play"
                  ? "afwPlayAccount"
                  : "afwNotRecorded",
            ),
          )}
          {detail("afwEnterpriseId", flow.enterpriseId)}
          {detail(
            "afwEsa",
            String(
              flow.esa.client_email ??
                flow.esa.client_id ??
                t("afwEsaConfigured"),
            ),
          )}
          <Accordion>
            <Accordion.Item value="esa">
              <Accordion.Control>{t("afwViewPayload")}</Accordion.Control>
              <Accordion.Panel>
                <Code block>{JSON.stringify(flow.esa, null, 2)}</Code>
              </Accordion.Panel>
            </Accordion.Item>
          </Accordion>
        </Stack>
      </Card>
      {flow.enterpriseId && (
        <>
          <Divider label={t("afwUnenrollFromEmm")} labelPosition="center" />
          <Alert color="red" title={t("afwUnenrollEnterprise")}>
            {t("afwUnenrollWarning")}
          </Alert>
          <Group justify="end">
            <Popover opened={confirm} onChange={setConfirm} withArrow>
              <Popover.Target>
                <Button
                  color="red"
                  loading={flow.busy}
                  onClick={() => setConfirm((v) => !v)}
                >
                  {t("afwUnenroll")}
                </Button>
              </Popover.Target>
              <Popover.Dropdown>
                <Stack>
                  <Text size="sm">{t("afwUnenrollConfirm")}</Text>
                  <Group justify="end">
                    <Button variant="default" onClick={() => setConfirm(false)}>
                      {t("no")}
                    </Button>
                    <Button
                      onClick={() => {
                        setConfirm(false);
                        void flow.unenroll();
                      }}
                    >
                      {t("yes")}
                    </Button>
                  </Group>
                </Stack>
              </Popover.Dropdown>
            </Popover>
          </Group>
        </>
      )}
    </Stack>
  );
}
