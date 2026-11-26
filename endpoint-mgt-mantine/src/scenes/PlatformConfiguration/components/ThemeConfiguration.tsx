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
import {
  Box,
  Fieldset,
  Button,
  Center,
  Group,
  LoadingOverlay,
  Popover,
  Stack,
  Text,
  TextInput,
  Title,
} from "@mantine/core";
import { IconLock } from "@tabler/icons-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useSession } from "../../../contexts/SessionContext";
import { useThemeConfiguration } from "../hooks/useThemeConfiguration";
import ThemeImageInput from "./ThemeImageInput";
import ThemeEditor from "../../../components/ThemeEditor";
import { imageNames } from "../../../services/platform/theme";
export default function ThemeConfiguration() {
  const { t } = useTranslation();
  return useSession().can(["dm:whitelable:view", "dm:whitelable:update"]) ? (
    <Form />
  ) : (
    <Center mih={350}>
      <Stack align="center">
        <IconLock size={64} />
        <Title order={3}>{t("pcThemePermission")}</Title>
        <Text>{t("pcContactAdministrator")}</Text>
      </Stack>
    </Center>
  );
}
function Form() {
  const { t } = useTranslation();
  const flow = useThemeConfiguration();
  const [reset, setReset] = useState(false);
  return (
    <Box pos="relative" maw={720} mx="auto">
      <LoadingOverlay
        visible={flow.busy}
        loaderProps={{ children: <Text>{t("pcLoading")}</Text> }}
      />
      <form
        className="theme-form"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          void flow.save();
        }}
      >
        <Fieldset disabled={flow.busy} variant="unstyled">
          <Stack>
            <div className="directory-form">
              <TextInput
                label={t("pcAppTitle")}
                placeholder="ABC"
                value={flow.form.appTitle}
                onChange={(e) =>
                  flow.setForm({
                    ...flow.form,
                    appTitle: e.currentTarget.value,
                  })
                }
                error={
                  flow.errors.appTitle ? t(flow.errors.appTitle) : undefined
                }
                description={t("pcAppTitleHint")}
              />
            </div>
            {imageNames.map((name) => (
              <ThemeImageInput
                key={name}
                name={name}
                value={flow.form[name]}
                onChange={(value) =>
                  flow.setForm((f) => ({ ...f, [name]: value }))
                }
                error={flow.errors[name]}
              />
            ))}
            <Stack className="theme-image" gap="xs">
              <Text size="sm" fw={500}>
                {t("pcFooterText")}
              </Text>
              <ThemeEditor
                key={flow.version}
                value={flow.form.footerText}
                onChange={(footerText) =>
                  flow.setForm((f) => ({ ...f, footerText }))
                }
              />
              {flow.errors.footerText && (
                <Text c="red" size="xs">
                  {t(flow.errors.footerText)}
                </Text>
              )}
              <Text size="xs" c="dimmed">
                {t("pcFooterHint")}
              </Text>
            </Stack>
            <Group justify="end">
              <Popover opened={reset} onChange={setReset} withArrow>
                <Popover.Target>
                  <Button variant="default" onClick={() => setReset((v) => !v)}>
                    {t("pcResetDefaults")}
                  </Button>
                </Popover.Target>
                <Popover.Dropdown>
                  <Stack>
                    <Text size="sm">{t("pcResetThemeConfirm")}</Text>
                    <Group justify="end">
                      <Button variant="default" onClick={() => setReset(false)}>
                        {t("no")}
                      </Button>
                      <Button
                        onClick={() => {
                          setReset(false);
                          void flow.reset();
                        }}
                      >
                        {t("yes")}
                      </Button>
                    </Group>
                  </Stack>
                </Popover.Dropdown>
              </Popover>
              <Button type="submit" loading={flow.busy}>
                {t("save")}
              </Button>
            </Group>
          </Stack>
        </Fieldset>
      </form>
    </Box>
  );
}
