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
import type { CertificateList } from "../certificates/types";
const base = "/certificate-mgt/v1.0/admin/certificates";
export const listCertificates = (
  page: number,
  size: number,
  filters: Record<string, string>,
  signal?: AbortSignal,
) =>
  invoke<CertificateList | null | never[]>(base, {
    params: { offset: (page - 1) * size, limit: size, ...filters },
    signal,
  }).then((v) => (!v || Array.isArray(v) ? { certificates: [], count: 0 } : v));
export const createCertificate = (serial: string, pem: string) =>
  invoke(base, {
    method: "POST",
    data: [{ serial, pem }],
    validateStatus: (s) => s === 201,
  });
export const deleteCertificate = (serialNumber: string) =>
  invoke(base, {
    method: "DELETE",
    params: { serialNumber },
    validateStatus: (s) => s === 200,
  });
