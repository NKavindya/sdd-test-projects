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
import { strict as assert } from "node:assert";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import {
  items,
  authorized,
  domainOf,
  paginationTarget,
  safeRedirect,
  defaultStatuses,
} from "../src/services/model";
import { parseEnrollmentFile } from "../src/services/enrollment";
test("session identity uses the final @ separator and super tenant for bare usernames", () => {
  assert.equal(domainOf("PRIMARY/operator@tenant.example"), "tenant.example");
  assert.equal(domainOf("admin"), "carbon.super");
});
test("authorization flat entries AND, nested entries OR, empty requirements authorized", () => {
  assert.equal(authorized(["a"], ["a", "b"]), false);
  assert.equal(authorized(["b"], [["a", "b"]]), true);
  assert.equal(authorized([], []), true);
  assert.equal(authorized([], ["a"]), false);
});
test("login return URLs stay within the console mount", () => {
  for (const input of [
    "https://evil.example",
    "//evil.example",
    "/endpoint-mgt-other",
    "/endpoint-mgt\\evil",
    "/endpoint-mgt/\nredirect",
  ])
    assert.equal(safeRedirect(input), "/endpoint-mgt");
  assert.equal(
    safeRedirect("/endpoint-mgt/devices?type=android"),
    "/endpoint-mgt/devices?type=android",
  );
});
test("all-target requests preserve server expansion, status defaults and include/exclude precedence inputs", () => {
  assert.deepEqual(
    paginationTarget(
      { name: "Fleet", user: "operator", type: "ALL", ownership: "ALL" },
      43,
      "A, B",
      " B ,C",
    ),
    {
      paginationRequest: {
        startIndex: 0,
        rowCount: 43,
        deviceName: "Fleet",
        owner: "operator",
        statusList: defaultStatuses,
      },
      includeIdentifiers: ["A", "B"],
      excludeIdentifiers: ["B", "C"],
    },
  );
  assert.deepEqual(
    paginationTarget({ status: "REMOVED", type: "android" }, 10)
      .paginationRequest,
    {
      startIndex: 0,
      rowCount: 10,
      statusList: ["REMOVED"],
      deviceType: "android",
    },
  );
});
test("enrollment file supports serial-only, user and group mappings", () => {
  assert.deepEqual(parseEnrollmentFile("A,B\noperator:warehouse(C|D),E\n:F"), {
    serialNumbers: ["A", "B", "F"],
    userConfigurations: [
      { username: "operator", serialNumbers: ["C", "D", "E"] },
    ],
    groupConfigurations: [
      { groupName: "warehouse", serialNumbers: ["C", "D"] },
    ],
  });
});

test("wrapped role and username lists retain string entries", () => {
  assert.deepEqual(items({ roles: ["admin", "operator"] }), [
    { name: "admin" },
    { name: "operator" },
  ]);
});

test("all supported locale packs contain the English key set", () => {
  const load = (language: string) =>
    JSON.parse(
      readFileSync(
        new URL(
          "../src/services/internationalization/locales/" + language + ".json",
          import.meta.url,
        ),
        "utf8",
      ),
    ) as Record<string, string>;
  const english = load("en");
  for (const language of ["es", "fr", "ja"]) {
    const translated = load(language);
    assert.deepEqual(
      Object.keys(translated).sort(),
      Object.keys(english).sort(),
    );
    assert.ok(
      Object.values(translated).every(
        (value) => typeof value === "string" && value.length > 0,
      ),
    );
  }
});
