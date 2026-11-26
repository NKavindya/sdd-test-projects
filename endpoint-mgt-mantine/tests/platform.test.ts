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
import { it, expect, vi } from "vitest";
import {
  mergeConfiguration,
  generalValues,
  generalPayload,
} from "../src/services/platform/configuration";
import { savePlatform } from "../src/services/api/platform";
import { invoke } from "../src/services/api/client";
vi.mock("../src/services/api/client", () => ({
  invoke: vi.fn().mockResolvedValue({}),
}));
it("hydrates general frequency in seconds and saves milliseconds", () => {
  expect(
    generalValues([
      { name: "notifierFrequency", value: 120000 },
      { name: "isEventPublishingEnabled", value: "true" },
    ]),
  ).toEqual({ notifierFrequency: "120", isEventPublishingEnabled: "true" });
  expect(generalValues([])).toEqual({
    notifierFrequency: "",
    isEventPublishingEnabled: "false",
  });
  expect(
    generalPayload({
      notifierFrequency: "90",
      isEventPublishingEnabled: "false",
    }),
  ).toEqual({ notifierFrequency: 90000, isEventPublishingEnabled: "false" });
});
it("merges without losing siblings, keeps false/string zero and removes numeric zero", () => {
  const original = [
    { name: "sibling", value: { nested: 1 } },
    { name: "removed", value: 42 },
  ];
  const merged = mergeConfiguration(original, {
    removed: 0,
    flag: false,
    text: "0",
    empty: "",
    new: 3,
  });
  expect(merged).toEqual([
    { name: "sibling", value: { nested: 1 } },
    { name: "flag", value: false },
    { name: "text", value: "0" },
    { name: "new", value: 3 },
  ]);
  expect(original).toHaveLength(2);
  expect(mergeConfiguration(merged, { later: true })).toContainEqual({
    name: "new",
    value: 3,
  });
});
it("uses type only in Android/iOS envelopes", async () => {
  const configuration = [{ name: "a", value: false }];
  await savePlatform("windows", configuration);
  expect(invoke).toHaveBeenLastCalledWith(
    "/device-mgt/windows/v1.0/configuration",
    { method: "PUT", data: { configuration } },
  );
  await savePlatform("android", configuration);
  expect(invoke).toHaveBeenLastCalledWith(
    "/device-mgt/android/v1.0/configuration",
    { method: "PUT", data: { type: "android", configuration } },
  );
});

it("writes repeated status query parameters and empty selections without a query", async () => {
  const { setAllowedStatuses, resetStatusFilters } =
    await import("../src/services/api/statusFilters");
  await setAllowedStatuses("android", ["ACTIVE", "INACTIVE"]);
  expect(invoke).toHaveBeenLastCalledWith(
    "/device-mgt/v1.0/device-status-filters/android?deviceStatus=ACTIVE&deviceStatus=INACTIVE",
    { method: "PUT" },
  );
  await setAllowedStatuses("windows", []);
  expect(invoke).toHaveBeenLastCalledWith(
    "/device-mgt/v1.0/device-status-filters/windows",
    { method: "PUT" },
  );
  await resetStatusFilters();
  expect(invoke).toHaveBeenLastCalledWith(
    "/device-mgt/v1.0/device-status-filters/default",
    { method: "PUT" },
  );
});

it("theme payload follows the chosen source and excludes read-only docUrl", async () => {
  const { emptyImage, themePayload, urlError } =
    await import("../src/services/platform/theme");
  const img = {
    ...emptyImage(),
    source: "BASE64" as const,
    url: "https://stale.test/image.png",
    content: "QUJD",
  };
  expect(
    themePayload({
      appTitle: "Console",
      footerText: "<b>Footer</b>",
      favicon: img,
      logo: img,
      logoIcon: img,
    }),
  ).toEqual({
    appTitle: "Console",
    footerText: "<b>Footer</b>",
    favicon: { imageType: "BASE64", image: "QUJD" },
    logo: { imageType: "BASE64", image: "QUJD" },
    logoIcon: { imageType: "BASE64", image: "QUJD" },
  });
  expect(urlError("bad")).toBe("pcImageUrlInvalid");
  expect(urlError("ftp://example.test/file")).toBe("pcImageProtocolInvalid");
  expect(urlError("https://example.test/file")).toBeNull();
});

