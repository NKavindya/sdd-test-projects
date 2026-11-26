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
export interface RuntimeConfig {
  correctiveFeatureCodes: string[];
  defaultAppTitle: string;
  appName: string;
  publisherAppName: string;
  theme: { primaryColor: string };
  documents: Record<string, { name?: string; path: string }>;
  serverVersion: string;
  currentYear: string;
  serverConfig: {
    invoker: {
      uri: string;
      deviceMgt: string;
      realtimeNotificationMgt: string;
      store: string;
    };
    hubspotUri: string;
    loginUri: string;
    logoutUri: string;
    ssoLoginUri: string;
    ssoLogoutUri: string;
    userUri: string;
    scopeUri: string;
    grafanaUri: string;
    platform: string;
    appUiConfigUri: string;
    birtReportHost: string;
  };
  analyticEnabledDomains: string[];
  grafanaConfig: Record<string, Record<string, string>>;
  hideUnAuthFunctionScope: string;
  deviceTypes: string[];
  isEnableMDMReportView: boolean;
  excludedBillingTenants: string[];
  refreshSingleDeviceView: boolean;
  singleDeviceViewRefreshInterval: number;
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
export interface Branding {
  appTitle?: string;
  footerText?: string;
  docUrl?: string;
  logoImage?: {
    imageType?: string;
    imageLocationType?: string;
    imageLocation: string;
  };
  logoIconImage?: {
    imageType?: string;
    imageLocationType?: string;
    imageLocation: string;
  };
  faviconImage?: {
    imageType?: string;
    imageLocationType?: string;
    imageLocation: string;
  };
}
export interface UiConfig {
  isSsoEnable?: boolean;
  [key: string]: unknown;
}
export interface Feature {
  code: string;
  name?: string;
  description?: string;
  [key: string]: unknown;
}
