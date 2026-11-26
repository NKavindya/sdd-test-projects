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
export type ScopeRequirement = (string | string[])[];
export function authorized(
  scopes: string[] | undefined,
  required: ScopeRequirement | undefined,
): boolean {
  return (
    !!scopes &&
    !!required &&
    required.every((term) =>
      Array.isArray(term)
        ? term.some((scope) => scopes.includes(scope))
        : !!term && scopes.includes(term),
    )
  );
}
export const hidden = (scopes: string[], requirements: string[]) =>
  requirements.some((scope) => scopes.includes(scope));
export function tenantDomain(username: string) {
  return username.includes("@")
    ? username.substring(username.lastIndexOf("@") + 1)
    : "carbon.super";
}
export function safeRedirect(value: string | null) {
  if (!value) return "/endpoint-mgt";
  try {
    const url = new URL(value, location.origin);
    if (
      url.origin === location.origin &&
      (url.pathname === "/endpoint-mgt" ||
        url.pathname.startsWith("/endpoint-mgt/")) &&
      !url.pathname.endsWith("/login")
    )
      return url.pathname + url.search + url.hash;
  } catch {
    return "/endpoint-mgt";
  }
  return "/endpoint-mgt";
}
