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
import type { ConfigurationField } from "./fields";
const boolOptions = [
  { value: "false", label: "pcFalse" },
  { value: "true", label: "pcTrue" },
];
export const androidKioskFields: ConfigurationField[] = [
  {
    name: "android.app.extra.PROVISIONING_DEVICE_ADMIN_COMPONENT_NAME",
    label: "andProvisioningComponent",
    kind: "text",
    defaultValue: "",
    tooltip: "andProvisioningComponentHint",
    placeholder: "andProvisioningComponentPlaceholder",
  },
  {
    name: "android.app.extra.PROVISIONING_DEVICE_ADMIN_PACKAGE_CHECKSUM",
    label: "andPackageChecksum",
    kind: "text",
    defaultValue: "",
    tooltip: "andPackageChecksumHint",
    placeholder: "andPackageChecksumPlaceholder",
  },
  {
    name: "android.app.extra.PROVISIONING_DEVICE_ADMIN_PACKAGE_DOWNLOAD_LOCATION",
    label: "andDownloadLocation",
    kind: "text",
    defaultValue: "",
    tooltip: "andDownloadLocationHint",
    placeholder: "andDownloadLocationPlaceholder",
  },
  {
    name: "android.app.extra.serverIp",
    label: "andServerAddress",
    kind: "text",
    defaultValue: "",
    tooltip: "andServerAddressHint",
    placeholder: "andServerAddressPlaceholder",
  },
  {
    name: "android.app.extra.PROVISIONING_SKIP_ENCRYPTION",
    label: "andEnableEncryption",
    kind: "select",
    defaultValue: "false",
    tooltip: "andEncryptionHint",
    options: boolOptions,
  },
  {
    name: "android.app.extra.PROVISIONING_LEAVE_ALL_SYSTEM_APPS_ENABLED",
    label: "andEnableSystemApps",
    kind: "select",
    defaultValue: "true",
    tooltip: "andSystemAppsHint",
    options: boolOptions,
  },
  {
    name: "android.app.extra.defaultOwner",
    label: "ownershipType",
    kind: "select",
    defaultValue: "BYOD",
    tooltip: "andOwnershipHint",
    options: [
      "BYOD",
      "COPE",
      "COSU",
      "WORK_PROFILE",
      "GOOGLE_WORK_PROFILE",
    ].map((value) => ({ value, label: value })),
  },
  {
    name: "android.app.extra.AuthType",
    label: "andAuthenticationType",
    kind: "checkbox",
    defaultValue: false,
    tooltip: "andAuthenticationHint",
    checkboxLabel: "andMssl",
  },
];
