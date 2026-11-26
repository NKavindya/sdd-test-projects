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
import { Anchor, Breadcrumbs, Paper, Stack, Tabs, Text } from "@mantine/core";
import {
  IconBrandAndroid,
  IconBrandApple,
  IconBrandWindows,
} from "@tabler/icons-react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import Android from "./components/Android";
import Provisioning from "./components/Provisioning";
import Windows from "./components/Windows";
export default function Enroll() {
  const { t } = useTranslation();
  const [platform, setPlatform] = useState("android");
  return (
    <Paper p="lg">
      <Stack>
        <Tabs
          id="tour-platform-tabs"
          value={platform}
          onChange={(v) => setPlatform(v ?? "android")}
        >
          <Tabs.List>
            {[
              ["android", IconBrandAndroid],
              ["ios", IconBrandApple],
              ["windows", IconBrandWindows],
            ].map(([key, Icon]) => (
              <Tabs.Tab
                key={String(key)}
                value={String(key)}
                leftSection={
                  typeof Icon === "string" ? null : <Icon size={17} />
                }
              >
                {t(String(key))}
              </Tabs.Tab>
            ))}
          </Tabs.List>
        </Tabs>
        <Breadcrumbs fz="sm">
          <Anchor component={Link} to="/">
            {t("home")}
          </Anchor>
          <Anchor component={Link} to="/devices">
            {t("devices")}
          </Anchor>
          <Text size="sm">{t("enrollDevice")}</Text>
        </Breadcrumbs>
        <Paper
          key={platform}
          withBorder
          p="xl"
          id="tour-enrollment-instructions"
        >
          {platform === "android" ? (
            <Android />
          ) : platform === "ios" ? (
            <Provisioning ios />
          ) : (
            <Windows />
          )}
        </Paper>
      </Stack>
    </Paper>
  );
}
