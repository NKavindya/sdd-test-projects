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
import TaskManager from "./TaskManager";
import EvaluateTenants from "./EvaluateTenants";
import BillingConfiguration from "./BillingConfiguration";
import NotificationConfigurations from "./NotificationConfigurations";
import ConditionalAccess from "./ConditionalAccess";
import ServiceProviders from "./ServiceProviders";
import DeviceListConfiguration from "./DeviceListConfiguration";
import MetadataToggle from "./MetadataToggle";
import LocationConfiguration from "./LocationConfiguration";
import FtpConfiguration from "./FtpConfiguration";
import DeviceTasks from "./DeviceTasks";
import EnrollmentConfiguration from "./EnrollmentConfiguration";
import ThemeConfiguration from "./ThemeConfiguration";
import DeviceStatuses from "./DeviceStatuses";
import GeneralConfiguration from "./GeneralConfiguration";
import type { usePlatformConfiguration } from "../hooks/usePlatformConfiguration";
export default function GeneralLeaf({
  leaf,
  suffix,
  flow,
}: {
  leaf: string;
  suffix: string;
  flow: ReturnType<typeof usePlatformConfiguration>;
}) {
  return (
    <>
      {leaf === "general" && (
        <GeneralConfiguration
          key={suffix}
          entries={flow.entries}
          busy={flow.busy}
          save={flow.save}
        />
      )}
      {leaf === "device-statuses" && <DeviceStatuses />}
      {leaf === "theme" && <ThemeConfiguration />}
      {leaf === "enrollment" && (
        <EnrollmentConfiguration
          key={suffix}
          entries={flow.entries}
          busy={flow.busy}
          save={flow.save}
        />
      )}
      {leaf === "device-tasks" && <DeviceTasks />}
      {leaf === "add-server" && (
        <FtpConfiguration
          key={suffix}
          entries={flow.entries}
          busy={flow.busy}
          save={flow.saveFull}
        />
      )}
      {leaf === "location-update" && (
        <LocationConfiguration
          key={suffix}
          entries={flow.entries}
          busy={flow.busy}
          save={flow.save}
        />
      )}
      {leaf === "view-roles" && (
        <MetadataToggle
          metaKey="SHOW_ALL_ROLES"
          field="isUserAbleToViewAllRoles"
          label="pcPublisherViewRoles"
          loadError="pcViewRolesLoadError"
          saveError="pcViewRolesSaveError"
          success="pcViewRolesSaved"
        />
      )}
      {leaf === "device-table-info" && (
        <DeviceListConfiguration
          key={suffix}
          entries={flow.entries}
          busy={flow.busy}
          saveFull={flow.saveFull}
        />
      )}
      {leaf === "delete-certificates" && (
        <MetadataToggle
          metaKey="CERTIFICATE_DELETE"
          field="isCertificateDelete"
          label="pcCertificateDeleteOption"
          loadError="pcDeleteCertLoadError"
          saveError="pcDeleteCertSaveError"
          success="pcDeleteCertSaved"
        />
      )}
      {leaf === "service-providers" && <ServiceProviders />}
      {leaf === "conditional-access" && <ConditionalAccess />}
      {leaf === "notifications-config" && <NotificationConfigurations />}
      {leaf === "billing" && <BillingConfiguration />}
      {leaf === "evaluate" && <EvaluateTenants />}
      {leaf === "task-manager" && <TaskManager />}
    </>
  );
}
