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
import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  type DeviceGroup,
  groupCreateBody,
  filterGroups,
  visibleGroups,
  stripGroupMarkup,
} from "../src/services/groups/types";
import {
  groupHierarchy,
  createGroup,
  shareGroup,
  changeGroupDevices,
  getGroup,
  groupDevices,
  groupPolicies,
} from "../src/services/api/groups";
import { invoke } from "../src/services/api/client";
import type { Device } from "../src/services/api/devices";
vi.mock("../src/services/api/client", () => ({
  invoke: vi.fn().mockResolvedValue({ deviceGroups: [], count: 0 }),
}));
beforeEach(() => vi.clearAllMocks());
const groups = [
  {
    id: 1,
    name: "Office",
    owner: "admin",
    children: [
      { id: 4, name: "Windows Fleet", owner: "operator" },
      { id: 3, name: "COPE" },
    ],
  },
  { id: 2, name: "BYOD" },
];
describe("group model and managed APIs", () => {
  it("omits reserved groups, flattens only for filtering and orders newest first", () => {
    expect(visibleGroups(groups).map((g) => g.name)).toEqual(["Office"]);
    expect(filterGroups(groups, "", "").map((g) => g.id)).toEqual([1]);
    expect(
      filterGroups(groups, "windows", "OPERATOR").map((g) => g.id),
    ).toEqual([4]);
    expect(visibleGroups(groups)[0].children).toHaveLength(1);
  });
  it("builds the scene-defined create-with-roles body, trims only the name and strips inline markup", () => {
    expect(groupCreateBody(" Office ", " Desc ", "admin", [], 3)).toEqual({
      name: "Office",
      description: " Desc ",
      owner: "admin",
      parentGroupId: 3,
      roles: [],
    });
    expect(stripGroupMarkup("<b>Office</b> <i>fleet</i>")).toBe("Office fleet");
  });
  it("ignores malformed hierarchy records without crashing valid groups", () => {
    expect(
      bindGroupHierarchy({
        deviceGroups: [{ id: 99 } as DeviceGroup, { id: 5, name: "Valid" }],
        count: 2,
      }).list,
    ).toEqual([{ id: 5, name: "Valid" }]);
  });
  it("uses separate observed caps for grid and hierarchy", async () => {
    await groupHierarchy(true, "grid");
    expect(invoke).toHaveBeenLastCalledWith(
      "/device-mgt/v1.0/admin/groups/hierarchy",
      expect.objectContaining({
        params: { offset: 0, limit: 100, includeDeviceCount: true },
      }),
    );
    await groupHierarchy(false, "tree");
    expect(invoke).toHaveBeenLastCalledWith(
      "/device-mgt/v1.0/groups/hierarchy",
      expect.objectContaining({ params: { offset: 0, limit: 99, depth: 99 } }),
    );
  });
  it("creates only through the documented roles-share path and requires 201", async () => {
    const body = groupCreateBody("Office", "Desc", "admin", ["IT"]);
    await createGroup(body);
    expect(invoke).toHaveBeenLastCalledWith(
      "/device-mgt/v1.0/groups/roles/share",
      expect.objectContaining({ method: "POST", data: body }),
    );
    const status = vi.mocked(invoke).mock.calls.at(-1)![1]!.validateStatus!;
    expect(status(201)).toBe(true);
    expect(status(200)).toBe(false);
  });
  it("shares the authoritative group wrapper and sends identifier arrays on membership changes", async () => {
    await shareGroup(groups[0], ["IT"]);
    expect(invoke).toHaveBeenLastCalledWith(
      "/device-mgt/v1.0/groups/id/1/share",
      expect.objectContaining({ data: { group: groups[0], roles: ["IT"] } }),
    );
    await changeGroupDevices(
      1,
      [{ type: "android", deviceIdentifier: "phone" } as Device],
      true,
    );
    expect(invoke).toHaveBeenLastCalledWith(
      "/device-mgt/v1.0/groups/id/1/devices/remove",
      expect.objectContaining({
        method: "POST",
        data: [{ type: "android", id: "phone" }],
      }),
    );
  });
  it("keeps detail allowed flag and paged group-device and direct-policy loaders", async () => {
    await getGroup(1);
    expect(invoke).toHaveBeenLastCalledWith(
      "/device-mgt/v1.0/groups/id/1",
      expect.objectContaining({ params: { allowed: true } }),
    );
    await groupDevices(1, { page: 3, size: 20, filters: { name: "Phone" } });
    expect(invoke).toHaveBeenLastCalledWith(
      "/device-mgt/v1.0/groups/id/1/devices",
      expect.objectContaining({
        params: { offset: 40, limit: 20, name: "Phone" },
      }),
    );
    await groupPolicies(1, 2);
    expect(invoke).toHaveBeenLastCalledWith(
      "/device-mgt/v1.0/policies/list",
      expect.objectContaining({
        params: { groupId: 1, offset: 10, limit: 10 },
      }),
    );
  });
});

import { bindGroupHierarchy } from "../src/services/groups/hierarchy";
it("binds the live DeviceGroupList collection and flat parent relationships", () => {
  const result = bindGroupHierarchy({
    deviceGroups: [
      { id: 1, name: "Parent", parentGroupId: 0 },
      { id: 2, name: "Child", parentGroupId: 1 },
    ],
    count: 2,
  });
  expect(result.list).toHaveLength(1);
  expect(result.list[0].children?.map((g) => g.id)).toEqual([2]);
  expect(result.count).toBe(2);
});
