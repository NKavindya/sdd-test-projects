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
import { useCallback } from "react";
import {
  Alert,
  Anchor,
  Button,
  Divider,
  Group,
  List,
  Stack,
  Text,
  Title,
} from "@mantine/core";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useSession } from "../../../contexts/SessionContext";
import { useAsyncResource } from "../../../hooks/useAsyncResource";
import { invoke } from "../../../services/api/client";
import { notifications } from "@mantine/notifications";
import { Permission } from "../../../components/feedback";
export default function ZeroTouch({ back }: { back: () => void }) {
  const { t } = useTranslation();
  const { can } = useSession();
  const allowed = can(["dm:metadata:view"]);
  const config = useAsyncResource(
    useCallback(
      (signal: AbortSignal) =>
        allowed
          ? invoke<{ configuration: { name: string; value: unknown }[] }>(
              "/device-mgt/android/v1.0/configuration",
              { signal },
            )
          : Promise.resolve({ configuration: [] }),
      [allowed],
    ),
  );
  const fields = [
    ["zeroEsa", "Service_Account"],
    ["customerId", "Customer_ID"],
    ["configurationName", "Name"],
    ["companyName", "Company_Name"],
    ["companyEmail", "Company_Email"],
    ["phone", "Phone"],
    ["message", "Message"],
    ["tokenExpiration", "Token_Expiry"],
    ["deviceUserCsv", "Device_User_CSV"],
  ];
  const missing = fields.filter(
    ([, key]) =>
      !config.value?.configuration?.some(
        (entry) =>
          entry.name === "Android_Zero_Touch_Config_" + key && !!entry.value,
      ),
  );
  const blocked = config.loading || !!config.error || missing.length > 0;
  const pending = () =>
    notifications.show({ color: "yellow", message: t("error") });
  return (
    <Stack>
      {can(["dm:metadata:view"]) ? (
        <>
          <Title order={4} ta="center">
            {t("enrollZero")}
          </Title>
          <Text size="sm">{t("zeroTouchIntro")}</Text>
          {config.error && <Alert color="red">{t("loadError")}</Alert>}
          {!config.loading && !config.error && missing.length > 0 && (
            <Alert color="yellow" title={t("zeroTouchMissing")}>
              <Text size="sm">{t("zeroTouchMissingIntro")}</Text>
              <Text fw={600}>{t("mandatory")}</Text>
              <List size="sm">
                {missing.map(([key]) => (
                  <List.Item key={key}>{t(key)}</List.Item>
                ))}
              </List>
              <Anchor
                component={Link}
                to="/configurations/platform-configuration/android/zero-touch"
              >
                {t("navigateZeroTouch")}
              </Anchor>
            </Alert>
          )}

          <Group>
            <Button disabled={blocked} onClick={pending}>
              {t("bulkEnrollmentSync")}
            </Button>
          </Group>
          {can(["and:conf:zero-touch-clean"]) && (
            <>
              <Divider />
              <Text>{t("zeroCleanupIntro")}</Text>
            </>
          )}
        </>
      ) : (
        <Permission />
      )}
      <Group>
        <Button variant="default" onClick={back}>
          {t("back")}
        </Button>
        {can(["dm:metadata:view", "and:conf:zero-touch-clean"]) && (
          <Button disabled={blocked} onClick={pending}>
            {t("cleanUp")}
          </Button>
        )}
      </Group>
    </Stack>
  );
}
