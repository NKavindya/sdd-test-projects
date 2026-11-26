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
import { splitStore, directoryOffset } from "../src/services/directory/types";
import {
  normalizePermissions,
  togglePermission,
  removedPermissions,
} from "../src/services/directory/permissions";
import {
  listUsers,
  createUser,
  updateUser,
  saveUserClaims,
  resetUserPassword,
  inviteUsers,
} from "../src/services/api/users";
import { listRoles, createRole, updateRole } from "../src/services/api/roles";
import {
  createTag,
  updateTag,
  deleteTag,
  mapTag,
} from "../src/services/api/tags";
import { invoke } from "../src/services/api/client";
vi.mock("../src/services/api/client", () => ({
  invoke: vi.fn().mockResolvedValue({}),
}));
const tree = [
  {
    resourcePath: "/root",
    displayName: "Root",
    nodeList: [
      {
        resourcePath: "/root/a",
        displayName: "A",
        nodeList: [{ resourcePath: "/root/a/leaf", displayName: "Leaf" }],
      },
      { resourcePath: "/root/b", displayName: "B" },
    ],
  },
];
beforeEach(() => vi.clearAllMocks());
describe("directory permission model", () => {
  it("splits only the first store separator and retains fixed offset behavior", () => {
    expect(splitStore("SECONDARY/a/b")).toEqual({
      domain: "SECONDARY",
      username: "a/b",
    });
    expect(splitStore("admin")).toEqual({
      domain: "PRIMARY",
      username: "admin",
    });
    expect(directoryOffset(3)).toBe(20);
  });
  it("cascades parents and excludes half-selected parents from payload", () => {
    const all = normalizePermissions(tree, ["/root"]);
    expect(all).toHaveLength(4);
    const partial = togglePermission(tree, all, "/root/a/leaf", false);
    expect(partial).toEqual(["/root/b"]);
    expect(togglePermission(tree, partial, "/root/a/leaf", true)).toEqual(all);
  });
  it("deduplicates removed nodes and clears explicitly rechecked nodes", () => {
    expect(removedPermissions(["/a", "/b"], ["/b"], ["/a"])).toEqual(["/a"]);
    expect(removedPermissions([], ["/a"], ["/a", "/z"])).toEqual(["/z"]);
  });
});
describe("directory managed API payloads", () => {
  it("uses searched user list and the observed unencoded role filter", async () => {
    await listUsers(3, 20, { firstName: "Ann" });
    expect(invoke).toHaveBeenLastCalledWith(
      "/device-mgt/v1.0/users/search",
      expect.objectContaining({
        params: { offset: 20, limit: 20, firstName: "Ann" },
      }),
    );
    await listRoles(3, 20, "a&raw");
    expect(invoke).toHaveBeenLastCalledWith(
      "/device-mgt/v1.0/roles?offset=20&limit=20&user-store=all&filter=a&raw",
      expect.anything(),
    );
  });
  it("sends canonical user bean fields without confirmation or update username", async () => {
    const profile = {
      firstname: "A",
      lastname: "B",
      emailAddress: "a@b.com",
      roles: ["IT"],
    };
    await createUser({ ...profile, username: "PRIMARY/a", password: "hello" });
    expect(invoke).toHaveBeenLastCalledWith(
      "/device-mgt/v1.0/users",
      expect.objectContaining({
        method: "POST",
        data: { ...profile, username: "PRIMARY/a", password: "hello" },
      }),
    );
    await updateUser("LDAP/a", profile);
    expect(invoke).toHaveBeenLastCalledWith(
      "/device-mgt/v1.0/users",
      expect.objectContaining({
        method: "PUT",
        params: { username: "a", domain: "LDAP" },
        data: profile,
      }),
    );
  });
  it("keeps claims a raw array and admin reset separate from own password", async () => {
    await saveUserClaims("LDAP/a", ["mac"]);
    expect(invoke).toHaveBeenLastCalledWith(
      "/device-mgt/v1.0/users/claims",
      expect.objectContaining({ data: ["mac"] }),
    );
    await resetUserPassword("LDAP/a", "secret");
    expect(invoke).toHaveBeenLastCalledWith(
      "/device-mgt/v1.0/admin/users/credentials",
      expect.objectContaining({
        params: { username: "a", domain: "LDAP" },
        data: { newPassword: "secret" },
      }),
    );
    await inviteUsers(["a"], [{ deviceType: "ios", enrollmentType: ["ABM"] }]);
    expect(invoke).toHaveBeenLastCalledWith(
      "/device-mgt/v1.0/users/send-invitation",
      expect.objectContaining({
        data: {
          usernames: ["a"],
          deviceEnrollmentTypes: [
            { deviceType: "ios", enrollmentType: ["ABM"] },
          ],
        },
      }),
    );
  });
  it("renames roles at the original address and preserves qualified names", async () => {
    await createRole({ roleName: "PRIMARY/new" });
    expect(invoke).toHaveBeenLastCalledWith(
      "/device-mgt/v1.0/roles",
      expect.objectContaining({ data: { roleName: "PRIMARY/new" } }),
    );
    await updateRole("LDAP/old", { roleName: "LDAP/new", users: [] });
    expect(invoke).toHaveBeenLastCalledWith(
      "/device-mgt/v1.0/roles/old",
      expect.objectContaining({
        params: { "user-store": "LDAP" },
        data: { roleName: "LDAP/new", users: [] },
      }),
    );
  });
  it("uses one-item tag batches without trimming and precise success statuses", async () => {
    await createTag({ name: "   ", description: "" });
    expect(invoke).toHaveBeenLastCalledWith(
      "/device-mgt/v1.0/tags",
      expect.objectContaining({ data: [{ name: "   ", description: "" }] }),
    );
    const opts = vi.mocked(invoke).mock.calls.at(-1)![1]!;
    expect(opts.validateStatus!(201)).toBe(true);
    expect(opts.validateStatus!(200)).toBe(false);
    await updateTag(7, { name: "a" });
    expect(invoke).toHaveBeenLastCalledWith(
      "/device-mgt/v1.0/tags",
      expect.objectContaining({ params: { tagId: 7 }, data: { name: "a" } }),
    );
    await deleteTag(7);
    expect(vi.mocked(invoke).mock.calls.at(-1)![1]!.validateStatus!(204)).toBe(
      true,
    );
  });
  it("sends JSON mapping bodies on both verbs", async () => {
    await mapTag(true, ["id1"], "android", "Warehouse");
    expect(invoke).toHaveBeenLastCalledWith(
      "/device-mgt/v1.0/tags/mapping",
      expect.objectContaining({
        method: "DELETE",
        data: {
          deviceIdentifiers: ["id1"],
          deviceType: "android",
          tags: ["Warehouse"],
        },
      }),
    );
    expect(vi.mocked(invoke).mock.calls.at(-1)![1]!.validateStatus!(204)).toBe(
      true,
    );
  });
});
