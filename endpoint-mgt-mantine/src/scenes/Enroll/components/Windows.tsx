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
  Code,
  CopyButton,
  Divider,
  Grid,
  Group,
  Image,
  List,
  Paper,
  Radio,
  ScrollArea,
  Select,
  Stack,
  Stepper,
  Text,
  Title,
} from "@mantine/core";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
const counts: Record<string, number> = {
  traditional: 8,
  azureByod: 10,
  azureCope: 9,
  bulkByod: 17,
  bulkCope: 14,
  autopilot: 12,
};
export default function Windows() {
  const { t } = useTranslation();
  const [step, setStep] = useState(0);
  const [method, setMethod] = useState("traditional");
  const [subtype, setSubtype] = useState("");
  const selected =
    method === "azure" || method === "bulk"
      ? method + (subtype === "BYOD" ? "Byod" : "Cope")
      : method;
  const requiresSubtype = method === "azure" || method === "bulk";
  return (
    <Stack gap="xl">
      <Stepper active={step} size="sm" allowNextStepsSelect={false}>
        {[1, 2, 3].map((n) => (
          <Stepper.Step key={n} aria-label={t("stepNumber", { number: n })} />
        ))}
      </Stepper>
      <Grid gap="xl">
        <Grid.Col span={{ base: 12, md: 6 }}>
          <Stack>
            {step === 0 ? (
              <>
                <Title order={4}>{t("windowsEnrollmentInstruction")}</Title>
                <Text size="sm">{t("windowsEnrollmentIntro")}</Text>
                <Divider />
                <Title order={5}>{t("selectPreferredEnrollment")}</Title>
                <Select
                  aria-label={t("selectPreferredEnrollment")}
                  value={method}
                  onChange={(v) => {
                    setMethod(v ?? "traditional");
                    setSubtype("");
                  }}
                  data={["traditional", "azure", "bulk", "autopilot"].map(
                    (value) => ({ value, label: t("windows_" + value) }),
                  )}
                />
                <Alert color="blue">{t("windowsDescription_" + method)}</Alert>
                {requiresSubtype && (
                  <Radio.Group
                    value={subtype}
                    onChange={setSubtype}
                    label={t("subEnrollmentType")}
                    description={t("subEnrollmentMandatory")}
                  >
                    <Stack mt="sm">
                      {["BYOD", "COPE"].map((value) => (
                        <Radio
                          key={value}
                          value={value}
                          label={t(
                            "windows_" +
                              method +
                              (value === "BYOD" ? "Byod" : "Cope"),
                          )}
                        />
                      ))}
                    </Stack>
                  </Radio.Group>
                )}
              </>
            ) : step === 1 ? (
              <>
                <Title order={4}>{t("windows_" + selected)}</Title>
                <Accordion variant="contained">
                  <Accordion.Item value="info">
                    <Accordion.Control>
                      {t(
                        method === "traditional" || method === "autopilot"
                          ? "prerequisites"
                          : "additionalInformation",
                      )}
                    </Accordion.Control>
                    <Accordion.Panel>
                      <Text size="sm">
                        {t("windowsPrerequisites_" + selected)}
                      </Text>
                    </Accordion.Panel>
                  </Accordion.Item>
                </Accordion>
                <Text fw={600}>{t("requiredSteps")}</Text>
                <ScrollArea h={300} type="always">
                  <Paper p="md" bg="#eee">
                    <List type="ordered" spacing="md" size="sm">
                      {Array.from({ length: counts[selected] ?? 0 }, (_, i) => (
                        <List.Item key={i}>
                          <Text size="sm">
                            {t(`windowsStep_${selected}_${i + 1}`)}
                          </Text>
                          {selected === "autopilot" && i === 2 && (
                            <Stack mt="xs">
                              {[
                                "PowerShell.exe -ExecutionPolicy Bypass",
                                "Install-Script -name Get-WindowsAutopilotInfo -Force",
                                "Set-ExecutionPolicy -Scope Process -ExecutionPolicy RemoteSigned",
                                "Get-WindowsAutopilotInfo -Online",
                                "Start ms-availablenetworks:",
                              ].map((command) => (
                                <Group key={command} wrap="nowrap">
                                  <Code style={{ overflowWrap: "anywhere" }}>
                                    {command}
                                  </Code>
                                  <CopyButton value={command}>
                                    {({ copied, copy }) => (
                                      <Button
                                        variant="subtle"
                                        size="compact-xs"
                                        onClick={copy}
                                      >
                                        {t(copied ? "copied" : "copy")}
                                      </Button>
                                    )}
                                  </CopyButton>
                                </Group>
                              ))}
                            </Stack>
                          )}
                        </List.Item>
                      ))}
                    </List>
                  </Paper>
                </ScrollArea>
              </>
            ) : (
              <>
                <Title order={4}>{t("endEnrollmentProcess")}</Title>
                <Text size="sm">
                  {t("enrollmentProcessEnd")}{" "}
                  <Anchor component={Link} to="/devices">
                    {t("allDevices")}
                  </Anchor>
                </Text>
                <Text size="sm">{t("enrollmentMoreHelp")}</Text>
              </>
            )}
            <Group>
              {step > 0 && (
                <Button variant="default" onClick={() => setStep(step - 1)}>
                  {t("previous")}
                </Button>
              )}
              {step < 2 && (
                <Button
                  disabled={step === 0 && requiresSubtype && !subtype}
                  onClick={() => setStep(step + 1)}
                >
                  {t("next")}
                </Button>
              )}
            </Group>
          </Stack>
        </Grid.Col>
        <Grid.Col span={{ base: 12, md: 6 }}>
          {step === 1 ? (
            <Paper bg="#eff8ff" withBorder p="xl" mih={350}>
              <Stack justify="center" h="100%">
                <Title order={3} c="#4288BA">
                  {t("windows_" + selected)}
                </Title>
              </Stack>
            </Paper>
          ) : (
            <Image
              src="/endpoint-mgt/illustrations/windows-enrollment.png"
              alt={t("windowsAccessWorkSchool")}
              fit="contain"
            />
          )}
        </Grid.Col>
      </Grid>
    </Stack>
  );
}
