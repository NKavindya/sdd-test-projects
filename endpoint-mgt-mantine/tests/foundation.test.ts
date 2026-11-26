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
import { relativeTime } from "../src/services/utils/dates";
import { describe, it, expect } from "vitest";
import { authorized, tenantDomain } from "../src/services/utils/authorization";
import { resolveDocumentation } from "../src/components/docs/resolveDocumentation";
import en from "../src/services/internationalization/locales/enUS.json";
import es from "../src/services/internationalization/locales/esES.json";
import fr from "../src/services/internationalization/locales/frFR.json";
import ja from "../src/services/internationalization/locales/jaJP.json";
describe("Spec authorization", () => {
  it("applies AND for flat and OR for nested requirements", () => {
    expect(authorized(["a"], ["a", "b"])).toBe(false);
    expect(authorized(["a"], [["a", "b"]])).toBe(true);
    expect(authorized(undefined, [])).toBe(false);
    expect(authorized([], [])).toBe(true);
    expect(authorized([], undefined)).toBe(false);
  });
  it("derives the final tenant suffix", () => {
    expect(tenantDomain("admin")).toBe("carbon.super");
    expect(tenantDomain("user@example.com@tenant")).toBe("tenant");
  });
});
describe("documentation resolution", () => {
  it("uses absolute, whitelabel, public map, hidden precedence", () => {
    expect(
      resolveDocumentation(
        "https://example.org/help",
        "https://docs.example.org",
        {},
        "https://uem.example.org",
      ),
    ).toBe("https://example.org/help");
    expect(
      resolveDocumentation(
        "/policy",
        "https://docs.example.org/",
        {},
        "https://uem.example.org",
      ),
    ).toBe("https://docs.example.org/policy");
    expect(
      resolveDocumentation(
        "policy",
        undefined,
        { policy: { path: "policy.xml" } },
        "https://uem.example.org",
      ),
    ).toBe("https://uem.example.org/endpoint-mgt/public/documents/policy.xml");
    expect(
      resolveDocumentation("policy", undefined, {}, "https://uem.example.org"),
    ).toBeUndefined();
    expect(
      resolveDocumentation(
        undefined,
        "https://example.org",
        {},
        "https://uem.example.org",
      ),
    ).toBeUndefined();
  });
});
it("ships complete locale packs", () => {
  for (const pack of [es, fr, ja])
    expect(Object.keys(pack).sort()).toEqual(Object.keys(en).sort());
});

it("formats minute and week recency without reducing everything to days", () => {
  const now = 1800000000000;
  expect(relativeTime(now - 300000, "enUS", now)).toBe("5 minutes ago");
  expect(relativeTime(now - 1209600000, "enUS", now)).toBe("2 weeks ago");
  expect(relativeTime(undefined, "enUS", now)).toBe("");
});
