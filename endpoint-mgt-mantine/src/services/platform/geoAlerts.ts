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
export interface GeoMail {
  mailReceivers: string[];
  mailSubject: string;
  mailBody: string;
}
export const emptyGeoMail: GeoMail = {
  mailReceivers: [],
  mailSubject: "",
  mailBody: "",
};
export function geoMailError(values: GeoMail) {
  return {
    mailReceivers: !values.mailReceivers.length
      ? "gaReceiversRequired"
      : values.mailReceivers.some(
            (v) => !/^\w+@[A-Za-z_]+\.[A-Za-z]{2,3}$/.test(v),
          )
        ? "gaInvalidEmail"
        : null,
    mailSubject: !values.mailSubject ? "gaSubjectRequired" : null,
    mailBody: !values.mailBody ? "gaBodyRequired" : null,
  };
}
export const geoMailPayload = (policy: string, values: GeoMail) => ({
  [policy]: JSON.stringify({ ...values, actionTypes: ["MAIL"] }),
});
