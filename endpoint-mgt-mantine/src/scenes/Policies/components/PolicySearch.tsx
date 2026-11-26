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
import CriterionFilter from "../../../components/Directory/CriterionFilter";
export default function PolicySearch({
  search,
}: {
  search: (filters: Record<string, string>) => void;
}) {
  const options = (values: string[]) =>
    values.map((value) => ({ value, label: value }));
  return (
    <CriterionFilter
      title="searchPolicies"
      onSearch={search}
      criteria={[
        { key: "name", label: "policyNameField" },
        {
          key: "type",
          label: "policyType",
          options: options(["GENERAL", "CORRECTIVE"]),
        },
        {
          key: "status",
          label: "status",
          options: options(["ACTIVE", "INACTIVE"]),
        },
        {
          key: "deviceType",
          label: "deviceType",
          options: options(["android", "ios", "windows"]),
        },
      ]}
    />
  );
}
