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
  Card,
  Divider,
  Group,
  Radio,
  Stack,
  TagsInput,
  Text,
  TextInput,
  Title,
} from "@mantine/core";
import { useTranslation } from "react-i18next";
import type { useAndroidEnterprise } from "../hooks/useAndroidEnterprise";
export default function EnterpriseSignup({
  flow,
}: {
  flow: ReturnType<typeof useAndroidEnterprise>;
}) {
  const { t } = useTranslation();
  const [invalid, setInvalid] = useState(false);
  return (
    <Stack>
      <Divider label={t("afwEmmInitiating")} labelPosition="center" />
      <Radio.Group value={flow.accountType} onChange={flow.setAccountType}>
        <Group justify="center">
          <Radio value="play" label={t("afwPlayAccount")} />
          <Radio value="work" label={t("afwWorkAccount")} />
        </Group>
      </Radio.Group>
      <Card withBorder p="xl">
        <Stack>
          <Title order={4}>
            {t(flow.accountType === "work" ? "afwWorkSignup" : "afwPlaySignup")}
          </Title>
          <Text size="sm">
            {t(
              flow.accountType === "work"
                ? "afwWorkSignupDescription"
                : "afwPlaySignupDescription",
            )}
          </Text>
          {flow.accountType === "work" && (
            <>
              <TextInput
                label={t("afwAdminEmail")}
                placeholder={t("afwAdminEmailPlaceholder")}
                value={flow.adminEmail}
                onChange={(e) => flow.setAdminEmail(e.currentTarget.value)}
                onBlur={() => flow.setAdminEmail(flow.adminEmail.trim())}
              />
              <TagsInput
                label={t("afwAllowedDomains")}
                placeholder={t("afwDomainsPlaceholder")}
                description={t("afwDomainsHint")}
                splitChars={[",", " "]}
                value={flow.domains}
                onChange={(values) =>
                  flow.setDomains(values.map((v) => v.trim()).filter(Boolean))
                }
              />
            </>
          )}
          <Group justify="center">
            <Button
              radius="xl"
              size="lg"
              loading={flow.busy}
              onClick={() => void flow.begin()}
            >
              {t("afwBegin")}
            </Button>
          </Group>
        </Stack>
      </Card>
      <Divider label={t("afwGoogleInitiating")} labelPosition="center" />
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (/\s/.test(flow.enterpriseId)) {
            setInvalid(true);
            return;
          }
          setInvalid(false);
          void flow.manualSave();
        }}
      >
        <Stack>
          <TextInput
            label={t("afwEnterpriseId")}
            value={flow.enterpriseId}
            onChange={(e) => flow.setEnterpriseId(e.currentTarget.value)}
            error={invalid ? t("afwNoSpaces") : undefined}
          />
          <Group justify="end">
            <Button type="submit" loading={flow.busy}>
              {t("save")}
            </Button>
          </Group>
        </Stack>
      </form>
    </Stack>
  );
}
