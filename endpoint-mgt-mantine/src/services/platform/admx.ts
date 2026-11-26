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
export interface AdmxRow {
  namespace: string;
  featureCode: string;
  createDate: string;
  [key: string]: unknown;
}
export function admxNamespace(xml: string) {
  const doc = new DOMParser().parseFromString(xml, "application/xml");
  const namespace = doc
    .querySelector("policyNamespaces > target")
    ?.getAttribute("namespace");
  if (doc.querySelector("parsererror") || !namespace)
    throw new Error("Invalid ADMX");
  return namespace;
}
export function admxPayload(
  fileName: string,
  namespace: string,
  featureCode: string,
  BaseLocURI: string,
  base64String: string,
  today: string,
) {
  return {
    namespace,
    featureCode,
    language: "En_US",
    createDate: today,
    admxFileName: fileName,
    ADMLfileName: "",
    BaseLocURI,
    admxContent: { name: fileName, base64String },
    admlContent: null,
    admxIngestionResponse: true,
  };
}
