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
  Alert,
  Box,
  Fieldset,
  Flex,
  Loader,
  Paper,
  Title,
} from "@mantine/core";
import { Navigate, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useSession } from "../../contexts/SessionContext";
import { Permission } from "../../components/feedback";
import PageHeader from "../../components/PageHeader";
import PlatformNavigation from "./components/PlatformNavigation";
import PlatformPluginLeaves from "./components/PlatformPluginLeaves";
import ManageTenants from "./components/ManageTenants";
import ReportingLeaf from "./components/ReportingLeaf";
import GeoAlertConfiguration from "./components/GeoAlertConfiguration";
import FirmwareModels from "./components/FirmwareModels";
import FirmwareConfiguration from "./components/FirmwareConfiguration";
import GeneralLeaf from "./components/GeneralLeaf";
import { usePlatformConfiguration } from "./hooks/usePlatformConfiguration";
import type { PlatformGroup } from "../../services/platform/configuration";
import { ApiError } from "../../services/api/client";
const base = "/configurations/platform-configuration";
const titles: Record<string, string> = {
  "manage-tenants": "pcManageTenants",
  "report-permission": "raPermission",
  "report-category": "raCategory",
  "report-templates": "raTemplates",
  "mail-alerts": "raMailHeading",
  geo: "gaHeading",
  model: "fmHeading",
  config: "fwHeading",
  "device-lock-configuration": "wlHeading",
  "wns-config": "wnsHeading",
  "admx-ingestion-config": "admxHeading",
  "azure-enrollment-config": "azHeading",
  "agent-config": "waHeading",
  "general-config": "winGeneralHeading",
  dep: "abmHeading",
  apns: "apnsCertificate",
  "mdm-profile": "pcMdmProfile",
  "ios-eula": "iosEulaHeading",
  "android-general-configurations": "andCommunicationProtocol",
  "policy-config": "andPolicyConfiguration",
  "kiosk-provisioning": "andKioskProvisioning",
  "android-for-work": "afwConfiguration",
  "zero-touch": "zeroTouch",
  billing: "billing",
  evaluate: "pcEvaluate",
  "task-manager": "pcTaskManager",
  general: "pcGeneral",
  "device-statuses": "pcAllowedDeviceStatus",
  theme: "pcThemeConfigurations",
  enrollment: "pcEnrollmentConfigurations",
  "device-tasks": "pcTaskConfiguration",
  "add-server": "pcFtpHeading",
  "location-update": "pcLocationConfigurations",
  "view-roles": "pcRoleConfigurations",
  "device-table-info": "pcDeviceList",
  "delete-certificates": "pcCertificatesConfigurations",
  "service-providers": "pcServiceProviders",
  "conditional-access": "pcCeaServerSelection",
  "notifications-config": "pcNotifications",
};
const groupTitles: Record<string, string> = {
  "general-config": "pcGeneral",
  android: "pcAndroid",
  ios: "pcIos",
  windows: "pcWindows",
  "alerting-config": "pcAlerting",
};
const independentManage = [
  "theme",
  "device-tasks",
  "view-roles",
  "delete-certificates",
  "service-providers",
  "conditional-access",
  "notifications-config",
  "billing",
  "evaluate",
  "task-manager",
];
const blobLeaves = [
  "geo",
  "config",
  "model",
  "agent-config",
  "general-config",
  "apns",
  "mdm-profile",
  "ios-eula",
  "general",
  "enrollment",
  "add-server",
  "location-update",
  "device-table-info",
  "android-general-configurations",
  "policy-config",
  "kiosk-provisioning",
  "android-for-work",
  "zero-touch",
];
export default function PlatformConfiguration() {
  const location = useLocation();
  const session = useSession();
  if (
    ["/reporting-config", "/advanced-config"].some((p) =>
      location.pathname.startsWith(base + p),
    )
  )
    return session.domain === "carbon.super" &&
      session.can(["admin:tenant:view"]) ? (
      <Content />
    ) : (
      <Permission />
    );
  return session.can([
    ["dm:conf:view", "and:conf:view", "ios:conf:view", "win:conf:view"],
  ]) ? (
    <Content />
  ) : (
    <Permission />
  );
}
function Content() {
  const session = useSession();
  const { t } = useTranslation();
  const location = useLocation();
  const suffix = location.pathname.slice(base.length).replace(/^\//, "");
  const [section = "general-config", leaf = "general"] = suffix.split("/");
  const group = (
    ["general-config", "android", "ios", "windows", "alerting-config"].includes(
      section,
    )
      ? section
      : "general-config"
  ) as PlatformGroup;
  const prefix =
    group === "android"
      ? "and"
      : group === "ios"
        ? "ios"
        : group === "windows"
          ? "win"
          : "dm";
  const special = ["reporting-config", "advanced-config"].includes(section);
  const enabled = special
    ? session.domain === "carbon.super" && session.can(["admin:tenant:view"])
    : session.can([prefix + ":conf:view"]) &&
      (section !== "firmware" || session.can(["dm:metadata:view"]));
  const manage =
    special ||
    independentManage.includes(leaf) ||
    session.can([prefix + ":conf:manage"]);
  const flow = usePlatformConfiguration(
    group,
    enabled && blobLeaves.includes(leaf),
  );
  if (!suffix)
    return <Navigate to={base + "/general-config/general"} replace />;
  if (suffix === "android")
    return <Navigate to={base + "/android/communication-protocol"} replace />;
  if (suffix === "ios") return <Navigate to={base + "/ios/scep"} replace />;
  if (suffix === "windows")
    return <Navigate to={base + "/windows/general-config"} replace />;
  if (suffix === "firmware")
    return <Navigate to={base + "/firmware/config"} replace />;
  if (suffix === "alerting-config")
    return <Navigate to={base + "/alerting-config/geo"} replace />;
  if (suffix === "reporting-config")
    return <Navigate to={base + "/reporting-config/mail-alerts"} replace />;
  const content = () => {
    if (section === "ios" && leaf === "scep") return null;
    if (section === "android" && leaf === "communication-protocol") return null;
    if (
      !enabled ||
      (flow.failure instanceof ApiError && flow.failure.status === 403)
    )
      return <Permission />;
    if (flow.loading) return <Loader />;
    if (flow.failure) {
      if (["windows", "alerting-config"].includes(group)) return null;
      return <Alert color="red">{t("pcLoad" + group)}</Alert>;
    }
    return (
      <>
        <Title order={3} ta="center" mb="xl">
          {t(titles[leaf] ?? groupTitles[group])}
        </Title>
        {!manage && (
          <Alert color="yellow" mb="md">
            {t("pcManage" + group)}
          </Alert>
        )}
        <Fieldset
          disabled={!manage || flow.busy}
          inert={!manage || flow.busy}
          variant="unstyled"
          style={{ opacity: manage ? 1 : 0.5 }}
        >
          {section === "general-config" && (
            <GeneralLeaf leaf={leaf} suffix={suffix} flow={flow} />
          )}
          {section === "advanced-config" && leaf === "manage-tenants" && (
            <ManageTenants />
          )}
          {section === "reporting-config" && <ReportingLeaf leaf={leaf} />}
          {section === "alerting-config" && leaf === "geo" && (
            <GeoAlertConfiguration
              key={suffix}
              entries={flow.entries}
              busy={flow.busy}
              save={flow.save}
            />
          )}
          {section === "firmware" && leaf === "model" && (
            <FirmwareModels key={suffix} />
          )}
          {section === "firmware" && leaf === "config" && (
            <FirmwareConfiguration key={suffix} />
          )}
          <PlatformPluginLeaves
            key={suffix}
            section={section}
            leaf={leaf}
            suffix={suffix}
            flow={flow}
          />
        </Fieldset>
      </>
    );
  };
  return (
    <>
      <PageHeader
        title={t("pcTitle")}
        breadcrumbs={[{ label: t("configurations") }, { label: t("pcTitle") }]}
      />
      <Paper p="lg">
        <Flex gap="xl" wrap="wrap">
          <PlatformNavigation />
          <Box style={{ flex: 1, minWidth: 280 }} p="lg">
            {content()}
          </Box>
        </Flex>
      </Paper>
    </>
  );
}
