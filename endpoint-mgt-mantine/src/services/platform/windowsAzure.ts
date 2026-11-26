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
export const windowsAzureFields: ConfigurationField[] = [
  {
    name: "azureEnrollmentTenantId",
    label: "azazureEnrollmentTenantId",
    kind: "text",
    defaultValue: "",
    tooltip: "azazureEnrollmentTenantIdHelp",
    requiredMessage: "azazureEnrollmentTenantIdRequired",
    placeholder: "azazureEnrollmentTenantIdPlaceholder",
  },
  {
    name: "azureEnrollmentDomain",
    label: "azazureEnrollmentDomain",
    kind: "text",
    defaultValue: "",
    tooltip: "azazureEnrollmentDomainHelp",
    requiredMessage: "azazureEnrollmentDomainRequired",
    placeholder: "azazureEnrollmentDomainPlaceholder",
  },
  {
    name: "azureEnrollmentAppURI",
    label: "azazureEnrollmentAppURI",
    kind: "text",
    defaultValue: "",
    tooltip: "azazureEnrollmentAppURIHelp",
    requiredMessage: "azazureEnrollmentAppURIRequired",
    placeholder: "azazureEnrollmentAppURIPlaceholder",
    section: "azApplicationHeading",
  },
  {
    name: "azureEnrollmentClientId",
    label: "azazureEnrollmentClientId",
    kind: "text",
    defaultValue: "",
    tooltip: "azazureEnrollmentClientIdHelp",
    requiredMessage: "azazureEnrollmentClientIdRequired",
    placeholder: "azazureEnrollmentClientIdPlaceholder",
  },
  {
    name: "azureEnrollmentClientSecret",
    label: "azazureEnrollmentClientSecret",
    kind: "password",
    defaultValue: "",
    tooltip: "azazureEnrollmentClientSecretHelp",
    requiredMessage: "azazureEnrollmentClientSecretRequired",
    placeholder: "azazureEnrollmentClientSecretPlaceholder",
  },
];
