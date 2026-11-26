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
export const wnsFields = [
  {
    name: "packageFamilyName",
    label: "wnspackageFamilyName",
    required: "wnspackageFamilyNameRequired",
    placeholder: "Entgra.Agent_e1fc9f01d392",
    help: "wnspackageFamilyNameHelp",
    agent: false,
    secret: false,
  },
  {
    name: "securityId",
    label: "wnssecurityId",
    required: "wnssecurityIdRequired",
    placeholder: "S-1-15-2-\u2026",
    help: "wnssecurityIdHelp",
    agent: false,
    secret: false,
  },
  {
    name: "clientSecret",
    label: "wnsclientSecret",
    required: "wnsclientSecretRequired",
    placeholder: "123456ab-1a2b-3c45-67de-1234ab567cd8",
    help: "wnsclientSecretHelp",
    agent: false,
    secret: true,
  },
  {
    name: "agentPackageFamilyName",
    label: "wnsagentPackageFamilyName",
    required: "wnsagentPackageFamilyNameRequired",
    placeholder: "Entgra.Agent_e1fc9f01d392",
    help: "wnsagentPackageFamilyNameHelp",
    agent: true,
    secret: false,
  },
  {
    name: "agentSecurityId",
    label: "wnsagentSecurityId",
    required: "wnsagentSecurityIdRequired",
    placeholder: "S-1-15-2-\u2026",
    help: "wnsagentSecurityIdHelp",
    agent: true,
    secret: false,
  },
  {
    name: "agentClientSecret",
    label: "wnsagentClientSecret",
    required: "wnsagentClientSecretRequired",
    placeholder: "123456ab-1a2b-3c45-67de-1234ab567cd8",
    help: "wnsagentClientSecretHelp",
    agent: true,
    secret: true,
  },
];
export function wnsPayload(values: Record<string, unknown>) {
  return Object.fromEntries(
    Object.entries(values).filter(
      ([name]) =>
        values.agentConfigEnabled ||
        !name.startsWith("agent") ||
        name === "agentConfigEnabled",
    ),
  );
}
