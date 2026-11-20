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
export interface Config {
  defaultAppTitle: string;
  appName: string;
  publisherAppName: string;
  theme: { primaryColor: string };
  documents: Record<string, string>;
  serverVersion: string;
  currentYear: string;
  serverConfig: {
    invoker: {
      uri: string;
      deviceMgt: string;
      realtimeNotificationMgt: string;
      store: string;
    };
    loginUri: string;
    logoutUri: string;
    ssoLoginUri: string;
    ssoLogoutUri: string;
    userUri: string;
    scopeUri: string;
    grafanaUri: string;
    appUiConfigUri: string;
    birtReportHost: string;
    hubspotUri: string;
    platform: string;
  };
  analyticEnabledDomains: string[];
  grafanaConfig: Record<string, Record<string, string>>;
  hideUnAuthFunctionScope: string;
  deviceTypes: string[];
  operationStatus: Record<string, string>;
  refreshSingleDeviceView: boolean;
  singleDeviceViewRefreshInterval: number;
  isEnableMDMReportView: boolean;
  excludedBillingTenants: string[];
  geoMap: {
    url: string;
    attribution: string;
    defaultZoomLevel: number;
    timeout: number;
    geofences: { defaultZoomLevel: number; defaultCenter: [number, number] };
    deviceLocation: {
      defaultZoomLevel: number;
      defaultCenter: [number, number];
    };
  };
}
export async function loadConfig(): Promise<Config> {
  const response = await fetch("/endpoint-mgt/public/conf/config.json", {
    cache: "no-store",
  });
  if (!response.ok) throw new Error("config");
  const data = (await response.json()) as Config;
  if (
    !data.serverConfig?.invoker?.uri ||
    !data.serverConfig.userUri ||
    !Array.isArray(data.analyticEnabledDomains)
  )
    throw new Error("config");
  return data;
}
