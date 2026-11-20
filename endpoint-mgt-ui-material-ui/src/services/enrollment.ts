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
export function parseEnrollmentFile(content: string) {
  const serialNumbers: string[] = [];
  const userConfigurations: { username: string; serialNumbers: string[] }[] =
    [];
  const groupConfigurations: { groupName: string; serialNumbers: string[] }[] =
    [];
  for (const raw of content.split(/\r?\n/).filter((line) => line.trim())) {
    const colon = raw.indexOf(":");
    const username = colon < 0 ? "" : raw.slice(0, colon).trim();
    const body = colon < 0 ? raw : raw.slice(colon + 1);
    const serials: string[] = [];
    for (const part of body
      .split(",")
      .map((p) => p.trim())
      .filter(Boolean)) {
      const group = /^([^()]+)\(([^()]*)\)$/.exec(part);
      if (group) {
        const numbers = group[2]
          .split("|")
          .map((v) => v.trim())
          .filter(Boolean);
        groupConfigurations.push({
          groupName: group[1].trim(),
          serialNumbers: numbers,
        });
        serials.push(...numbers);
      } else serials.push(part);
    }
    if (username) userConfigurations.push({ username, serialNumbers: serials });
    else serialNumbers.push(...serials);
  }
  return { serialNumbers, userConfigurations, groupConfigurations };
}