it("parses enrollment serial, user and group forms and rejects malformed groups", async () => {
  const { parseEnrollment } =
    await import("../src/services/platform/enrollment");
  expect(parseEnrollment("s1,s2").serialNumbers).toEqual(["s1", "s2"]);
  expect(parseEnrollment("alice:HQ(a|b),c\n:d")).toEqual({
    serialNumbers: ["d"],
    userConfigurations: [{ username: "alice", serialNumbers: ["a", "b", "c"] }],
    groupConfigurations: [{ groupName: "HQ", serialNumbers: ["a", "b"] }],
  });
  expect(() => parseEnrollment("alice:HQ(a|)")).toThrow();
  expect(() => parseEnrollment("")).toThrow();
});

it("normalizes task lists and detects duplicates across casing and whitespace", async () => {
  const { parseTasks, duplicateTask, newScriptTask } =
    await import("../src/services/platform/tasks");
  const tasks = parseTasks(
    '{"name":"Reboot","scriptRef":"ref"}{"name":"Other","id":2}',
    "ANDROID",
  );
  expect(tasks[0]).toMatchObject({ id: "ref", deviceType: "android" });
  expect(duplicateTask(tasks, " reboot ")).toBe(true);
  expect(duplicateTask(tasks, "reboot", "ref")).toBe(false);
  expect(newScriptTask("android", "Task", "Description", "42")).toMatchObject({
    id: "42",
    scriptRef: "ANDROID_SCRIPT_TASK_42",
  });
  expect(parseTasks("broken", "android")).toEqual([]);
});
it("writes script before list and removes only list references", async () => {
  const { writeScriptTask, writeTaskList } =
    await import("../src/services/api/scriptTasks");
  vi.mocked(invoke).mockClear();
  const task = {
    id: "42",
    name: "Task",
    description: "Description",
    deviceType: "android",
    scriptRef: "ANDROID_SCRIPT_TASK_42",
  };
  await writeScriptTask("android", [], task, '{"steps":[]}');
  expect(
    vi
      .mocked(invoke)
      .mock.calls.map((c) => (c[1]?.data as { metaKey: string }).metaKey),
  ).toEqual(["ANDROID_SCRIPT_TASK_42", "ANDROID_EXEC_SCRIPT"]);
  await writeTaskList("android", []);
  expect(invoke).toHaveBeenLastCalledWith(
    "/device-mgt/v1.0/metadata/",
    expect.objectContaining({
      method: "PUT",
      data: {
        dataType: "STRING",
        metaKey: "ANDROID_EXEC_SCRIPT",
        metaValue: "[]",
      },
    }),
  );
});

it("discovers FTP JSON values by contents and preserves non-JSON siblings during removal", async () => {
  const { readFtpServers, mergeFtpServers } =
    await import("../src/services/platform/ftp");
  const entries = [
    { name: "custom", value: "plain" },
    { name: "x", value: '{"serverurl":"ftp://old"}' },
  ];
  let failures = 0;
  expect(readFtpServers(entries, () => failures++)).toEqual([
    { serverurl: "ftp://old" },
  ]);
  expect(failures).toBe(1);
  expect(
    mergeFtpServers(
      entries,
      [{ serverurl: "ftp://new" }, { serverurl: "ftp://new" }],
      [{ serverurl: "ftp://old" }],
    ),
  ).toEqual([
    { name: "custom", value: "plain" },
    { name: "0", value: '{"serverurl":"ftp://new"}' },
  ]);
});

