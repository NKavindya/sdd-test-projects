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
import { NavLink, Stack } from "@mantine/core";
import { Link, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useSession } from "../../../contexts/SessionContext";
const sections = [
  {
    path: "general-config",
    scope: "dm:conf:view",
    label: "pcGeneral",
    leaves: [
      ["general", "general"],
      ["device-statuses", "pcDeviceStatuses"],
      ["theme", "pcTheme"],
      ["enrollment", "pcEnrollment"],
      ["device-tasks", "pcDeviceTasks"],
      ["add-server", "pcFtp"],
      ["location-update", "pcLocation"],
      ["view-roles", "pcViewRoles", "dm:metadata:view"],
      ["device-table-info", "pcDeviceList", "dm:admin:metadata:view"],
      ["delete-certificates", "certificates", "dm:metadata:view"],
      ["service-providers", "pcServiceProviders", "dm:metadata:view"],
      ["conditional-access", "pcConditionalAccess", "dm:admin:cea:view"],
      ["notifications-config", "pcNotifications"],
      ["billing", "billing", "admin:tenant:view"],
      ["evaluate", "pcEvaluate", "admin:tenant:view"],
      [
        "task-manager",
        "pcTaskManager",
        "admin:tenant:view",
        "admin:dynamic-task-configurations:view",
      ],
    ],
  },
  {
    path: "android",
    scope: "and:conf:view",
    label: "pcAndroid",
    leaves: [
      ["android-general-configurations", "general"],
      ["policy-config", "andPolicy"],
      ["kiosk-provisioning", "pcKiosk"],
      ["android-for-work", "pcForWork"],
      ["zero-touch", "pcZeroTouch"],
    ],
  },
  {
    path: "ios",
    scope: "ios:conf:view",
    label: "pcIos",
    leaves: [
      ["mdm-profile", "pcMdmProfile"],
      ["ios-eula", "pcEula"],
      ["apns", "pcApns"],
      ["dep", "pcAbm"],
    ],
  },
  {
    path: "windows",
    scope: "win:conf:view",
    label: "pcWindows",
    leaves: [
      ["general-config", "general"],
      ["agent-config", "pcAgent"],
      ["azure-enrollment-config", "pcAzure"],
      ["admx-ingestion-config", "pcAdmx"],
      ["wns-config", "pcWns"],
      ["device-lock-configuration", "pcDeviceLock"],
    ],
  },
  {
    path: "firmware",
    scope: "dm:metadata:view",
    label: "pcFirmware",
    leaves: [
      ["config", "pcConfiguration"],
      ["model", "pcModels"],
    ],
  },
  {
    path: "alerting-config",
    scope: "dm:conf:view",
    label: "pcAlerting",
    leaves: [["geo", "geoFences"]],
  },
  {
    path: "reporting-config",
    scope: "admin:tenant:view",
    label: "pcReporting",
    leaves: [
      ["mail-alerts", "raMail"],
      ["report-templates", "raTemplates"],
      ["report-category", "raCategory"],
      ["report-permission", "raPermission"],
    ],
  },
  {
    path: "advanced-config",
    scope: "admin:tenant:view",
    label: "pcAdvanced",
    leaves: [["manage-tenants", "pcManageTenants"]],
  },
];
export default function PlatformNavigation() {
  const session = useSession();
  const { t } = useTranslation();
  const location = useLocation();
  const base = "/configurations/platform-configuration/";
  return (
    <Stack gap={2} w={260} miw={230}>
      {sections
        .filter(
          (s) =>
            session.can([s.scope]) &&
            (!["reporting-config", "advanced-config"].includes(s.path) ||
              session.domain === "carbon.super"),
        )
        .map((section) => (
          <NavLink
            key={section.path}
            label={t(section.label)}
            defaultOpened={location.pathname.includes("/" + section.path + "/")}
          >
            {section.leaves
              .filter(
                ([path, , ...scopes]) =>
                  session.can(scopes) &&
                  (!["billing", "evaluate", "task-manager"].includes(path) ||
                    session.domain === "carbon.super"),
              )
              .map(([path, label]) => (
                <NavLink
                  key={path}
                  component={Link}
                  to={base + section.path + "/" + path}
                  label={t(label)}
                  active={
                    location.pathname === base + section.path + "/" + path
                  }
                />
              ))}
          </NavLink>
        ))}
    </Stack>
  );
}
