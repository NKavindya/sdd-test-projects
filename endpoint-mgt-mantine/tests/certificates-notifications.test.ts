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
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  pemBody,
  certificateConfirmation,
} from "../src/services/certificates/types";
import {
  listCertificates,
  createCertificate,
  deleteCertificate,
} from "../src/services/api/certificates";
import {
  changeNotifications,
  listInbox,
} from "../src/services/api/notifications";
import {
  unreadNotification,
  newNotification,
} from "../src/services/notifications/types";
import { subscribeNotifications } from "../src/services/api/notificationStream";
import { invoke } from "../src/services/api/client";
vi.mock("../src/services/api/client", () => ({
  invoke: vi.fn().mockResolvedValue({}),
}));
beforeEach(() => vi.clearAllMocks());
afterEach(() => vi.unstubAllGlobals());
describe("certificate contract bindings", () => {
  it("strips PEM marker lines without re-encoding the body", () =>
    expect(
      pemBody(
        "-----BEGIN CERTIFICATE-----\nQUJD\nREVG\n-----END CERTIFICATE-----",
      ),
    ).toBe("QUJD\nREVG"));
  it("prioritizes the iOS unenrollment warning, then device syncing warning", () => {
    expect(
      certificateConfirmation({
        serialNumber: "1",
        subject: "CN=Profile Service (device)",
        deviceIdentifier: "x",
      }),
    ).toBe("ios");
    expect(
      certificateConfirmation({ serialNumber: "2", deviceIdentifier: "x" }),
    ).toBe("device");
    expect(certificateConfirmation({ serialNumber: "3" })).toBe("generic");
  });
  it("uses page-size offset and canonical one-item upload body", async () => {
    await listCertificates(3, 20, { username: "admin" });
    expect(invoke).toHaveBeenLastCalledWith(
      "/certificate-mgt/v1.0/admin/certificates",
      expect.objectContaining({
        params: { offset: 40, limit: 20, username: "admin" },
      }),
    );
    await createCertificate("serial", "QUJD");
    expect(invoke).toHaveBeenLastCalledWith(
      "/certificate-mgt/v1.0/admin/certificates",
      expect.objectContaining({ data: [{ serial: "serial", pem: "QUJD" }] }),
    );
    expect(vi.mocked(invoke).mock.calls.at(-1)![1]!.validateStatus!(201)).toBe(
      true,
    );
    await deleteCertificate("a/b");
    expect(invoke).toHaveBeenLastCalledWith(
      "/certificate-mgt/v1.0/admin/certificates",
      expect.objectContaining({
        method: "DELETE",
        params: { serialNumber: "a/b" },
      }),
    );
  });
  it("normalizes successful empty data into the specified empty state", async () => {
    vi.mocked(invoke).mockResolvedValueOnce(null);
    expect(await listCertificates(1, 10, {})).toEqual({
      count: 0,
      certificates: [],
    });
    vi.mocked(invoke).mockResolvedValueOnce([]);
    expect(await listCertificates(1, 10, {})).toEqual({
      count: 0,
      certificates: [],
    });
  });
});
describe("inbox payload and read-state semantics", () => {
  it("uses fixed pages of 15 and omits the read filter for All", async () => {
    await listInbox("admin", 2, false);
    expect(invoke).toHaveBeenLastCalledWith(
      "/realtime-notification-mgt/v1.0/notifications/user-notifications",
      expect.objectContaining({
        data: { username: "admin", limit: 15, offset: 15 },
      }),
    );
    await listInbox("admin", 1, true);
    expect(invoke).toHaveBeenLastCalledWith(
      "/realtime-notification-mgt/v1.0/notifications/user-notifications",
      expect.objectContaining({
        data: { username: "admin", limit: 15, offset: 0, isRead: false },
      }),
    );
  });
  it("distinguishes string READ and UNREAD, including the ten-minute marker cutoff", () => {
    const now = Date.now();
    const item = {
      notificationId: 1,
      description: "x",
      actionType: "UNREAD" as const,
      createdTimestamp: new Date(now - 599999).toISOString(),
    };
    expect(unreadNotification(item)).toBe(true);
    expect(unreadNotification({ ...item, actionType: "READ" })).toBe(false);
    expect(newNotification(item, now)).toBe(true);
    expect(
      newNotification(
        { ...item, createdTimestamp: new Date(now - 600000).toISOString() },
        now,
      ),
    ).toBe(false);
  });
  it("sends a boolean isRead, selected-id bodies and truly unfiltered all actions", async () => {
    await changeNotifications("admin", [1, 2], "unread");
    expect(invoke).toHaveBeenLastCalledWith(
      "/realtime-notification-mgt/v1.0/notifications/action",
      expect.objectContaining({
        method: "PUT",
        data: { username: "admin", notificationIds: [1, 2], isRead: false },
      }),
    );
    await changeNotifications("admin", [], "delete");
    expect(invoke).toHaveBeenLastCalledWith(
      "/realtime-notification-mgt/v1.0/notifications/user-notifications/all",
      expect.objectContaining({
        method: "DELETE",
        data: { username: "admin" },
      }),
    );
    await changeNotifications("admin", [3], "archive");
    expect(invoke).toHaveBeenLastCalledWith(
      "/realtime-notification-mgt/v1.0/notifications/archive-selected",
      expect.objectContaining({
        data: { username: "admin", notificationIds: [3] },
      }),
    );
    await changeNotifications("admin", [], "archive");
    expect(invoke).toHaveBeenLastCalledWith(
      "/realtime-notification-mgt/v1.0/notifications/archive-all",
      expect.objectContaining({ data: { username: "admin" } }),
    );
  });
});
describe("native SSE lifecycle", () => {
  it("uses one credentialled EventSource, parses messages, reports malformed data, and closes on cleanup", () => {
    const streams: FakeSource[] = [];
    class FakeSource {
      onmessage: ((event: { data: string }) => void) | null = null;
      onerror: (() => void) | null = null;
      close = vi.fn();
      constructor(
        public url: string,
        public options: unknown,
      ) {
        streams.push(this);
      }
    }
    vi.stubGlobal("EventSource", FakeSource);
    const event = vi.fn(),
      parseError = vi.fn(),
      error = vi.fn();
    const cleanup = subscribeNotifications(event, parseError, error);
    const stream = streams[0];
    expect(stream!.url).toBe("/entgra-ui-request-handler/ConnectSSE");
    expect(stream!.options).toEqual({ withCredentials: true });
    stream!.onmessage!({ data: '{"unreadCount":3}' });
    expect(event).toHaveBeenCalledWith({ unreadCount: 3 });
    stream!.onmessage!({ data: "bad json" });
    expect(parseError).toHaveBeenCalledOnce();
    stream!.onerror!();
    expect(error).toHaveBeenCalledOnce();
    cleanup();
    expect(stream!.close).toHaveBeenCalledOnce();
  });
});