it("hydrates nested location publishing and serializes one configuration key", async () => {
  const { locationValues, locationPayload } =
    await import("../src/services/platform/location");
  expect(locationValues([]).isTrackerEnabled).toBe(false);
  const nested = {
    isTrackerEnabled: true,
    isLocationPublishingEnabled: "true",
    traccarServer: "https://tracker.test",
    traccarLocationPublishUri: "https://publish.test",
    traccarUsername: "admin",
    traccarPassword: "placeholder",
  };
  expect(
    locationValues([
      { name: "locationPublishing", value: JSON.stringify(nested) },
    ]),
  ).toEqual(nested);
  expect(locationPayload(nested)).toEqual({
    locationPublishing: JSON.stringify(nested),
  });
});

it("defaults device columns with stable one-based indexes and preserves stored order", async () => {
  const { selectedDeviceInfo, moveDeviceInfo } =
    await import("../src/services/platform/deviceList");
  const catalogue = [
    { definedValue: "name", displayValue: "Name", type: "default" },
    {
      definedValue: "serial",
      displayValue: "Serial",
      type: "deviceDetailsMap",
    },
  ];
  expect(selectedDeviceInfo([], catalogue)).toEqual([
    { ...catalogue[0], index: 1 },
  ]);
  expect(
    selectedDeviceInfo([{ name: "deviceInfoItems", value: "[]" }], catalogue),
  ).toHaveLength(1);
  expect(moveDeviceInfo(catalogue, 1, 0).map((x) => x.definedValue)).toEqual([
    "serial",
    "name",
  ]);
});

it("removes one exact service provider without collateral rows", async () => {
  const { removeServiceProvider } =
    await import("../src/services/api/serviceProviders");
  const rows = [
    { name: "A", description: "shared" },
    { name: "B", description: "shared" },
    { name: "A", description: "other" },
  ];
  expect(removeServiceProvider(rows, rows[0])).toEqual(rows.slice(1));
});

it("CEA flattens nested policy and converts switches in both directions", async () => {
  const { hydrateCea, ceaPayload } =
    await import("../src/services/platform/cea");
  const server = {
    key: "exchange-online",
    name: "Exchange",
    description: "",
    policyEntries: {
      activeSyncServerEntries: [
        {
          code: "gatewayUrl",
          label: "URL",
          input: { name: "gatewayUrl", type: "text" },
        },
      ],
      conditionalAccessPolicyEntries: [
        {
          code: "webOutlookAccessPolicy",
          label: "Web",
          inputSwitch: {
            name: "webOutlookAccessPolicy",
            toggle: {
              toggleOnValue: "BLOCK",
              toggleOffValue: "ALLOW",
              toggleOnLabel: "Block",
              toggleOffLabel: "Allow",
            },
          },
        },
        {
          code: "unsupported",
          label: "Hidden",
          supportability: {
            support: false,
            infoText: "Unavailable",
            defaultValue: "DEFAULT",
          },
        },
      ],
    },
  };
  const values = hydrateCea(server, {
    activeSyncServer: { gatewayUrl: "https://authority.test" },
    accessPolicy: { webOutlookAccessPolicy: "BLOCK" },
  });
  expect(values).toEqual({
    gatewayUrl: "https://authority.test",
    webOutlookAccessPolicy: true,
    unsupported: "DEFAULT",
  });
  expect(ceaPayload(server, values)).toEqual({
    activeSyncServerEntries: {
      gatewayUrl: "https://authority.test",
      key: "exchange-online",
    },
    conditionalAccessPolicyEntries: {
      webOutlookAccessPolicy: "BLOCK",
      unsupported: "DEFAULT",
    },
  });
});

