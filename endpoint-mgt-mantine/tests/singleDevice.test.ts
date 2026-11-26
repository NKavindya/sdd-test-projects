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
import { beforeEach, it, expect, vi } from "vitest";
import {
  changeDeviceStatus,
  getLocationHistory,
  updateOperation,
  updateOperations,
  devicePath,
} from "../src/services/api/singleDevice";
import { invoke } from "../src/services/api/client";
vi.mock("../src/services/api/client", () => ({
  invoke: vi.fn().mockResolvedValue({}),
  request: vi.fn(),
}));
beforeEach(() => vi.clearAllMocks());
it("encodes device route values and sends new status as a query", async () => {
  expect(devicePath("android", "id/?")).toBe(
    "/device-mgt/v1.0/devices/android/id%2F%3F",
  );
  await changeDeviceStatus("android", "id", "SUSPENDED");
  expect(invoke).toHaveBeenCalledWith(
    "/device-mgt/v1.0/devices/android/id/changestatus?newStatus=SUSPENDED",
    { method: "PUT" },
  );
});
it("uses the single-operation status DTO", async () => {
  await updateOperation("android", "id", {
    id: 12,
    code: "DEVICE_RING",
    status: "PENDING",
  });
  expect(invoke).toHaveBeenCalledWith(
    "/device-mgt/v1.0/devices/android/id/operation",
    {
      method: "PUT",
      data: { operationId: 12, status: "ERROR", operationCode: "DEVICE_RING" },
    },
  );
});
it("uses one bulk body of id/code pairs", async () => {
  await updateOperations("android", "id", [
    { id: 12, code: "DEVICE_RING", status: "PENDING" },
  ]);
  expect(invoke).toHaveBeenCalledWith(
    "/device-mgt/v1.0/devices/android/id/operations/status/ERROR",
    { method: "PUT", data: [{ id: 12, code: "DEVICE_RING" }] },
  );
});
it("requests path history with epoch milliseconds for devices and groups", async () => {
  await getLocationHistory("android", "id", 1000, 2000);
  await getLocationHistory(undefined, "22", 1000, 2000);
  expect(invoke).toHaveBeenNthCalledWith(
    1,
    "/device-mgt/v1.0/devices/android/id/location-history?from=1000&to=2000&type=path",
    { signal: undefined },
  );
  expect(invoke).toHaveBeenNthCalledWith(
    2,
    "/device-mgt/v1.0/devices/22/location-history?from=1000&to=2000&type=path",
    { signal: undefined },
  );
});
