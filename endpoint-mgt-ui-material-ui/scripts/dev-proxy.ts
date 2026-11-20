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
import type { ProxyOptions } from "vite";

/** HTTP loopback development only. Never used by the production bundle. */
export function loopbackCookie(cookie: string): string {
  // These prefixes require HTTPS even on a local origin; never change their identity.
  if (/^__(?:Host|Secure)-/i.test(cookie)) return cookie;
  const attributes = cookie.split(";").map((part) => part.trim());
  return [
    ...attributes.filter(
      (part, index) =>
        index === 0 || !/^(?:secure$|domain=|samesite=)/i.test(part),
    ),
    "SameSite=Lax",
  ].join("; ");
}

export function backendProxy(target: string): Record<string, ProxyOptions> {
  if (new URL(target).protocol !== "https:")
    throw new Error("UEM_ORIGIN must use HTTPS");
  const options: ProxyOptions = {
    target,
    changeOrigin: true,
    secure: true,
    configure(proxy) {
      proxy.on("proxyRes", (response) => {
        const cookies = response.headers["set-cookie"];
        if (cookies)
          response.headers["set-cookie"] = cookies.map(loopbackCookie);
      });
    },
  };
  // Deliberately exclude /endpoint-mgt: the SPA and its history fallback belong to Vite.
  return {
    "^/entgra-ui-request-handler(?:/|$)": options,
    "^/api(?:/|$)": options,
  };
}