it("notification config create sentinel, task triggers and archive settings follow form semantics", async () => {
  const { notificationDraft, notificationConfigPayload, archiveMax } =
    await import("../src/services/platform/notificationConfiguration");
  const values = {
    ...notificationDraft(),
    deviceType: "ALL",
    code: "TASK",
    name: "Task Notifications",
    users: ["admin"],
    customArchive: false,
    archiveType: "DB",
    archiveValue: 2,
    archiveUnit: "days",
    triggers: ["immediate"],
  };
  const payload = notificationConfigPayload(
    values,
    "task",
    "admin",
    0,
    "2026-01-01T00:00:00Z",
  );
  expect(payload.id).toBe(0);
  expect(payload.notificationSettings).toMatchObject({
    archiveType: "",
    archiveAfter: null,
    notificationTriggerPoints: [],
  });
  expect(archiveMax("weeks")).toBe(4);
  expect(
    notificationDraft({
      ...payload,
      notificationSettings: {
        ...payload.notificationSettings,
        archiveType: "DB",
      },
    }).customArchive,
  ).toBe(true);
});
it("notification config POST wraps a list while PUT stays a single object", async () => {
  const { notificationConfigPayload, notificationDraft } =
    await import("../src/services/platform/notificationConfiguration");
  const { saveNotificationConfiguration } =
    await import("../src/services/api/notificationConfiguration");
  const config = notificationConfigPayload(
    notificationDraft(),
    "operation",
    "admin",
  );
  await saveNotificationConfiguration(config, false);
  expect(invoke).toHaveBeenLastCalledWith(
    expect.any(String),
    expect.objectContaining({
      method: "POST",
      data: { notificationConfigurations: [config] },
    }),
  );
  await saveNotificationConfiguration({ ...config, id: 12 }, true);
  expect(invoke).toHaveBeenLastCalledWith(
    expect.any(String),
    expect.objectContaining({ method: "PUT", data: { ...config, id: 12 } }),
  );
});

it("billing updates shared and tenant keys and waits for both writes", async () => {
  const { saveTenantCost, removeTenantCost } =
    await import("../src/services/api/tenantConfiguration");
  vi.mocked(invoke).mockClear();
  const value = { tenantDomain: "example.test", cost: 0 };
  await saveTenantCost([value], value);
  expect(vi.mocked(invoke).mock.calls.map((c) => c[1]?.data)).toEqual([
    {
      dataType: "STRING",
      metaKey: "PER_DEVICE_COST",
      metaValue: JSON.stringify([value]),
    },
    {
      dataType: "STRING",
      metaKey: "example.test_PER_DEVICE_COST",
      metaValue: 0,
    },
  ]);
  await removeTenantCost([], value);
  expect(invoke).toHaveBeenLastCalledWith(
    "/device-mgt/v1.0/metadata/example.test_PER_DEVICE_COST",
    expect.objectContaining({ method: "DELETE" }),
  );
});

it("dynamic tasks convert milliseconds to minutes and preserve row metadata", async () => {
  const { hydrateDynamicTasks, serializeDynamicTasks, invalidDynamicTask } =
    await import("../src/services/platform/dynamicTasks");
  const row = {
    categoryCode: "C",
    name: "Task",
    enable: true,
    frequency: 120000,
    deviceTypes: ["android"],
    operationCodes: [{ operationCode: "INFO" }],
    configurableDeviceTypes: ["android"],
  };
  const hydrated = hydrateDynamicTasks([row]);
  expect(hydrated[0].frequency).toBe(2);
  expect(serializeDynamicTasks(hydrated)).toEqual({
    categorizedDynamicTasks: [row],
  });
  expect(invalidDynamicTask({ ...row, deviceTypes: [] })).toBe(true);
  expect(invalidDynamicTask({ ...row, frequency: 0 })).toBe(true);
});

