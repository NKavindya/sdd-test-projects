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
import { useCallback, useEffect, useState } from "react";
import {
  Alert,
  Anchor,
  Button,
  Checkbox,
  Divider,
  Grid,
  Group,
  Select,
  Stack,
  Text,
  Title,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useSession } from "../../../contexts/SessionContext";
import { useAsyncResource } from "../../../hooks/useAsyncResource";
import { getMetadata, parseMetadata } from "../../../services/api/metadata";
import { useDebouncedValue } from "@mantine/hooks";
import { Permission } from "../../../components/feedback";
import { searchUsernames } from "../../../services/api/users";
import { invoke } from "../../../services/api/client";
import { actionFailure } from "../../../services/utils/errors";
import QrPlaceholder from "./QrPlaceholder";
import NetworkSettings from "./NetworkSettings";
export const ownershipOptions = [
  "BYOD",
  "COPE",
  "COSU (KIOSK)",
  "GOOGLE WORK PROFILE",
  "Fully Managed",
];
export default function Provisioning({
  ios = false,
  back,
}: {
  ios?: boolean;
  back?: () => void;
}) {
  const { t } = useTranslation();
  const session = useSession();
  const [own, setOwn] = useState(false);
  const [username, setUsername] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [keyword] = useDebouncedValue(search, 800);
  const users = useAsyncResource(
    useCallback(
      (signal: AbortSignal) =>
        !own && keyword
          ? searchUsernames(keyword, signal)
          : Promise.resolve([]),
      [own, keyword],
    ),
  );
  useEffect(() => {
    if (users.error && !users.forbidden)
      notifications.show({
        title: t("error"),
        message: t("enrollmentUsersError"),
      });
  }, [users.error, users.forbidden, t]);
  const [mode, setMode] = useState<string | null>(null);
  const [network, setNetwork] = useState(false);
  const [version, setVersion] = useState(0);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const user = session.username.replace(/@[^@]+$/, "");
  const prefix = `${user}_${session.domain}_`;
  const canRead = session.can(["dm:metadata:view"]);
  const metadata = useAsyncResource(
    useCallback(
      async (signal: AbortSignal) => {
        if (!canRead) return { wifi: null, token: null, dep: null };
        const [wifi, token, dep] = await Promise.all([
          ios
            ? Promise.resolve(null)
            : getMetadata(prefix + "WiFi_Configuration", signal),
          ios
            ? Promise.resolve(null)
            : getMetadata(prefix + "Token_Configuration", signal),
          ios ? getMetadata("DEP_META_KEY", signal) : Promise.resolve(null),
        ]);
        return { wifi, token, dep };
      },
      [ios, canRead, prefix],
    ),
    version,
  );
  useEffect(() => {
    if (metadata.error)
      notifications.show({
        title: t("error"),
        message: t(ios ? "iosConfigsError" : "loadError"),
      });
  }, [metadata.error, ios, t]);
  useEffect(() => {
    if (!ios || metadata.loading || metadata.error || !canRead) return;
    let value: Record<string, unknown> = {};
    try {
      value = parseMetadata(metadata.value?.dep, {});
    } catch {
      return;
    }
    if (value.agentPackageName) return;
    notifications.show({ title: t("error"), message: t("abmAgentMissing") });
    const timer = setTimeout(
      () =>
        notifications.show({ title: t("error"), message: t("abmAgentAdd") }),
      1000,
    );
    return () => clearTimeout(timer);
  }, [ios, metadata.loading, metadata.error, metadata.value, canRead, t]);
  async function generate() {
    setBusy(true);
    setFailed(false);
    try {
      if (!ios) await invoke("/device-mgt/android/v1.0/configuration");
      setFailed(true);
      notifications.show({ title: t("error"), message: t("qrGenerateError") });
    } catch (error) {
      notifications.show({
        title: t("error"),
        ...actionFailure(error, t("androidConfigsError")),
      });
    } finally {
      setBusy(false);
    }
  }
  if (users.forbidden) return <Permission />;
  return (
    <Stack>
      <Title order={4} ta={ios ? "left" : "center"}>
        {t(ios ? "iosEnrollmentTitle" : "qrProvisioningTitle")}
      </Title>
      {!ios && <Divider />}
      <Grid gap="xl">
        <Grid.Col span={{ base: 12, md: 7 }}>
          <Stack>
            <Text size="sm">
              {t(ios ? "iosEnrollmentIntro" : "qrProvisioningIntro")}
            </Text>
            <Checkbox
              label={t("enrollLoggedIn")}
              checked={own}
              onChange={(e) => {
                setOwn(e.currentTarget.checked);
                setUsername(e.currentTarget.checked ? user : null);
              }}
            />
            <Select
              label={t("username")}
              placeholder={t("enterUsername")}
              searchable
              disabled={own}
              data={Array.from(
                new Set([
                  ...(username ? [username] : []),
                  ...(users.value ?? []),
                ]),
              )}
              searchValue={search}
              onSearchChange={setSearch}
              value={username}
              onChange={setUsername}
              nothingFoundMessage={t(users.loading ? "loading" : "noData")}
            />
            <Select
              label={t(ios ? "enrollmentMode" : "enrollmentType")}
              placeholder={t(ios ? "selectEnrollmentMode" : "selectOwnership")}
              required
              data={
                ios
                  ? [
                      "iosByodAgent",
                      "iosByodNoAgent",
                      "iosCorporateAgent",
                      "iosCorporateNoAgent",
                    ].map((key) => ({ value: key, label: t(key) }))
                  : ownershipOptions.map((value) => ({
                      value,
                      label:
                        value === "Fully Managed" ? t("fullyManaged") : value,
                    }))
              }
              value={mode}
              onChange={setMode}
            />
            {!ios &&
              (canRead ? (
                <Alert color="blue">
                  <Stack gap="xs">
                    <Text size="sm">
                      {t(
                        metadata.value?.wifi
                          ? "networkConfigured"
                          : "networkNotConfigured",
                      )}
                    </Text>
                    <Group>
                      <Button
                        variant="light"
                        disabled={
                          !session.can(["dm:metadata:create"]) ||
                          metadata.loading ||
                          !!metadata.error
                        }
                        onClick={() => setNetwork(true)}
                      >
                        {t("configureNetwork")}
                      </Button>
                    </Group>
                  </Stack>
                </Alert>
              ) : (
                <Text size="sm" c="dimmed">
                  {t("wifiNoPermission")}
                </Text>
              ))}
            <Group>
              <Button
                loading={busy}
                disabled={
                  !(username && mode) ||
                  (!ios && !session.can(["and:devices:enroll"]))
                }
                onClick={() => void generate()}
              >
                {t(ios ? "generateEnrollQr" : "generateQr")}
              </Button>
            </Group>
          </Stack>
        </Grid.Col>
        <Grid.Col span={{ base: 12, md: 5 }}>
          <Stack align="center">
            <QrPlaceholder />

            {failed && !ios && (
              <Anchor
                component={Link}
                to="/configurations/platform-configuration/android/general"
              >
                {t("navigateAndroidConfigs")}
              </Anchor>
            )}
          </Stack>
        </Grid.Col>
      </Grid>
      {back && (
        <Group justify="end">
          <Button variant="default" onClick={back}>
            {t("back")}
          </Button>
          <Button onClick={back}>{t("finish")}</Button>
        </Group>
      )}
      {network && (
        <NetworkSettings
          close={() => setNetwork(false)}
          wifi={metadata.value?.wifi ?? null}
          token={metadata.value?.token ?? null}
          onSaved={() => setVersion((v) => v + 1)}
        />
      )}
    </Stack>
  );
}
