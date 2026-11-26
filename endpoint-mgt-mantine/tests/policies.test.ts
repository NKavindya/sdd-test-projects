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
  buildProfile,
  mergeSchema,
  normalizeSchema,
  normalizeFeatures,
  tableDefaults,
  editTableCell,
  atPath,
  validateRules,
} from "../src/services/policies/engine";
import {
  widgetType,
  type PolicySchema,
  type PolicyItem,
} from "../src/services/policies/types";
import {
  changedPriorities,
  listPolicies,
  policyAction,
  applyPolicyChanges,
} from "../src/services/api/policies";
import { invokeWidget } from "../src/services/policies/runtimeTransport";
import { invoke } from "../src/services/api/client";
vi.mock("../src/services/api/client", () => ({
  invoke: vi.fn().mockResolvedValue({}),
}));
const schema = (items: PolicyItem[]): PolicySchema => ({
  policies: [
    {
      name: "Test",
      key: "test",
      isActivePolicy: true,
      features: [{ featureCode: "TEST", content: { items } }],
    },
  ],
});
describe("policy schema engine", () => {
  it("validates blur rules and types editable table cells", () => {
    expect(
      validateRules("wrong", {
        rules: [{ logic: "^[0-9]+$", validationMessage: "numbersOnly" }],
      }),
    ).toBe("numbersOnly");
    expect(
      validateRules("12", {
        rules: [{ logic: "^[0-9]+$", validationMessage: "numbersOnly" }],
      }),
    ).toBeUndefined();
    const result = buildProfile(
      schema([
        {
          key: "typedTable",
          table: {
            columns: [
              { key: "count", input: { type: "int" } },
              { key: "enabled", checkbox: {} },
            ],
          },
          value: [{ count: "12", enabled: "false" }],
        },
      ]),
      "android",
    );
    expect(result.features[0].content).toEqual({
      typedTable: [{ count: 12, enabled: false }],
    });
  });

  it("respects first discriminator and resolves filtered autofill paths", () => {
    expect(widgetType({ key: "a", input: {}, checkbox: {}, text: {} })).toBe(
      "input",
    );
    expect(
      atPath(
        {
          entries: [
            { id: "first", value: "a" },
            { id: "last", value: "b" },
          ],
        },
        "entries?id=last",
      ),
    ).toEqual({ id: "last", value: "b" });
    expect(atPath({}, "__proto__/x")).toBeUndefined();
  });
  it("ANDs conditions, accepts array matches and omits hidden values", () => {
    const s = schema([
      { key: "mode", checkbox: {}, value: true },
      { key: "list", value: ["a", "b"], select: { mode: "multiple" } },
      {
        key: "shown",
        input: {},
        value: "yes",
        conditions: [
          { key: "mode", values: ["true"] },
          { key: "list", values: ["b"] },
        ],
      },
      {
        key: "hidden",
        input: {},
        value: "secret",
        isRequired: true,
        conditions: [{ key: "mode", values: ["false"] }],
      },
      { key: "static", text: {}, value: "heading" },
    ]);
    const result = buildProfile(s, "android");
    expect(result.errors).toEqual({});
    expect(result.features[0].content).toEqual({
      mode: true,
      list: ["a", "b"],
      shown: "yes",
    });
  });
  it("builds nested int, checkbox, null and empty input-list payloads", () => {
    const s = schema([
      { key: "number", input: { type: "int" }, value: "42" },
      { key: "enabled", checkbox: {}, value: "false" },
      { key: "none", input: {}, value: "NONE", nullableValue: "NONE" },
      { key: "strings", inputList: {}, value: "" },
    ]);
    s.policies[0].features[0].content.subContents = [
      { key: "nested", items: [{ key: "name", input: {}, value: "value" }] },
    ];
    expect(buildProfile(s, "ios").features[0]).toMatchObject({
      deviceType: "ios",
      content: {
        number: 42,
        enabled: false,
        none: null,
        strings: [],
        nested: { name: "value" },
      },
    });
  });
  it("restores stored nested data and APP-RESTRICTION special mappings", () => {
    const s = schema([
      { key: "suspendedApps", table: {}, value: [] },
      { key: "forceAppUninstallOfCategory", table: {}, value: [] },
      { key: "forceAppUninstall", select: {}, value: "" },
    ]);
    s.policies[0].features[0].featureCode = "APP-RESTRICTION";
    s.policies[0].features[0].content.subContents = [
      { key: "nested", items: [{ key: "value", input: {}, value: "" }] },
    ];
    const stored = {
      featureCode: "APP-RESTRICTION",
      deviceType: "android",
      content: JSON.stringify({
        suspendedApps: ["pkg"],
        forceAppUninstallOfCategory: ["Games"],
        forceAppUninstall: true,
        nested: { value: "saved" },
      }),
      correctiveActions: [{ actionType: "POLICY", policyId: 2 }],
    };
    const merged = mergeSchema(s, [stored], true);
    expect(merged.policies[0].isActivePolicy).toBe(true);
    expect(merged.policies[0].features[0].content.items?.[0].value).toEqual([
      { packageName: "pkg" },
    ]);
    const feature = normalizeFeatures(
      buildProfile(merged, "android").features,
    )[0];
    expect(feature.content).toMatchObject({
      suspendedApps: ["pkg"],
      forceAppUninstallOfCategory: ["Games"],
      forceAppUninstall: true,
      nested: { value: "saved" },
    });
    expect(feature.correctiveActions).toEqual(stored.correctiveActions);
    expect(s.policies[0].features[0].content.items?.[0].value).toEqual([]);
  });
  it("blocks required fields, empty/invalid rows and duplicate FRP identities", () => {
    const s = schema([
      { key: "required", input: {}, isRequired: true, value: "" },
      {
        key: "requiredTable",
        table: { columns: [{ key: "value", input: {}, isRequired: true }] },
        isNoneEmptyTable: true,
        value: [{ value: "" }],
      },
      {
        key: "restricted-applications",
        table: {},
        value: [{ appName: "name", packageName: "" }],
      },
      {
        key: "enterpriseFactoryResetProtectionEmailInfo",
        table: {},
        value: [
          { email: "same", accountId: "1" },
          { email: "same", accountId: "2" },
        ],
      },
    ]);
    const errors = buildProfile(s, "android").errors;
    expect(errors["TEST/required"]).toBe("fieldRequired");
    expect(errors["TEST/requiredTable"]).toBe("allRequiredFields");
    expect(errors["TEST/restricted-applications/0"]).toBe("packageRequired");
    expect(errors["TEST/enterpriseFactoryResetProtectionEmailInfo"]).toBe(
      "duplicateEmail",
    );
  });
  it("uses usage defaults and replaces restricted application rows", () => {
    const item: PolicyItem = {
      key: "appsNetworkUsageData",
      table: {
        columns: [
          { key: "allowedDataType", value: "MB" },
          { key: "periodTimeType", value: "DAY" },
          { key: "networkType", value: "WIFI" },
        ],
      },
    };
    expect(tableDefaults(item)).toEqual({
      allowedDataType: "MB",
      periodTimeType: "DAY",
      networkType: "WIFI",
    });
    expect(editTableCell(item, {}, { key: "amount" }, 5)).toEqual({
      amount: 5,
      allowedDataType: "MB",
      periodTimeType: "DAY",
      networkType: "WIFI",
    });
    expect(
      editTableCell(
        { key: "restricted-applications" },
        { old: "discard" },
        { key: "app" },
        { packageName: "new" },
      ),
    ).toEqual({ packageName: "new" });
  });
  it("merges ADMX LIST values and validates enabled required TEXT fields", () => {
    const s: PolicySchema = {
      policies: [],
      admxPolicies: [
        {
          policyArea: "ADMX_TEST",
          policies: [
            {
              name: "P",
              elements: [
                { id: "list", name: "List", type: "LIST" },
                { id: "text", name: "Text", type: "TEXT", required: true },
              ],
            },
          ],
        },
      ],
    };
    const merged = mergeSchema(s, [
      {
        featureCode: "ADMX_TEST",
        deviceType: "windows",
        content: [
          {
            name: "P",
            status: "ENABLED",
            data: { list: { values: "one;two" }, text: { value: "" } },
          },
        ],
      },
    ]);
    expect(merged.admxPolicies?.[0].policies[0].elements?.[0].value).toEqual([
      "one",
      "two",
    ]);
    expect(buildProfile(merged, "windows").errors["ADMX_TEST/P/text"]).toBe(
      "fieldRequired",
    );
    merged.admxPolicies![0].policies[0].elements![1].value = "ready";
    expect(buildProfile(merged, "windows").features[0].content).toEqual([
      {
        name: "P",
        status: "ENABLED",
        data: { list: { values: "one;two" }, text: { value: "ready" } },
      },
    ]);
  });
});
describe("policy contracts", () => {
  it("sends exact list filters, lifecycle ids and observed null apply body", async () => {
    await listPolicies(3, 20, {
      name: "Test",
      type: "GENERAL",
      status: "ACTIVE",
      deviceType: "android",
    });
    expect(invoke).toHaveBeenLastCalledWith("/device-mgt/v1.0/policies/list", {
      params: {
        offset: 40,
        limit: 20,
        name: "Test",
        type: "GENERAL",
        status: "ACTIVE",
        deviceType: "android",
      },
      signal: undefined,
    });
    await policyAction("activate", [1, 2]);
    expect(invoke).toHaveBeenLastCalledWith(
      "/device-mgt/v1.0/policies/activate-policy",
      { method: "POST", data: [1, 2] },
    );
    await applyPolicyChanges();
    expect(invoke).toHaveBeenLastCalledWith(
      "/device-mgt/v1.0/policies/apply-changes",
      { method: "PUT", data: null },
    );
  });
  it("sends only changed positions and includes missing stored priority", () => {
    const saved = [
      { id: 1, priority: 1 },
      { id: 2, priority: 2 },
      { id: 3, priority: 3 },
    ] as Parameters<typeof changedPriorities>[0];
    expect(changedPriorities(saved, saved)).toEqual([]);
    expect(changedPriorities([saved[1], saved[0], saved[2]], saved)).toEqual([
      { id: 2, priority: 1 },
      { id: 1, priority: 2 },
    ]);
    expect(
      changedPriorities(
        [{ id: 1 }] as typeof saved,
        [{ id: 1 }] as typeof saved,
      ),
    ).toEqual([{ id: 1, priority: 1 }]);
  });
  it("allows contracted schema sources and rejects unmarked paths and absolute URLs", async () => {
    await expect(invokeWidget("https://example.test/steal")).rejects.toThrow(
      "unmappedWidgetEndpoint",
    );
    await expect(
      invokeWidget("/device-mgt/android/v1.0/unmarked"),
    ).rejects.toThrow("unmappedWidgetEndpoint");
    await expect(
      invokeWidget("/device-mgt/v1.0/configuration", { method: "POST" }),
    ).rejects.toThrow("unmappedWidgetEndpoint");
    await invokeWidget("/application-mgt-store/v1.0/applications/apps", {
      method: "POST",
      data: { offset: 0, limit: 10 },
    });
    expect(invoke).toHaveBeenLastCalledWith(
      "/application-mgt-store/v1.0/applications/apps",
      { method: "POST", data: { offset: 0, limit: 10 } },
    );
  });
});

it("normalizes incomplete runtime policy schemas recursively before merging", () => {
  const schema = {
    policies: [
      {
        key: "a",
        name: "A",
        features: [
          {
            featureCode: "X",
            content: {
              items: null,
              subContents: [{ key: "nested", items: {} }],
            },
          },
        ],
      },
      { key: "b", name: "B", features: null },
    ],
    admxPolicies: {},
  } as unknown as PolicySchema;
  const normalized = normalizeSchema(schema);
  expect(normalized.policies[0].features[0].content).toEqual({
    items: [],
    subContents: [{ key: "nested", items: [], subContents: [] }],
  });
  expect(
    mergeSchema(schema).policies.every(
      (panel) => panel.isActivePolicy === false,
    ),
  ).toBe(true);
  expect(normalized.policies[1].features).toEqual([]);
  expect(normalizeSchema({} as PolicySchema).policies).toEqual([]);
});
