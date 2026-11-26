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
export interface EnrollmentConfiguration {
  serialNumbers: string[];
  userConfigurations: { username: string; serialNumbers: string[] }[];
  groupConfigurations: { groupName: string; serialNumbers: string[] }[];
}
export function parseEnrollment(source: string): EnrollmentConfiguration {
  const result: EnrollmentConfiguration = {
    serialNumbers: [],
    userConfigurations: [],
    groupConfigurations: [],
  };
  const lines = source
    .trim()
    .split(/\r?\n/)
    .filter((line) => line.trim());
  if (!lines.length) throw new Error("empty");
  for (const line of lines) {
    const colon = line.indexOf(":");
    if (colon !== line.lastIndexOf(":")) throw new Error("colon");
    const username = colon >= 0 ? line.slice(0, colon).trim() : "";
    const body = colon >= 0 ? line.slice(colon + 1) : line;
    if (!body.trim()) throw new Error("missing");
    const serialNumbers: string[] = [];
    const remainder = body.replace(
      /([^,()]+)\(([^()]*)\)/g,
      (_, group: string, serials: string) => {
        const numbers = serials.split("|").map((x) => x.trim());
        if (!group.trim() || numbers.some((x) => !x)) throw new Error("group");
        result.groupConfigurations.push({
          groupName: group.trim(),
          serialNumbers: numbers,
        });
        serialNumbers.push(...numbers);
        return "";
      },
    );
    if (/[()|]/.test(remainder)) throw new Error("shape");
    serialNumbers.push(
      ...remainder
        .split(",")
        .map((x) => x.trim())
        .filter(Boolean),
    );
    if (!serialNumbers.length) throw new Error("serials");
    if (username) result.userConfigurations.push({ username, serialNumbers });
    else result.serialNumbers.push(...serialNumbers);
  }
  return result;
}
export function downloadText(text: string, name: string, type = "text/plain") {
  const blob = new Blob([text], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}
