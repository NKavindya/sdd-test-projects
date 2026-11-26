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
import { useCallback, useEffect } from "react";
import {
  Button,
  Group,
  Select,
  Stack,
  Text,
  TextInput,
  Title,
} from "@mantine/core";
import { useForm } from "@mantine/form";
import { notifications } from "@mantine/notifications";
import { useTranslation } from "react-i18next";
import { useSession } from "../../../contexts/SessionContext";
import { useAsyncResource } from "../../../hooks/useAsyncResource";
import { getMetadata, parseMetadata } from "../../../services/api/metadata";
import { Permission } from "../../../components/feedback";
import { ownershipOptions } from "./Provisioning";
export default function ExternalIdp({ back }: { back: () => void }) {
  const { t } = useTranslation();
  const session = useSession();
  const allowed = session.can(["dm:metadata:view", "um:users:invite"]);
  const providers = useAsyncResource(
    useCallback(
      async (signal: AbortSignal) =>
        allowed
          ? parseMetadata<{ name: string; description: string }[]>(
              await getMetadata(session.domain + "_Service_Providers", signal),
              [],
            )
          : [],
      [allowed, session.domain],
    ),
  );
  useEffect(() => {
    if (providers.error)
      notifications.show({
        title: t("error"),
        message: t("serviceProvidersLoadError"),
      });
  }, [providers.error, t]);
  const form = useForm({
    initialValues: {
      username: "",
      email: "",
      serviceProvider: "",
      ownershipType: "",
    },
    validate: {
      username: (v) => (v.trim() ? null : t("fieldRequired")),
      email: (v) => (v.trim() ? null : t("fieldRequired")),
      serviceProvider: (v) =>
        providers.value?.length && !v ? t("serviceProviderRequired") : null,
      ownershipType: (v) => (v ? null : t("ownershipRequired")),
    },
  });
  return (
    <Stack>
      {allowed ? (
        <>
          <Title order={4} ta="center">
            {t("externalIdpTitle")}
          </Title>
          <Text size="sm">{t("externalIdpIntro")}</Text>

          <form
            noValidate
            onSubmit={form.onSubmit(() => {
              notifications.show({
                color: "yellow",
                message: t("error"),
              });
            })}
          >
            <Stack maw={800}>
              <TextInput
                label={t("username")}
                placeholder={t("enterUsername")}
                description={t("externalIdpUsernameHint")}
                required
                {...form.getInputProps("username")}
              />
              <TextInput
                label={t("emailAddress")}
                placeholder={t("invitationEmail")}
                description={t("externalIdpEmailHint")}
                required
                {...form.getInputProps("email")}
              />
              {!!providers.value?.length && (
                <Select
                  label={t("serviceProvider")}
                  placeholder={t("selectServiceProvider")}
                  data={providers.value.map((x) => x.name)}
                  required
                  {...form.getInputProps("serviceProvider")}
                />
              )}
              <Select
                label={t("ownershipType")}
                placeholder={t("selectOwnership")}
                required
                data={ownershipOptions}
                {...form.getInputProps("ownershipType")}
              />
              <Group justify="end">
                <Button variant="default" onClick={back}>
                  {t("back")}
                </Button>
                <Button type="submit">{t("inviteUsers")}</Button>
              </Group>
            </Stack>
          </form>
        </>
      ) : (
        <>
          <Permission />
          <Button variant="default" onClick={back}>
            {t("back")}
          </Button>
        </>
      )}
    </Stack>
  );
}
