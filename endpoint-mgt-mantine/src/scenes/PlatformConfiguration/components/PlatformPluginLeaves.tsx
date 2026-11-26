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
import WindowsLock from "./WindowsLock";
import WindowsWns from "./WindowsWns";
import WindowsAdmx from "./WindowsAdmx";
import WindowsAzure from "./WindowsAzure";
import WindowsAgent from "./WindowsAgent";
import WindowsGeneral from "./WindowsGeneral";
import IosAbm from "./IosAbm";
import IosApns from "./IosApns";
import IosEula from "./IosEula";
import IosMdmProfile from "./IosMdmProfile";
import AndroidZeroTouch from "./AndroidZeroTouch";
import AndroidEnterprise from "./AndroidEnterprise";
import ConfigurationFields from "./ConfigurationFields";
import { androidKioskFields } from "../../../services/platform/androidKiosk";
import AndroidPolicyConfiguration from "./AndroidPolicyConfiguration";
import AndroidGeneralConfiguration from "./AndroidGeneralConfiguration";
import type { usePlatformConfiguration } from "../hooks/usePlatformConfiguration";
export default function PlatformPluginLeaves({
  section,
  leaf,
  suffix,
  flow,
}: {
  section: string;
  leaf: string;
  suffix: string;
  flow: ReturnType<typeof usePlatformConfiguration>;
}) {
  return (
    <>
      {" "}
      {section === "windows" && leaf === "device-lock-configuration" && (
        <WindowsLock key={suffix} />
      )}
      {section === "windows" && leaf === "wns-config" && (
        <WindowsWns key={suffix} />
      )}
      {section === "windows" && leaf === "admx-ingestion-config" && (
        <WindowsAdmx key={suffix} />
      )}
      {section === "windows" && leaf === "azure-enrollment-config" && (
        <WindowsAzure key={suffix} />
      )}
      {section === "windows" && leaf === "agent-config" && (
        <WindowsAgent
          key={suffix}
          entries={flow.entries}
          busy={flow.busy}
          save={flow.save}
        />
      )}
      {section === "windows" && leaf === "general-config" && (
        <WindowsGeneral
          key={suffix}
          entries={flow.entries}
          busy={flow.busy}
          save={flow.save}
        />
      )}
      {section === "ios" && leaf === "dep" && <IosAbm key={suffix} />}
      {section === "ios" && leaf === "apns" && (
        <IosApns
          key={suffix}
          entries={flow.entries}
          busy={flow.busy}
          save={flow.save}
        />
      )}
      {section === "ios" && leaf === "ios-eula" && (
        <IosEula
          key={suffix}
          entries={flow.entries}
          busy={flow.busy}
          save={flow.save}
        />
      )}
      {section === "ios" && leaf === "mdm-profile" && (
        <IosMdmProfile
          key={suffix}
          entries={flow.entries}
          busy={flow.busy}
          save={flow.save}
        />
      )}
      {section === "android" && leaf === "android-general-configurations" && (
        <AndroidGeneralConfiguration
          key={suffix}
          entries={flow.entries}
          busy={flow.busy}
          save={flow.save}
        />
      )}
      {section === "android" && leaf === "policy-config" && (
        <AndroidPolicyConfiguration
          key={suffix}
          entries={flow.entries}
          busy={flow.busy}
          save={flow.save}
        />
      )}
      {section === "android" && leaf === "kiosk-provisioning" && (
        <ConfigurationFields
          key={suffix}
          entries={flow.entries}
          fields={androidKioskFields}
          busy={flow.busy}
          save={flow.save}
        />
      )}
      {section === "android" && leaf === "zero-touch" && (
        <AndroidZeroTouch
          key={suffix}
          entries={flow.entries}
          busy={flow.busy}
          save={flow.save}
        />
      )}
      {section === "android" && leaf === "android-for-work" && (
        <AndroidEnterprise
          key={suffix}
          entries={flow.entries}
          save={flow.save}
        />
      )}
    </>
  );
}
