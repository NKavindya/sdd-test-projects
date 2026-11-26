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
export interface Certificate {
  serialNumber: string;
  deviceIdentifier?: string;
  username?: string;
  notBefore?: number | string;
  notAfter?: number | string;
  subject?: string;
  issuer?: string;
  certificateVersion?: number;
}
export interface CertificateList {
  certificates: Certificate[];
  count: number;
}
export const pemBody = (value: string) =>
  value
    .replace(/-----BEGIN CERTIFICATE-----|-----END CERTIFICATE-----/g, "")
    .trim();
export function certificateConfirmation(
  certificate: Certificate,
): "ios" | "device" | "generic" {
  return certificate.subject?.startsWith("CN=Profile Service (")
    ? "ios"
    : certificate.deviceIdentifier
      ? "device"
      : "generic";
}
