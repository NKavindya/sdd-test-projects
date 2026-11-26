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
export function sendEnrollmentGuide(html: string) {
  return invoke("/device-mgt/v1.0/devices/enrollment/guide", {
    method: "POST",
    data: html,
    headers: { "Content-Type": "multipart/form-data" },
  });
}
export interface AbmProfile {
  uuid: string;
  profile_name: string;
  url: string;
  org_magic: string;
  department: string;
  support_phone_number: string;
  support_email_address: string;
  anchor_certs: string[];
  skip_setup_items: string[];
  is_supervised: boolean;
  is_mdm_removable: boolean;
  is_mandatory: boolean;
}
export interface AbmDevice {
  serial_number: string;
  model: string;
  username: string;
  profile_uuid: string;
  profile_status: string;
  requireBasicAuth: boolean;
  requireAgentInstall: boolean;
}
export interface AbmList<T> {
  devices?: T[];
  profiles?: T[];
  count?: number;
}
export const getAbmDevices = (page: number, signal?: AbortSignal) =>
  invoke<AbmList<AbmDevice> | AbmDevice[]>("/device-mgt/ios/v1.0/dep/devices", {
    params: { offset: (page - 1) * 10, limit: 10 },
    signal,
  });
export const getAbmProfiles = (page: number, signal?: AbortSignal) =>
  invoke<AbmList<AbmProfile> | AbmProfile[]>(
    "/device-mgt/ios/v1.0/dep/profiles",
    { params: { offset: (page - 1) * 10, limit: 10 }, signal },
  );
export const syncAbm = () =>
  invoke("/device-mgt/ios/v1.0/dep/devices/sync", { params: { limit: 100 } });
export function abmProfilePayload(
  values: Omit<AbmProfile, "uuid" | "anchor_certs"> & { anchor_certs: string },
) {
  return {
    ...values,
    anchor_certs: values.anchor_certs
      .split(",")
      .map((x) => x.trim())
      .filter(Boolean),
    is_mdm_removable: values.is_supervised ? values.is_mdm_removable : true,
  };
}
export const saveAbmProfile = (data: Omit<AbmProfile, "uuid">, uuid?: string) =>
  invoke(
    `/device-mgt/ios/v1.0/dep/devices/profile${uuid ? "/" + encodeURIComponent(uuid) : ""}`,
    { method: uuid ? "PUT" : "POST", data },
  );
export const assignAbmProfile = (data: {
  profile_uuid: string;
  devices: string[];
}) =>
  invoke("/device-mgt/ios/v1.0/dep/devices/assign-profile", {
    method: "POST",
    data,
  });
export const assignAbmUser = (data: {
  serial: string[];
  username: string;
  requireBasicAuth: boolean;
  requireAgentInstall: boolean;
}) =>
  invoke("/device-mgt/ios/v1.0/dep/devices/assign-user", {
    method: "POST",
    data,
  });
export const escapeHtml = (value: string) =>
  value.replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ]!,
  );
export const tokenSeconds = (value: string) => {
  if (!/^\d+:[0-5]\d$/.test(value)) return null;
  const [h, m] = value.split(":").map(Number);
  return h * 3600 + m * 60;
};
