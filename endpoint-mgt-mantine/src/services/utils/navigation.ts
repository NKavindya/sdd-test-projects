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
import type { ScopeRequirement } from "./authorization";
export interface NavigationItem {
  key: string;
  path: string;
  required?: ScopeRequirement;
  hide?: string;
  analytics?: boolean;
  children?: NavigationItem[];
  external?: boolean;
  disabled?: boolean;
  launch?: "tracker";
  id?: string;
}
export const navigation: NavigationItem[] = [
  {
    key: "endpointMgt",
    path: "",
    children: [
      {
        key: "endpoints",
        path: "",
        children: [
          {
            key: "dashboard",
            path: "/dashboard",
            analytics: true,
            hide: "dm:hide:dashboard",
          },
          {
            key: "allDevices",
            path: "/devices",
            required: ["dm:devices:view"],
            id: "tour-allDevices",
          },
          {
            key: "subtypes",
            path: "/subtypes",
            required: ["dm:subtypes:view"],
            disabled: true,
          },
          {
            key: "enrollDevice",
            path: "/devices/enroll",
            hide: "dm:hide:enroll:device",
            id: "tour-enrollDevice",
          },
          {
            key: "abmDevices",
            path: "/devices/dep-devices",
            hide: "dm:hide:abm:device",
          },
          {
            key: "abmProfiles",
            path: "/devices/dep-profiles",
            hide: "dm:hide:abm:profile",
          },
        ],
      },
      {
        key: "policies",
        path: "/policies",
        hide: "dm:hide:policies",
        id: "tour-policies",
      },
      { key: "geoFences", path: "/geo-fences", hide: "dm:hide:geo:fences" },
      {
        key: "locations",
        path: "/device-locations",
        hide: "dm:hide:device:locations",
      },
      {
        key: "reports",
        path: "/reports",
        required: ["dm:devices:details"],
        id: "tour-reports",
      },
    ],
  },
  {
    key: "configurations",
    path: "",
    hide: "dm:hide:config:configurations",
    id: "tour-configurations",
    children: [
      { key: "users", path: "/users", hide: "dm:hide:config:users" },
      { key: "roles", path: "/roles", hide: "dm:hide:config:roles" },
      { key: "tags", path: "/tags", required: ["tm:tags:view"] },
      { key: "groups", path: "/groups", hide: "dm:hide:config:groups" },
      {
        key: "certificates",
        path: "/configurations/certificates",
        hide: "dm:hide:config:certificates",
      },
      {
        key: "platform",
        path: "/configurations/platform-configuration",
        hide: "dm:hide:config:platform:config",
      },
    ],
  },
  {
    key: "appStore",
    path: "/store",
    external: true,
    hide: "dm:hide:app:store",
    id: "tour-appStore",
  },
  {
    key: "appPublisher",
    path: "/publisher",
    external: true,
    hide: "dm:hide:app:publisher",
    id: "tour-appPublisher",
  },
  {
    key: "analytics",
    path: "/analytics",
    analytics: true,
    hide: "dm:hide:analytics",
  },
  {
    key: "deviceTracker",
    path: "",
    launch: "tracker",
    hide: "dm:hide:device:tracker",
  },
];
export const createItems: NavigationItem[] = [
  { key: "user", path: "/users?add-new-user=true", required: ["um:users:add"] },
  { key: "role", path: "/roles?add-new-role=true", required: ["rm:roles:add"] },
  { key: "tag", path: "/tags?add-new-tag=true", required: ["tm:tags:create"] },
  {
    key: "group",
    path: "/groups/add-group",
    required: ["gm:admin:groups:add", "gm:groups:add"],
  },
  { key: "policy", path: "/policy/add", required: ["pm:policies:add"] },
  {
    key: "geoFence",
    path: "/geo-fences?add-new-geo-fence=true",
    required: ["dm:geo:geo-fence:manage"],
  },
  {
    key: "certificate",
    path: "/configurations/certificates?add-new-certificate=true",
    required: ["cm:cert:add"],
  },
  {
    key: "abmProfile",
    path: "/devices/dep-profiles?add-dep-profile=true",
    required: ["ios:dep:add"],
  },
];
export const searchItems: NavigationItem[] = [
  { key: "allDevices", path: "/devices", required: ["dm:devices:view"] },
  { key: "allUsers", path: "/users", required: ["um:users:user-details:view"] },
  { key: "allRoles", path: "/roles", required: ["rm:roles:view"] },
  { key: "allTags", path: "/tags", required: ["tm:tags:view"] },
  {
    key: "allGroups",
    path: "/groups",
    required: [["gm:admin:groups:view", "gm:groups:view"]],
  },
  { key: "allPolicies", path: "/policies", required: ["dm:policies:view"] },
  {
    key: "allGeoFences",
    path: "/geo-fences",
    required: ["dm:geo:geo-fence:manage"],
  },
  {
    key: "enrollDevice",
    path: "/devices/enroll",
    required: ["dm:device:enroll"],
  },
  {
    key: "allDepDevices",
    path: "/devices/dep-devices",
    required: ["ios:dep:view"],
  },
  {
    key: "allDepProfiles",
    path: "/devices/dep-profiles",
    required: ["ios:dep:view"],
  },
  ...createItems.map((item) => ({
    ...item,
    key: "add_" + item.key,
    ...(item.key === "group"
      ? {
          path: "/groups?add-new-group=true",
          required: [["gm:admin:groups:add", "gm:groups:add"]],
        }
      : {}),
  })),
  {
    key: "policyPriority",
    path: "/policy/priority",
    required: ["dm:policies:view"],
  },
  {
    key: "deviceLocations",
    path: "/device-locations",
    required: ["dm:geo:an:view"],
  },
  {
    key: "certificate",
    path: "/configurations/certificates",
    required: ["cm:cert:view"],
  },
  ...["general", "enrollment", "location-update"].map((leaf) => ({
    key: "config_" + leaf,
    path: "/configurations/platform-configuration/general-config/" + leaf,
    required: ["dm:conf:view"],
  })),
  ...[
    "android-general-configurations",
    "policy-config",
    "kiosk-provisioning",
    "android-for-work",
  ].map((leaf) => ({
    key: "config_" + leaf,
    path: "/configurations/platform-configuration/android/" + leaf,
    required: ["and:conf:view"],
  })),
  ...["mdm-profile", "ios-eula", "apns", "dep"].map((leaf) => ({
    key: "config_" + leaf,
    path: "/configurations/platform-configuration/ios/" + leaf,
    required: ["ios:conf:view"],
  })),
  {
    key: "config_windows",
    path: "/configurations/platform-configuration/windows",
    required: ["win:conf:view"],
  },
  {
    key: "config_geo",
    path: "/configurations/platform-configuration/alerting-config/geo",
    required: ["dm:conf:view"],
  },
];
