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
import { storedValue, type ConfigurationEntry } from "./configuration";
export const zeroTouchHeaders =
  "modemtype,modemid,serialnumber,manufacturer,model,profiletype,profileid,reseller,resellername,ordernumber,phonenumber,modemid2,username";
export const zeroTouchFields = [
  {
    name: "configName",
    key: "Android_Zero_Touch_Config_Name",
    label: "ztconfigName",
    placeholder: "ztconfigNamePlaceholder",
    help: "ztconfigNameHelp",
    required: "ztconfigNameRequired",
  },
  {
    name: "customerID",
    key: "Android_Zero_Touch_Config_Customer_ID",
    label: "ztcustomerID",
    placeholder: "ztcustomerIDPlaceholder",
    help: "ztcustomerIDHelp",
    required: "ztcustomerIDRequired",
  },
  {
    name: "companyName",
    key: "Android_Zero_Touch_Config_Company_Name",
    label: "ztcompanyName",
    placeholder: "ztcompanyNamePlaceholder",
    help: "ztcompanyNameHelp",
    required: "ztcompanyNameRequired",
  },
  {
    name: "companyEmail",
    key: "Android_Zero_Touch_Config_Company_Email",
    label: "ztcompanyEmail",
    placeholder: "ztcompanyEmailPlaceholder",
    help: "ztcompanyEmailHelp",
    required: "ztcompanyEmailRequired",
  },
  {
    name: "phone",
    key: "Android_Zero_Touch_Config_Phone",
    label: "ztphone",
    placeholder: "ztphonePlaceholder",
    help: "ztphoneHelp",
    required: "ztphoneRequired",
  },
  {
    name: "tokenExpiry",
    key: "Android_Zero_Touch_Config_Token_Expiry",
    label: "zttokenExpiry",
    placeholder: "zttokenExpiryPlaceholder",
    help: "zttokenExpiryHelp",
    required: "zttokenExpiryRequired",
  },
  {
    name: "message",
    key: "Android_Zero_Touch_Config_Message",
    label: "ztmessage",
    placeholder: "ztmessagePlaceholder",
    help: "ztmessageHelp",
    required: "ztmessageRequired",
  },
  {
    name: "deviceUserCSV",
    key: "Android_Zero_Touch_Config_Device_User_CSV",
    label: "ztdeviceUserCSV",
    placeholder: "ztdeviceUserCSVPlaceholder",
    help: "ztdeviceUserCSVHelp",
    required: "ztdeviceUserCSVRequired",
  },
];
export function zeroTouchValues(entries: ConfigurationEntry[]) {
  const values: Record<string, string> = {};
  for (const field of zeroTouchFields)
    values[field.name] = String(storedValue(entries, field.key, ""));
  const minutes = values.tokenExpiry;
  if (minutes !== "" && Number.isFinite(Number(minutes)))
    values.tokenExpiry =
      Math.floor(Number(minutes) / 60) +
      ":" +
      String(Number(minutes) % 60).padStart(2, "0");
  else values.tokenExpiry = "";
  return values;
}
export function zeroTouchCsvError(csv: string) {
  if (!csv.trim()) return "ztdeviceUserCSVRequired";
  const rows = csv
    .trim()
    .split(/\r?\n/)
    .map((r) => r.trim());
  const headers = rows[0].split(",");
  if (headers.length !== 13) return "ztInvalidHeaders";
  if (headers.some((h, i) => h !== zeroTouchHeaders.split(",")[i]))
    return "ztInvalidHeaderCount";
  if (rows.slice(1).some((r) => r.split(",").length !== 13))
    return "ztInvalidDataCount";
  return null;
}
export function zeroTouchPayload(
  values: Record<string, string>,
  content: string,
  fileName: string,
) {
  const payload: Record<string, string> = {
    Android_Zero_Touch_Config_Service_Account: content,
    zeroTouchEsaFileName: fileName,
  };
  for (const f of zeroTouchFields) payload[f.key] = values[f.name];
  const [hours, minutes] = values.tokenExpiry.split(":").map(Number);
  payload.Android_Zero_Touch_Config_Token_Expiry = String(hours * 60 + minutes);
  return payload;
}
