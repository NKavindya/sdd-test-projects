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
import { invoke } from "./client";
import type { Esa } from "../platform/androidEnterprise";
const base = "/android-for-work/v1.0/google/enterprise";
export const enterpriseUpgrade = () =>
  invoke<{ enterpriseType: string; upgradeUrl?: string }>(
    "/device-mgt/android/v1.0/enterprise/upgrade-url",
  );
export const beginEnterpriseSignup = (data: {
  callbackURL: string;
  adminEmail?: string;
  allowedDomains?: string;
}) =>
  invoke<{ completionToken: string; signupURL: string }>(base + "/signup-url", {
    method: "POST",
    data,
  });
export const completeEnterpriseSignup = (
  completionToken: string,
  enterpriseToken: string,
) =>
  invoke<{ id: string }>(base + "/complete-signup", {
    method: "POST",
    data: { completionToken, enterpriseToken },
  });
export const createEnterpriseEsa = (enterpriseId: string) =>
  invoke<{ data: Esa }>(base + "/create-esa", {
    method: "POST",
    data: { enterpriseId, keyType: "googleCredentials" },
  }).then((value) => value.data);
export const unenrollEnterprise = (enterpriseId: string) =>
  invoke(base + "/unenroll/" + encodeURIComponent(enterpriseId));
