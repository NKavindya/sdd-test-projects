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
import { normalizeSchema } from "../policies/engine";
import { invoke } from "./client";
import type { Policy, PolicySchema, ProfileFeature } from "../policies/types";
export interface PolicyList {
  policies: Policy[];
  count: number;
}
export const listPolicies = (
  page = 1,
  size = 10,
  filters: Record<string, string> = {},
  signal?: AbortSignal,
) =>
  invoke<PolicyList>("/device-mgt/v1.0/policies/list", {
    params: {
      ...Object.fromEntries(Object.entries(filters).filter(([, v]) => !!v)),
      offset: (page - 1) * size,
      limit: size,
    },
    signal,
  });
export const allPolicies = (signal?: AbortSignal) =>
  invoke<PolicyList>("/device-mgt/v1.0/policies", {
    params: { offset: 0, limit: 0 },
    signal,
  });
export const getPolicy = (id: string, signal?: AbortSignal) =>
  invoke<Policy>(`/device-mgt/v1.0/policies/${encodeURIComponent(id)}`, {
    signal,
  });
export const getPolicySchema = (
  platform: string,
  search?: string,
  signal?: AbortSignal,
) =>
  invoke<PolicySchema>(
    `/device-mgt/${encodeURIComponent(platform)}/v1.0/configuration/policy-ui`,
    { params: search ? { search } : undefined, signal },
  ).then(normalizeSchema);
export const policyAction = (
  action: "activate" | "deactivate" | "remove",
  ids: number[],
) =>
  invoke(`/device-mgt/v1.0/policies/${action}-policy`, {
    method: "POST",
    data: ids,
  });
export const applyPolicyChanges = () =>
  invoke("/device-mgt/v1.0/policies/apply-changes", {
    method: "PUT",
    data: null,
  });
export const savePriorities = (values: { id: number; priority: number }[]) =>
  invoke("/device-mgt/v1.0/policies/priorities", {
    method: "PUT",
    data: values,
  });
export const changedPriorities = (rows: Policy[], saved: Policy[]) =>
  rows.flatMap((row, index) => {
    const old = saved.findIndex((p) => p.id === row.id);
    return old !== index || saved[old]?.priority === undefined
      ? [{ id: row.id, priority: index + 1 }]
      : [];
  });
export interface PolicyPayload {
  policyName: string;
  description: string;
  compliance: "enforce";
  ownershipType: null;
  active: boolean;
  policyType: "GENERAL" | "CORRECTIVE";
  profile: {
    profileName: string;
    deviceType: string;
    profileFeaturesList: ProfileFeature[];
  };
  roles?: string[];
  users?: string[];
  deviceGroups?: { id: number; name: string }[];
  correctiveActions?: unknown[];
  payloadVersion?: string;
}
export const savePolicy = (data: PolicyPayload, id?: string) =>
  invoke(`/device-mgt/v1.0/policies/${id ? encodeURIComponent(id) : ""}`, {
    method: id ? "PUT" : "POST",
    validateStatus: (status) => status === (id ? 200 : 201),
    data,
  });
