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
import { mergeConfiguration, type ConfigurationEntry } from "./configuration";
export interface FtpServer {
  serverurl: string;
  username?: string;
  password?: string;
  [key: string]: unknown;
}
export function readFtpServers(
  entries: ConfigurationEntry[],
  onParseError: () => void = () => {},
): FtpServer[] {
  return entries.flatMap((e) => {
    try {
      const value = JSON.parse(String(e.value));
      return value && typeof value.serverurl === "string" && value.serverurl
        ? [value as FtpServer]
        : [];
    } catch {
      onParseError();
      return [];
    }
  });
}
export function mergeFtpServers(
  entries: ConfigurationEntry[],
  servers: FtpServer[],
  deleted: FtpServer[],
  replaced: FtpServer[] = [],
): ConfigurationEntry[] {
  const merged = mergeConfiguration(
    entries.filter((entry) => {
      try {
        return !replaced.some(
          (server) =>
            server.serverurl === JSON.parse(String(entry.value))?.serverurl,
        );
      } catch {
        return true;
      }
    }),
    Object.fromEntries(
      servers.map((server, index) => [String(index), JSON.stringify(server)]),
    ),
  );
  const seen = new Set<string>();
  const deletedUrls = new Set(deleted.map((server) => server.serverurl));
  return merged.filter((entry) => {
    try {
      const value = JSON.parse(String(entry.value));
      if (!value || typeof value.serverurl !== "string") return true;
      if (deletedUrls.has(value.serverurl) || seen.has(value.serverurl))
        return false;
      seen.add(value.serverurl);
      return true;
    } catch {
      return true;
    }
  });
}
