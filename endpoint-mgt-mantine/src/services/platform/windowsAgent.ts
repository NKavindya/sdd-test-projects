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
import { storedValue, type ConfigurationEntry } from "./configuration";
export const windowsAgentFields = [
  {
    name: "appxHostedLocation",
    label: "waappxHostedLocation",
    required: "waappxHostedLocationRequired",
    placeholder: "https://appxhostedlocation.appx",
    help: "waappxHostedLocationHelp",
  },
  {
    name: "packageFamilyName",
    label: "wapackageFamilyName",
    required: "wapackageFamilyNameRequired",
    placeholder: "Entgra.UEMDesktopAgent",
    help: "wapackageFamilyNameHelp",
  },
  {
    name: "appxCertificateHash",
    label: "waappxCertificateHash",
    required: "waappxCertificateHashRequired",
    placeholder:
      "0000000000000000000000000000000000000000000000000000000000000000",
    help: "waappxCertificateHashHelp",
  },
  {
    name: "appxDependencyUrls",
    label: "waappxDependencyUrls",
    required: "waappxDependencyUrlsRequired",
    placeholder:
      "https://dependency1.appx, https://dependency2.appx, https://dependency3.appx",
    help: "waappxDependencyUrlsHelp",
  },
  {
    name: "msiHostedLocation",
    label: "wamsiHostedLocation",
    required: "wamsiHostedLocationRequired",
    placeholder: "https://msihostedlocation.msi",
    help: "wamsiHostedLocationHelp",
  },
  {
    name: "msiProductId",
    label: "wamsiProductId",
    required: "wamsiProductIdRequired",
    placeholder: "613DB5B4-5CAT-451H-8279-011BZ0F1CDB9",
    help: "wamsiProductIdHelp",
  },
  {
    name: "msiFileHash",
    label: "wamsiFileHash",
    required: "wamsiFileHashRequired",
    placeholder:
      "0000000000000000000000000000000000000000000000000000000000000000",
    help: "wamsiFileHashHelp",
  },
];
export function windowsAgentValues(entries: ConfigurationEntry[]) {
  return {
    ...Object.fromEntries(
      [...windowsAgentFields.map((f) => f.name), "appxCertificate"].map(
        (name) => [name, String(storedValue(entries, name, ""))],
      ),
    ),
    agentInstallEnable:
      storedValue(entries, "agentInstallEnable", false) === true,
  };
}
export const certificateBody = (value: string) =>
  value
    .replace("-----BEGIN CERTIFICATE-----", "")
    .replace("-----END CERTIFICATE-----", "");
