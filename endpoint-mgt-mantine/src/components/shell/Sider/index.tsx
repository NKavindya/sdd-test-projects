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
import { useEffect, useState } from "react";
import {
  ActionIcon,
  Anchor,
  Box,
  Image,
  Menu,
  NavLink,
  ScrollArea,
  Text,
  Tooltip,
} from "@mantine/core";
import {
  IconApps,
  IconSettings,
  IconDevices,
  IconChevronLeft,
  IconChevronRight,
  IconChartBar,
  IconUsers,
  IconShield,
  IconMapPin,
  IconFiles,
  IconCertificate,
  IconTags,
  IconUser,
} from "@tabler/icons-react";
import { Link, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useSession } from "../../../contexts/SessionContext";
import {
  navigation,
  type NavigationItem,
} from "../../../services/utils/navigation";
import { invoke } from "../../../services/api/client";
import { directoryFailure } from "../../Directory/feedback";
import "./styles.css";
const icons: Record<string, typeof IconApps> = {
  endpointMgt: IconApps,
  endpoints: IconDevices,
  configurations: IconSettings,
  analytics: IconChartBar,
  users: IconUser,
  roles: IconShield,
  tags: IconTags,
  groups: IconUsers,
  certificates: IconCertificate,
  locations: IconMapPin,
  reports: IconFiles,
  policies: IconShield,
};
export default function Sider({
  collapsed,
  onToggle,
}: {
  collapsed: boolean;
  onToggle: () => void;
}) {
  const { t } = useTranslation();
  const session = useSession();
  const { pathname } = useLocation();
  const [open, setOpen] = useState<Record<string, boolean>>({
    endpointMgt: true,
    endpoints: true,
  });
  function visible(item: NavigationItem): NavigationItem | undefined {
    if (item.hide && session.scopes.includes(item.hide)) return;
    if (item.required && !session.can(item.required)) return;
    if (
      item.analytics &&
      !session.config.analyticEnabledDomains.includes(session.domain)
    )
      return;
    const children = item.children
      ?.map(visible)
      .filter((child): child is NavigationItem => !!child);
    if (children && !children.length) return;
    return { ...item, children };
  }
  const entries = navigation
    .map(visible)
    .filter((item): item is NavigationItem => !!item);
  const active = (item: NavigationItem): boolean =>
    (!!item.path &&
      (pathname === item.path ||
        (item.path !== "/devices" && pathname.startsWith(item.path + "/")))) ||
    !!item.children?.some(active);
  async function launchTracker() {
    try {
      // The launch response contract remains unspecified. Fetch only the documented token path.
      await invoke<unknown>("/traccar-mgt/v1.0/traccar/token");
    } catch (error) {
      directoryFailure(error, "error");
    }
  }
  function renderItem(item: NavigationItem, depth = 0) {
    const Icon = icons[item.key] ?? IconApps;
    const label = t(item.key);
    if (item.launch === "tracker")
      return (
        <NavLink
          key={item.key}
          label={label}
          leftSection={<IconMapPin size={17} />}
          onClick={() => void launchTracker()}
        />
      );
    if (item.children) {
      return (
        <NavLink
          id={item.id}
          key={item.key}
          label={label}
          leftSection={<Icon size={17} />}
          opened={open[item.key] ?? active(item)}
          onChange={(value) =>
            setOpen((previous) => ({ ...previous, [item.key]: value }))
          }
          childrenOffset={20}
        >
          {item.children.map((child) => renderItem(child, depth + 1))}
        </NavLink>
      );
    }
    return (
      <NavLink
        id={item.id}
        key={item.key}
        renderRoot={(props) =>
          item.external ? (
            <a
              {...props}
              href={item.path}
              target="_blank"
              rel="noopener noreferrer"
            />
          ) : (
            <Link {...props} to={item.path} />
          )
        }
        target={item.external ? "_blank" : undefined}
        rel={item.external ? "noopener noreferrer" : undefined}
        label={label}
        leftSection={depth < 2 ? <Icon size={17} /> : undefined}
        active={active(item)}
        disabled={item.disabled}
      />
    );
  }
  const logo = session.branding[collapsed ? "logoIconImage" : "logoImage"];
  const imageUrl =
    (logo?.imageLocationType ?? logo?.imageType) === "URL"
      ? logo!.imageLocation
      : `/api/device-mgt/v1.0/whitelabel/${encodeURIComponent(session.domain)}/${collapsed ? "icon" : "logo"}`;
  const [imageFailed, setImageFailed] = useState(false);
  useEffect(() => setImageFailed(false), [imageUrl]);
  return (
    <Box className="sider">
      <Anchor component={Link} to="/" className="sider-logo">
        {imageFailed ? (
          <>
            <Image
              src="/endpoint-mgt/logo.svg"
              alt="Logo"
              fit="contain"
              h={64}
              w={collapsed ? 50 : 64}
            />
            {!collapsed && (
              <Text c="white" size="32px" fw={500}>
                {session.branding.appTitle ?? session.config.defaultAppTitle}
              </Text>
            )}
          </>
        ) : (
          <Image
            src={imageUrl}
            alt="Logo"
            fit="contain"
            h={64}
            w={collapsed ? 50 : 210}
            onError={() => setImageFailed(true)}
          />
        )}
      </Anchor>
      <ScrollArea className="sider-menu">
        {collapsed
          ? entries.map((item) => {
              const Icon = icons[item.key] ?? IconApps;
              if (item.launch === "tracker")
                return (
                  <Tooltip key={item.key} label={t(item.key)}>
                    <ActionIcon
                      variant="transparent"
                      c="white"
                      size="xl"
                      aria-label={t(item.key)}
                      onClick={() => void launchTracker()}
                    >
                      <IconMapPin />
                    </ActionIcon>
                  </Tooltip>
                );
              return item.children ? (
                <Menu key={item.key} position="right-start" trigger="hover">
                  <Menu.Target>
                    <ActionIcon
                      variant="transparent"
                      c="white"
                      size="xl"
                      aria-label={t(item.key)}
                    >
                      <Icon />
                    </ActionIcon>
                  </Menu.Target>
                  <Menu.Dropdown>
                    {item.children.map((child) => (
                      <Box key={child.key}>{renderItem(child)}</Box>
                    ))}
                  </Menu.Dropdown>
                </Menu>
              ) : (
                <Tooltip key={item.key} label={t(item.key)} position="right">
                  <ActionIcon
                    renderRoot={(props) =>
                      item.external ? (
                        <a
                          {...props}
                          href={item.path}
                          target="_blank"
                          rel="noopener noreferrer"
                        />
                      ) : (
                        <Link {...props} to={item.path} />
                      )
                    }
                    variant="transparent"
                    c="white"
                    size="xl"
                    aria-label={t(item.key)}
                  >
                    <Icon />
                  </ActionIcon>
                </Tooltip>
              );
            })
          : entries.map((item) => renderItem(item))}
      </ScrollArea>
      <ActionIcon
        className="sider-collapse"
        variant="transparent"
        c="white"
        onClick={onToggle}
        aria-label={t(collapsed ? "expandMenu" : "collapseMenu")}
      >
        {collapsed ? (
          <IconChevronRight size={18} />
        ) : (
          <IconChevronLeft size={18} />
        )}
      </ActionIcon>
    </Box>
  );
}
