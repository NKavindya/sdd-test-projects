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
export const iosAbmFields: ConfigurationField[] = [
  {
    name: "agentPackageName",
    label: "abmagentPackageName",
    kind: "text",
    defaultValue: "",
    tooltip: "abmagentPackageNameHelp",
    section: "abmEnrollmentHeading",
  },
  {
    name: "consumerKey",
    label: "abmconsumerKey",
    kind: "text",
    defaultValue: "",
    tooltip: "abmconsumerKeyHelp",
    requiredMessage: "abmconsumerKeyRequired",
  },
  {
    name: "consumerSecret",
    label: "abmconsumerSecret",
    kind: "text",
    defaultValue: "",
    tooltip: "abmconsumerSecretHelp",
    requiredMessage: "abmconsumerSecretRequired",
  },
  {
    name: "accessToken",
    label: "abmaccessToken",
    kind: "text",
    defaultValue: "",
    tooltip: "abmaccessTokenHelp",
    requiredMessage: "abmaccessTokenRequired",
  },
  {
    name: "accessSecret",
    label: "abmaccessSecret",
    kind: "text",
    defaultValue: "",
    tooltip: "abmaccessSecretHelp",
    requiredMessage: "abmaccessSecretRequired",
  },
  {
    name: "accessTokenExpiry",
    label: "abmaccessTokenExpiry",
    kind: "text",
    defaultValue: "",
    tooltip: "abmaccessTokenExpiryHelp",
    requiredMessage: "abmaccessTokenExpiryRequired",
  },
  {
    name: "vppToken",
    label: "abmvppToken",
    kind: "text",
    defaultValue: "",
    tooltip: "abmvppTokenHelp",
    requiredMessage: "abmvppTokenRequired",
    section: "abmVppHeading",
  },
];
