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
  Button,
  Divider,
  Grid,
  Group,
  Select,
  Stack,
  Text,
  Title,
} from "@mantine/core";
import { IconDownload } from "@tabler/icons-react";
import { notifications } from "@mantine/notifications";
import { useTranslation } from "react-i18next";
import { useSession } from "../../../contexts/SessionContext";
import QrPlaceholder from "./QrPlaceholder";
import EnrollmentGuide from "./EnrollmentGuide";
import Provisioning from "./Provisioning";
import Manual from "./Manual";
import ExternalIdp from "./ExternalIdp";
import ZeroTouch from "./ZeroTouch";
export default function Android() {
  const { t } = useTranslation();
  const { can } = useSession();
  const [method, setMethod] = useState<string | null>("qr");
  const [active, setActive] = useState(false);
  const [guide, setGuide] = useState(false);
  const back = () => setActive(false);
  return (
    <>
      {active ? (
        method === "qr" ? (
          <Provisioning back={back} />
        ) : method === "manual" ? (
          <Manual back={back} />
        ) : method === "idp" ? (
          <ExternalIdp back={back} />
        ) : (
          <ZeroTouch back={back} />
        )
      ) : (
        <Stack gap="xl">
          <Grid gap="xl">
            <Grid.Col span={{ base: 12, md: 9 }}>
              <Stack>
                <Title order={4}>{t("enrollmentAgentTitle")}</Title>
                <Text size="sm">{t("enrollmentAgentIntro")}</Text>
                <Text size="sm">{t("enrollmentAgentSkip")}</Text>
                <Group>
                  <Button
                    leftSection={<IconDownload size={16} />}
                    onClick={() =>
                      notifications.show({
                        color: "yellow",
                        message: t("contractUnavailable"),
                      })
                    }
                  >
                    {t("downloadAgent")}
                  </Button>
                </Group>
              </Stack>
            </Grid.Col>
            <Grid.Col span={{ base: 12, md: 3 }}>
              <Stack align="center">
                {can(["dm:devices:enrollment-guide:view"]) && (
                  <Button
                    id="tour-enrollment-guide"
                    onClick={() => setGuide(true)}
                  >
                    {t("selfEnrollmentGuide")}
                  </Button>
                )}
                <QrPlaceholder small />
              </Stack>
            </Grid.Col>
          </Grid>
          <Divider />
          <Grid gap="xl">
            <Grid.Col span={{ base: 12, md: 9 }}>
              <Stack>
                <Title order={4}>{t("enrollmentAndroidTitle")}</Title>
                <Text size="sm">{t("enrollmentAndroidIntro")}</Text>
              </Stack>
            </Grid.Col>
            <Grid.Col span={{ base: 12, md: 3 }}>
              <Stack>
                <Select
                  aria-label={t("enrollmentMethod")}
                  value={method}
                  onChange={setMethod}
                  data={[
                    { value: "qr", label: t("enrollQr") },
                    { value: "manual", label: t("enrollManual") },
                    { value: "idp", label: t("enrollIdp") },
                    ...(can(["and:conf:zero-touch-sync"])
                      ? [{ value: "zero", label: t("enrollZero") }]
                      : []),
                  ]}
                />
                <Group justify="end">
                  <Button disabled={!method} onClick={() => setActive(true)}>
                    {t("next")}
                  </Button>
                </Group>
              </Stack>
            </Grid.Col>
          </Grid>
        </Stack>
      )}
      {guide && <EnrollmentGuide close={() => setGuide(false)} />}
    </>
  );
}
