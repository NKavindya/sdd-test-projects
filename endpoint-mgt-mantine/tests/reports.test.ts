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
import { normalizeReportParameters } from "../src/services/reports/format";
import { queryReport } from "../src/services/api/reportData";
import { pollReportFile } from "../src/services/reports/download";
import { invoke, request, ApiError } from "../src/services/api/client";
vi.mock("../src/services/api/client", async (importOriginal) => {
  const original =
    await importOriginal<typeof import("../src/services/api/client")>();
  return { ...original, invoke: vi.fn(), request: vi.fn() };
});
describe("report transport boundaries", () => {
  it("normalizes dates, numbers and empty values while retaining false", () =>
    expect(
      normalizeReportParameters(
        { date: 100, text: "42", empty: "", missing: null, flag: false },
        new Set(["date"]),
      ),
    ).toEqual({ date: 100000, text: 42, flag: false }));
  it("queries the documented data envelope with fixed page size", async () => {
    await queryReport("fleet.rptdesign", { owner: "admin" }, 3);
    expect(invoke).toHaveBeenLastCalledWith(
      "/device-mgt/v1.0/reports/data",
      expect.objectContaining({
        method: "POST",
        params: { limit: 10, offset: 20 },
        data: { designFile: "fleet.rptdesign", parameters: { owner: "admin" } },
      }),
    );
  });
  it("polls only 404 and returns the produced file", async () => {
    vi.mocked(request)
      .mockRejectedValueOnce(new ApiError(404, {}))
      .mockResolvedValueOnce(new Blob(["report"]));
    const value = await pollReportFile(
      "https://birt.example.test/",
      "fleet.pdf",
      new AbortController().signal,
      100,
      1,
    );
    expect(value.size).toBe(6);
    expect(request).toHaveBeenLastCalledWith(
      "https://birt.example.test/report/fleet.pdf",
      expect.objectContaining({ responseType: "blob" }),
      false,
    );
  });
  it("fails immediately on non-404 and timeout", async () => {
    vi.mocked(request).mockRejectedValue(new ApiError(403, {}));
    await expect(
      pollReportFile(
        "https://birt.example.test",
        "fleet.pdf",
        new AbortController().signal,
        0,
        1,
      ),
    ).rejects.toMatchObject({ status: 403 });
    vi.mocked(request).mockRejectedValue(new ApiError(404, {}));
    await expect(
      pollReportFile(
        "https://birt.example.test",
        "fleet.pdf",
        new AbortController().signal,
        0,
        1,
      ),
    ).rejects.toMatchObject({ status: 404 });
  });
});
