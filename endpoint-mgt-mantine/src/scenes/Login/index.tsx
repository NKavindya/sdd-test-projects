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
  Alert,
  Anchor,
  Button,
  Center,
  Paper,
  Stack,
  Text,
  TextInput,
  Title,
  Image,
} from "@mantine/core";
import { useForm } from "@mantine/form";
import { IconUser, IconLock, IconAlertTriangle } from "@tabler/icons-react";
import { notifications } from "@mantine/notifications";
import { useTranslation } from "react-i18next";
import { login } from "../../services/session";
import { ApiError } from "../../services/api/client";
import type { RuntimeConfig } from "../../services/api/types";
import { safeRedirect } from "../../services/utils/authorization";
import "./styles.css";
export default function Login({ config }: { config: RuntimeConfig }) {
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);
  const [invalid, setInvalid] = useState(false);
  const form = useForm({
    initialValues: { username: "", password: "" },
    validate: {
      username: (value) => (value ? null : t("usernameRequired")),
      password: (value) => (value ? null : t("passwordRequired")),
    },
  });
  async function submit(values: typeof form.values) {
    setBusy(true);
    setInvalid(false);
    try {
      await login(config, values.username, values.password);
      location.assign(
        safeRedirect(new URLSearchParams(location.search).get("redirect")),
      );
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) setInvalid(true);
      else
        notifications.show({
          title: t("loginProblem"),
          message: "",
          color: "red",
          autoClose: 10000,
        });
    } finally {
      setBusy(false);
    }
  }
  return (
    <Center className="login-page">
      <Stack w={380} maw="90vw">
        <Paper shadow="md" radius="md" p="xl">
          <Stack>
            <Image
              src="/endpoint-mgt/logo.svg"
              alt="Entgra EMM Portal"
              h={60}
              fit="contain"
              style={{ background: "#1d4b70", borderRadius: 4, padding: 4 }}
            />
            <Title ta="center" order={2}>
              {t("signIn")}
            </Title>
            <form onSubmit={form.onSubmit(submit)}>
              <Stack>
                <TextInput
                  name="username"
                  label={t("username")}
                  placeholder={t("username")}
                  autoFocus
                  autoComplete="username"
                  leftSection={<IconUser size={16} />}
                  {...form.getInputProps("username")}
                />
                <TextInput
                  name="password"
                  type="password"
                  label={t("password")}
                  placeholder={t("password")}
                  autoComplete="current-password"
                  leftSection={<IconLock size={16} />}
                  {...form.getInputProps("password")}
                />
                {busy && <Text c="dimmed">{t("loginLoading")}</Text>}
                {invalid && <Text c="red">{t("invalidLogin")}</Text>}
                <Button type="submit" fullWidth loading={busy}>
                  {t("logIn")}
                </Button>
              </Stack>
            </form>
          </Stack>
        </Paper>
        <Alert color="yellow" icon={<IconAlertTriangle />}>
          <Text size="xs">
            {t("cookieNotice")} <Anchor size="xs">{t("cookiePolicy")}</Anchor>{" "}
            {t("and")} <Anchor size="xs">{t("privacyPolicy")}</Anchor>.
          </Text>
        </Alert>
      </Stack>
    </Center>
  );
}
