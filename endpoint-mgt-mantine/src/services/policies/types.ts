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
export interface Rule {
  logic: string;
  validationMessage: string;
}
export interface Condition {
  key: string;
  values: unknown[];
}
export interface Option {
  definedValue: string | number;
  displayingValue: string;
}
export interface WidgetConfig {
  type?: string;
  placeholderValue?: string;
  rules?: Rule[];
  apiUrl?: string;
  arrayPath?: string;
  dataKey?: string;
  options?: Option[];
  valueType?: string;
  mode?: string;
  defineValueKey?: string;
  displayValueKey?: string;
  startOptionValue?: number;
  lastOptionValue?: number;
  valueDifference?: number;
  columns?: PolicyItem[];
  fileTypes?: string | string[];
  showContent?: boolean;
  setFileName?: boolean;
  url?: string;
  payload?: string;
  mainAttribute?: string;
  iteratorKeyValue?: string;
}
export interface PolicyItem {
  key: string;
  name?: string;
  label?: string;
  tooltip?: string;
  docLink?: string;
  divider?: string;
  subTitle?: string;
  notifications?: { type: string; value: string }[];
  value?: unknown;
  isRequired?: boolean;
  isHidden?: boolean;
  isNoneEmptyTable?: boolean;
  nullableValue?: unknown;
  conditions?: Condition[];
  error?: string | Record<string, unknown>;
  input?: WidgetConfig;
  checkbox?: WidgetConfig | boolean;
  select?: WidgetConfig;
  TextArea?: WidgetConfig | boolean;
  radioGroup?: WidgetConfig;
  timeSelector?: WidgetConfig;
  table?: WidgetConfig;
  upload?: WidgetConfig;
  apiTable?: WidgetConfig;
  text?: WidgetConfig | boolean;
  inputList?: WidgetConfig;
  searchInput?: WidgetConfig;
  packageSearchInput?: WidgetConfig;
}
export interface Content {
  key?: string;
  items?: PolicyItem[];
  subContents?: Content[];
  conditions?: Condition[];
}
export interface PolicyFeature {
  featureCode: string;
  content: Content;
  correctiveActions?: unknown[];
}
export interface PolicyPanel {
  key: string;
  name: string;
  description?: string;
  isActivePolicy: boolean;
  features: PolicyFeature[];
}
export interface AdmxElement {
  id?: string;
  name: string;
  type: string;
  required?: boolean;
  isRequired?: boolean;
  value?: unknown;
  values?: string[];
  label?: string;
}
export interface AdmxPolicy {
  name: string;
  displayName?: string;
  status?: string;
  isActivePolicy?: boolean;
  elements?: AdmxElement[];
  supportedOn?: string;
  description?: string;
}
export interface AdmxNamespace {
  namespace?: string;
  label?: string;
  policyArea: string;
  isActivePolicy?: boolean;
  policies: AdmxPolicy[];
}
export interface PolicySchema {
  /** Client state only, excluded from every profile payload. */
  keywordSelections?: Record<string, { general: string[]; admx: string[] }>;
  policies: PolicyPanel[];
  admxPolicies?: AdmxNamespace[];
}
export interface ProfileFeature {
  featureCode: string;
  deviceType: string;
  content: unknown;
  correctiveActions?: unknown[];
}
export interface Policy {
  id: number;
  profileId?: number;
  policyName: string;
  description: string;
  active: boolean;
  updated?: boolean;
  priority?: number;
  ownershipType?: string | null;
  compliance: string;
  policyType: "GENERAL" | "CORRECTIVE";
  created?: number | string;
  createdTimeStamp?: number | string;
  updatedTimeStamp?: number | string;
  policyPayloadVersion?: string;
  payloadVersion?: string;
  correctiveActions?: unknown[];
  roles?: string[];
  users?: string[];
  deviceGroups?: { id: number; name: string }[];
  profile: {
    deviceType: string;
    profileName?: string;
    profileFeaturesList: ProfileFeature[];
  };
}
export const discriminators = [
  "input",
  "checkbox",
  "select",
  "TextArea",
  "radioGroup",
  "timeSelector",
  "table",
  "upload",
  "apiTable",
  "text",
  "inputList",
  "searchInput",
  "packageSearchInput",
] as const;
export type Discriminator = (typeof discriminators)[number];
export const widgetType = (item: PolicyItem) =>
  discriminators.find((key) => item[key] !== undefined && item[key] !== null);