it("Android general hydrates notifier milliseconds and saves a string with conditional defaults", async () => {
  const { androidGeneralValues, androidGeneralPayload } =
    await import("../src/services/platform/androidGeneral");
  const values = androidGeneralValues([
    { name: "notifierType", value: "2" },
    { name: "notifierFrequency", value: "120000" },
    { name: "fcmAPIKey", value: "placeholder" },
    { name: "isContinuousLocationEnabled", value: true },
  ]);
  expect(values).toMatchObject({
    notifierType: "2",
    notifierFrequency: "120",
    fcmAPIKey: "placeholder",
    isContinuousLocationEnabled: true,
    locationPublishFrequency: "3",
  });
  expect(androidGeneralPayload(values).notifierFrequency).toBe("120000");
  expect(androidGeneralValues([])).toMatchObject({
    notifierType: "1",
    notifierFrequency: "60",
    isFirewallEnabled: false,
  });
});

it("kiosk fields keep provisioning names flat with all eight defaults", async () => {
  const { androidKioskFields } =
    await import("../src/services/platform/androidKiosk");
  const { hydrateConfigurationFields } =
    await import("../src/services/platform/fields");
  const values = hydrateConfigurationFields([], androidKioskFields);
  expect(Object.keys(values)).toHaveLength(8);
  expect(values["android.app.extra.PROVISIONING_SKIP_ENCRYPTION"]).toBe(
    "false",
  );
  expect(
    values["android.app.extra.PROVISIONING_LEAVE_ALL_SYSTEM_APPS_ENABLED"],
  ).toBe("true");
  expect(values["android.app.extra.defaultOwner"]).toBe("BYOD");
  expect(values["android.app.extra.AuthType"]).toBe(false);
  expect(
    hydrateConfigurationFields(
      [{ name: "android.app.extra.serverIp", value: "server.test" }],
      androidKioskFields,
    )["android.app.extra.serverIp"],
  ).toBe("server.test");
});

it("Android Enterprise parses object/string ESA and includes optional Work signup fields only", async () => {
  const { enterpriseValues, workSignupBody } =
    await import("../src/services/platform/androidEnterprise");
  expect(
    enterpriseValues([
      { name: "esa", value: '{"client_email":"esa@example.test"}' },
      { name: "enterpriseId", value: "e1" },
    ]),
  ).toMatchObject({
    esa: { client_email: "esa@example.test" },
    enterpriseId: "e1",
    accountType: "play",
  });
  expect(enterpriseValues([{ name: "esa", value: "bad" }]).esa).toEqual({});
  expect(
    workSignupBody(
      "https://console.test/callback",
      "work",
      " admin@example.test ",
      [" one.test ", "two.test"],
    ),
  ).toEqual({
    callbackURL: "https://console.test/callback",
    adminEmail: "admin@example.test",
    allowedDomains: "one.test,two.test",
  });
  expect(workSignupBody("url", "play", "admin", ["domain"])).toEqual({
    callbackURL: "url",
  });
});

import {
  zeroTouchHeaders,
  zeroTouchValues,
  zeroTouchCsvError,
  zeroTouchPayload,
} from "../src/services/platform/zeroTouch";
it("normalizes zero touch expiry and validates exact CSV positions", () => {
  expect(
    zeroTouchValues([
      { name: "Android_Zero_Touch_Config_Token_Expiry", value: "185" },
    ]).tokenExpiry,
  ).toBe("3:05");
  expect(zeroTouchCsvError("a,b")).toBe("ztInvalidHeaders");
  expect(
    zeroTouchCsvError(zeroTouchHeaders.replace("modemtype", "wrong")),
  ).toBe("ztInvalidHeaderCount");
  expect(zeroTouchCsvError(zeroTouchHeaders + "\nshort")).toBe(
    "ztInvalidDataCount",
  );
  expect(zeroTouchCsvError(zeroTouchHeaders)).toBeNull();
  expect(
    zeroTouchPayload({ tokenExpiry: "3:05" }, "{}", "esa.json")
      .Android_Zero_Touch_Config_Token_Expiry,
  ).toBe("185");
});

