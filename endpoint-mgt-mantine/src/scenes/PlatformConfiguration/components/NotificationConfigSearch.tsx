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
import { useRef, useState } from "react";
import CriterionFilter from "../../../components/Directory/CriterionFilter";
import { notificationCodes } from "../../../services/api/notificationConfiguration";
import type { NotificationKind } from "../../../services/platform/notificationConfiguration";
import { directoryFailure } from "../../../components/Directory/feedback";
export default function NotificationConfigSearch({
  type,
  onSearch,
}: {
  type: NotificationKind;
  onSearch: (filters: Record<string, string>) => void;
}) {
  const [names, setNames] = useState<string[]>([]);
  const [codes, setCodes] = useState<string[]>([]);
  const sequence = useRef({ name: 0, code: 0 });
  const suggest = async (key: "name" | "code", value: string) => {
    const current = ++sequence.current[key];
    const update = key === "name" ? setNames : setCodes;
    update([]);
    if (!value.trim()) return;
    try {
      const rows = await notificationCodes(type, { [key]: value });
      if (sequence.current[key] === current)
        update([
          ...new Set(
            rows.map((row) => (key === "name" ? row.name : row.operationCode)),
          ),
        ]);
    } catch (error) {
      directoryFailure(error, "ncCodeLoadError");
    }
  };
  return (
    <CriterionFilter
      title="ncSearch"
      onSearch={onSearch}
      criteria={[
        {
          key: "name",
          label: "name",
          placeholder: "ncEnterName",
          suggestions: names,
          onLookup: (value) => void suggest("name", value),
        },
        {
          key: "operationCode",
          label: "ncCode",
          placeholder: "ncEnterCode",
          suggestions: codes,
          onLookup: (value) => void suggest("code", value),
        },
        ...(type === "operation"
          ? [
              {
                key: "deviceType",
                label: "deviceType",
                options: ["android", "ios", "windows"].map((value) => ({
                  value,
                  label: value,
                })),
              },
            ]
          : []),
      ]}
    />
  );
}
