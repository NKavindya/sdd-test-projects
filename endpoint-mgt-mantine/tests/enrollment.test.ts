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
import { describe, it, expect, vi } from "vitest";
import {
  abmProfilePayload,
  escapeHtml,
  tokenSeconds,
  sendEnrollmentGuide,
  getAbmProfiles,
  assignAbmUser,
} from "../src/services/api/enrollment";
import { invoke } from "../src/services/api/client";
vi.mock("../src/services/api/client", () => ({
  invoke: vi.fn().mockResolvedValue({}),
}));
describe("enrollment contract and transformations", () => {
  it("forces removable when unsupervised and trims anchor certificates", () => {
    const payload = abmProfilePayload({
      profile_name: "Test",
      url: "https://example.test",
      org_magic: "org",
      department: "",
      support_phone_number: "",
      support_email_address: "",
      anchor_certs: " a, b , ,c ",
      skip_setup_items: [],
      is_supervised: false,
      is_mdm_removable: false,
      is_mandatory: false,
    });
    expect(payload.anchor_certs).toEqual(["a", "b", "c"]);
    expect(payload.is_mdm_removable).toBe(true);
    expect(
      abmProfilePayload({
        ...payload,
        anchor_certs: "",
        is_supervised: true,
        is_mdm_removable: false,
      }).is_mdm_removable,
    ).toBe(false);
  });
  it("converts token hours/minutes to seconds without accepting invalid minutes", () => {
    expect(tokenSeconds("3:05")).toBe(11100);
    expect(tokenSeconds("0:00")).toBe(0);
    expect(tokenSeconds("3:60")).toBeNull();
    expect(tokenSeconds("3:5")).toBeNull();
  });
  it("escapes transcript text before sending a raw string", async () => {
    const html = "<p>" + escapeHtml('<script>&"') + "</p>";
    expect(html).toBe("<p>&lt;script&gt;&amp;&quot;</p>");
    await sendEnrollmentGuide(html);
    expect(invoke).toHaveBeenLastCalledWith(
      "/device-mgt/v1.0/devices/enrollment/guide",
      {
        method: "POST",
        data: html,
        headers: { "Content-Type": "multipart/form-data" },
      },
    );
  });
  it("keeps ABM list requests at ten and enrollment serials as arrays", async () => {
    await getAbmProfiles(3);
    expect(invoke).toHaveBeenLastCalledWith(
      "/device-mgt/ios/v1.0/dep/profiles",
      { params: { offset: 20, limit: 10 }, signal: undefined },
    );
    const data = {
      serial: ["serial"],
      username: "operator",
      requireBasicAuth: true,
      requireAgentInstall: false,
    };
    await assignAbmUser(data);
    expect(invoke).toHaveBeenLastCalledWith(
      "/device-mgt/ios/v1.0/dep/devices/assign-user",
      { method: "POST", data },
    );
  });
});
