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
  deviceKey,
  operationPagination,
  listDevices,
  disenrollDevices,
  renameDevice,
  updateEnrollmentOwner,
  assignGroups,
  addDevicesToGroup,
  loadGroups,
  type Device,
} from "../src/services/api/devices";
import { invoke } from "../src/services/api/client";
vi.mock("../src/services/api/client", () => ({
  invoke: vi.fn().mockResolvedValue({ devices: [], count: 0 }),
}));
const device: Device = {
  name: "Pixel",
  type: "android",
  deviceIdentifier: "id/?",
  enrolmentInfo: { owner: "admin", ownership: "COPE", status: "ACTIVE" },
};
beforeEach(() => vi.clearAllMocks());
describe("device contract bindings", () => {
  it("uses the exact one-device assignment DTO and first-group bulk endpoint", async () => {
    await assignGroups(device, [3, 7]);
    expect(invoke).toHaveBeenLastCalledWith(
      "/device-mgt/v1.0/groups/device/assign",
      {
        method: "POST",
        data: {
          deviceIdentifier: { id: "id/?", type: "android" },
          deviceGroupIds: [3, 7],
        },
      },
    );
    await addDevicesToGroup(
      [device, { ...device, deviceIdentifier: "two", type: "ios" }],
      7,
    );
    expect(invoke).toHaveBeenLastCalledWith(
      "/device-mgt/v1.0/groups/id/7/devices/add",
      {
        method: "POST",
        data: [
          { id: "id/?", type: "android" },
          { id: "two", type: "ios" },
        ],
      },
    );
    await loadGroups(true, 99, 99);
    expect(invoke).toHaveBeenLastCalledWith(
      "/device-mgt/v1.0/admin/groups/hierarchy?depth=99&offset=0&limit=99",
    );
  });
  it("transfers enrollment with an owner query and deduplicated identifier array", async () => {
    await updateEnrollmentOwner(
      [device, { ...device }, { ...device, deviceIdentifier: "second" }],
      "admin@test.com",
    );
    expect(invoke).toHaveBeenCalledExactlyOnceWith(
      "/device-mgt/v1.0/admin/devices/device-owner",
      {
        method: "PUT",
        params: { owner: "admin@test.com" },
        data: ["id/?", "second"],
      },
    );
  });
  it("applies repeated default statuses and correct page offset", async () => {
    await listDevices({ filters: {}, page: 3, size: 20 });
    const path = vi.mocked(invoke).mock.calls[0][0];
    const query = new URL(path, "http://example.org").searchParams;
    expect(query.get("offset")).toBe("40");
    expect(query.getAll("status")).toEqual([
      "ACTIVE",
      "INACTIVE",
      "CREATED",
      "UNREACHABLE",
    ]);
  });
  it("sends advanced conditions once in one POST", async () => {
    const conditions = [
      {
        state: "AND" as const,
        key: "DEVICE_MODEL",
        operator: "=",
        value: "Pixel",
        location: "London",
      },
    ];
    await listDevices({ page: 2, size: 10, filters: {}, conditions });
    expect(invoke).toHaveBeenCalledTimes(1);
    expect(invoke).toHaveBeenCalledWith(
      "/device-mgt/v1.0/devices/search-devices?offset=10&limit=10",
      { method: "POST", data: { conditions }, signal: undefined },
    );
  });
  it("uses the typed disenrollment map", async () => {
    await disenrollDevices([
      device,
      { ...device, type: "ios", deviceIdentifier: "other" },
    ]);
    expect(invoke).toHaveBeenCalledWith("/device-mgt/v1.0/devices/disenroll", {
      method: "PUT",
      data: { deviceTypeWithDeviceIds: { android: ["id/?"], ios: ["other"] } },
    });
  });
  it("encodes identifiers and trims rename names", async () => {
    await renameDevice(device, "  New Name  ");
    expect(invoke).toHaveBeenCalledWith(
      "/device-mgt/v1.0/devices/type/android/id/id%2F%3F/rename",
      { method: "POST", data: { name: "New Name" } },
    );
  });
  it("identifies enrollments independently", () => {
    expect(deviceKey(device)).not.toBe(
      deviceKey({
        ...device,
        enrolmentInfo: { ...device.enrolmentInfo, owner: "other" },
      }),
    );
  });
  it("maps All operation filters without enumerating devices", () => {
    expect(
      operationPagination(
        {
          name: "Pixel",
          type: "ALL",
          status: "REMOVED",
          user: "admin",
          ownership: "ALL",
        },
        90,
      ),
    ).toEqual({
      startIndex: 0,
      rowCount: 90,
      deviceName: "Pixel",
      owner: "admin",
      statusList: ["REMOVED"],
    });
  });
});