import {
  windowsGeneralPayload,
  windowsGeneralValues,
} from "../src/services/platform/windowsGeneral";
it("saves Windows retries as numbers allowing zero and retaining the shared zero-removal rule", () => {
  expect(windowsGeneralValues([]).numberOfFirstRetries).toBe("");
  const payload = windowsGeneralPayload({
    numberOfFirstRetries: "0",
    intervalForFirstSetOfRetries: "5",
  });
  expect(payload.numberOfFirstRetries).toBe(0);
  expect(payload.intervalForFirstSetOfRetries).toBe(5);
  expect(
    mergeConfiguration([{ name: "numberOfFirstRetries", value: 3 }], {
      numberOfFirstRetries: 0,
    }),
  ).toEqual([]);
});

import {
  geoMailError,
  geoMailPayload,
} from "../src/services/platform/geoAlerts";
it("uses the scene strict geo-mail address grammar and MAIL payload", () => {
  const v = {
    mailReceivers: ["word@domain.com"],
    mailSubject: "Subject",
    mailBody: "Body",
  };
  expect(Object.values(geoMailError(v))).toEqual([null, null, null]);
  expect(
    geoMailError({ ...v, mailReceivers: ["word@sub.domain.com"] })
      .mailReceivers,
  ).toBe("gaInvalidEmail");
  expect(
    geoMailError({ ...v, mailReceivers: ["word@hyphen-domain.com"] })
      .mailReceivers,
  ).toBe("gaInvalidEmail");
  expect(JSON.parse(geoMailPayload("GEO_FENCE_IN", v).GEO_FENCE_IN)).toEqual({
    ...v,
    actionTypes: ["MAIL"],
  });
});

import {
  reportCatalogue,
  upsertReport,
  removeReport,
} from "../src/services/platform/reportCatalogue";
it("injects immutable default category and moves templates without duplication", () => {
  const r = {
    report_name: "report",
    report_url: null,
    report_description: "",
    sourceType: "upload" as const,
  };
  const categories = reportCatalogue([
    { name: "Ops", description: "", icon: null, reports: [r] },
  ]);
  expect(categories[0].name).toBe("Default");
  const moved = upsertReport(categories, "Default", r);
  expect(moved[0].reports).toEqual([r]);
  expect(moved[1].reports).toEqual([]);
  expect(removeReport(moved, "report").flatMap((c) => c.reports)).toEqual([]);
});

import { permittedCatalogue } from "../src/services/platform/reportPermissions";
it("filters per-tenant catalogue without leaking unselected definitions", () => {
  const r = {
    report_name: "allowed",
    report_url: null,
    report_description: "",
    sourceType: "url" as const,
    designFile: "allowed.rptdesign",
    parameters: { keep: true },
    actions: { keep: true },
    privateExtra: "drop",
  };
  expect(
    permittedCatalogue(
      [
        {
          name: "Ops",
          description: "Ops",
          icon: null,
          reports: [r, { ...r, report_name: "other" }],
        },
      ],
      { Ops: ["allowed"] },
    ),
  ).toEqual([
    {
      name: "Ops",
      description: "Ops",
      icon: null,
      reports: [
        {
          report_name: "allowed",
          report_url: null,
          report_description: "",
          sourceType: "url",
          designFile: "allowed.rptdesign",
          parameters: { keep: true },
          actions: { keep: true },
        },
      ],
    },
  ]);
});

it("notification code catalogue accepts only arrays and preserves operationCode", async () => {
  const { notificationCodes } =
    await import("../src/services/api/notificationConfiguration");
  const row = {
    operationCode: "DEVICE_RING",
    name: "Ring",
    description: "Ring device",
    deviceType: "android",
  };
  for (const body of [null, undefined, {}, { data: {} }, "invalid"]) {
    vi.mocked(invoke).mockResolvedValueOnce(body);
    expect(await notificationCodes("operation", { code: "R" })).toEqual([]);
  }
  for (const body of [[row], { data: [row] }]) {
    vi.mocked(invoke).mockResolvedValueOnce(body);
    expect(await notificationCodes("operation", { code: "R" })).toEqual([row]);
  }
});
