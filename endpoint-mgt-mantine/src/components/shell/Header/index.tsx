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
  ActionIcon,
  Avatar,
  Button,
  Group,
  Menu,
  Select,
  Tooltip,
} from "@mantine/core";
import { IconPlus, IconMapPin } from "@tabler/icons-react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { notifications } from "@mantine/notifications";
import { useSession } from "../../../contexts/SessionContext";
import { createItems, searchItems } from "../../../services/utils/navigation";
import { logout } from "../../../services/session";
import ChangePassword from "./ChangePassword";
import LiveNotifications from "./LiveNotifications";
export default function Header({ onTour }: { onTour: () => void }) {
  const { t, i18n } = useTranslation();
  const session = useSession();
  const navigate = useNavigate();
  const [password, setPassword] = useState(false);
  const options = searchItems
    .filter((item) => session.can(item.required ?? []))
    .map((item) => ({ value: item.path, label: t(item.key) }));
  return (
    <>
      <Group h="100%" px="lg" justify="space-between" wrap="nowrap">
        <Select
          className="navigation-search"
          aria-label={t("navigate")}
          placeholder={t("navigate")}
          leftSection={<IconMapPin size={18} />}
          searchable
          clearable
          value={null}
          data={options}
          onChange={(value) => {
            if (value) navigate(value);
          }}
          w={340}
          renderOption={({ option }) => (
            <Group>
              <Avatar size="sm" color="blue">
                <IconMapPin size={16} />
              </Avatar>
              <div>
                {option.label}
                <div style={{ fontSize: 10, color: "#888" }}>
                  {t("home")} &gt; {option.label}
                </div>
              </div>
            </Group>
          )}
        />
        <Group wrap="nowrap" gap="md">
          <Menu>
            <Menu.Target>
              <Button id="tour-create" rightSection={<IconPlus size={16} />}>
                {t("create")}
              </Button>
            </Menu.Target>
            <Menu.Dropdown>
              {createItems
                .filter((item) => session.can(item.required ?? []))
                .map((item) => (
                  <Menu.Item key={item.key} onClick={() => navigate(item.path)}>
                    {t(item.key)}
                  </Menu.Item>
                ))}
            </Menu.Dropdown>
          </Menu>
          <Select
            aria-label={t("language")}
            value={i18n.language}
            onChange={(value) => {
              if (value) {
                void i18n.changeLanguage(value);
                document.documentElement.lang = value.slice(0, 2);
              }
            }}
            allowDeselect={false}
            w={146}
            data={[
              { value: "enUS", label: "🇬🇧 " + t("languageEnglish") },
              { value: "frFR", label: "🇫🇷 " + t("languageFrench") },
              { value: "jaJP", label: "🇯🇵 " + t("languageJapanese") },
              { value: "esES", label: "🇪🇸 " + t("languageSpanish") },
            ]}
          />
          {session.config.isEnableMDMReportView && (
            <Tooltip label={t("mdmReport")}>
              <ActionIcon
                component="a"
                href="/mdm-reports"
                target="_blank"
                rel="noopener noreferrer"
                variant="light"
                radius="xl"
              >
                R
              </ActionIcon>
            </Tooltip>
          )}
          {session.can(["dm:notifications:view"]) && <LiveNotifications />}
          <Menu position="bottom-end">
            <Menu.Target>
              <ActionIcon
                id="tour-profile"
                variant="transparent"
                aria-label={t("profile")}
                size={38}
              >
                <Avatar color="blue" radius="xl">
                  {session.username[0]?.toUpperCase()}
                </Avatar>
              </ActionIcon>
            </Menu.Target>
            <Menu.Dropdown>
              <Menu.Label>{session.username}</Menu.Label>
              <Menu.Item onClick={() => setPassword(true)}>
                {t("changePassword")}
              </Menu.Item>
              {!session.config.excludedBillingTenants.includes(
                session.domain,
              ) && (
                <Menu.Item onClick={() => navigate("/billing")}>
                  {t("usage")}
                </Menu.Item>
              )}
              <Menu.Item onClick={onTour}>{t("startTour")}</Menu.Item>
              <Menu.Divider />
              <Menu.Item
                onClick={() => {
                  void logout(
                    session.config,
                    !!session.uiConfig.isSsoEnable,
                  ).catch(() =>
                    notifications.show({
                      title: t("error"),
                      message: t("logoutError"),
                      color: "red",
                    }),
                  );
                }}
              >
                {t("logout")}
              </Menu.Item>
            </Menu.Dropdown>
          </Menu>
        </Group>
      </Group>
      {password && <ChangePassword opened onClose={() => setPassword(false)} />}
    </>
  );
}