it("binds the runtime operationMeta envelope and group/device request targeting", async () => {
  const { operationMetadata, sendOperation, sendDeviceOperation } =
    await import("../src/services/api/operations");
  const feature = {
    code: "DEVICE_RING",
    metadataEntries: [
      {
        name: "operationMeta",
        value: {
          uri: "/api/device-mgt/android/v1.0/admin/devices/ring",
          method: "POST",
          scope: "and:ops:ring",
          uiParams: [],
        },
      },
    ],
  };
  expect(operationMetadata(feature).scope).toBe("and:ops:ring");
  await sendOperation(feature, { identifiers: ["42"] }, "group");
  expect(invoke).toHaveBeenLastCalledWith(
    "/device-mgt/android/v1.0/admin/devices/ring",
    {
      method: "POST",
      params: { type: "group" },
      data: { identifiers: ["42"] },
    },
  );
  await sendDeviceOperation(feature, { deviceIDs: ["phone"] }, "android", {});
  expect(invoke).toHaveBeenLastCalledWith(
    "/device-mgt/android/v1.0/admin/devices/ring",
    {
      method: "POST",
      params: { type: "device" },
      data: { operation: {}, otherIdentifiers: ["phone"] },
      validateStatus: expect.any(Function),
    },
  );
  const validateStatus = vi
    .mocked(invoke)
    .mock.calls.at(-1)?.[1]?.validateStatus;
  expect(validateStatus?.(201)).toBe(true);
  expect(validateStatus?.(200)).toBe(false);
});
it("matches library targeting for populated operations, Windows, wipe, secure folder and All", async () => {
  const { deviceOperationBody } =
    await import("../src/services/api/operations");
  const target = { deviceIDs: ["phone"] };
  expect(
    deviceOperationBody(target, "android", "/lock", { message: "hello" }),
  ).toEqual({ operation: { message: "hello" }, deviceIDs: ["phone"] });
  expect(
    deviceOperationBody(target, "windows", "/lock", { message: "hello" }),
  ).toEqual({ operation: { message: "hello" }, otherIdentifiers: ["phone"] });
  expect(deviceOperationBody(target, "android", "/wipe-data", {})).toEqual({
    operation: {},
    deviceIDs: ["phone"],
  });
  expect(deviceOperationBody(target, "android", "/secure-folder", {})).toEqual({
    operation: { command: "COMMAND_WIPE_FOLDER" },
    deviceIDs: ["phone"],
  });
  const all = {
    paginationRequest: { rowCount: 100 },
    includeIdentifiers: [],
    excludeIdentifiers: [],
  };
  expect(deviceOperationBody(all, "android", "/ring", {})).toEqual({
    operation: {},
    ...all,
  });
});
it("preserves a shared radio default and boolean defaults from operation metadata", async () => {
  const { operationDefaults } = await import("../src/services/api/operations");
  expect(
    operationDefaults({
      code: "CONFIG",
      metadataEntries: [
        {
          name: "operationMeta",
          value: {
            uiParams: [
              { type: "radio", key: "mode", defaultValue: "a" },
              { type: "radio", key: "mode" },
              { type: "checkbox", key: "flag", defaultValue: "true" },
            ],
          },
        },
      ],
    }),
  ).toEqual({ mode: "a", flag: true });
});
