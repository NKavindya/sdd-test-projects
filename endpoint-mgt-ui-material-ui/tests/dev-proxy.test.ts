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
import { backendProxy, loopbackCookie } from "../scripts/dev-proxy";

test("only handler and API routes proxy; the MUI shell stays on Vite", () => {
  const routes = backendProxy("https://localhost:9443");
  for (const path of [
    "/endpoint-mgt/",
    "/endpoint-mgt/login",
    "/endpoint-mgt/devices",
    "/endpoint-mgt/public/conf/config.json",
    "/@vite/client",
    "/apiculture",
  ])
    assert.ok(
      !Object.keys(routes).some((pattern) => new RegExp(pattern).test(path)),
    );
  for (const path of [
    "/api/device-mgt-config/v1.0/configurations/ui-config",
    "/entgra-ui-request-handler/login",
  ])
    assert.ok(
      Object.keys(routes).some((pattern) => new RegExp(pattern).test(path)),
    );
  for (const proxy of Object.values(routes)) assert.equal(proxy.secure, true);
  assert.throws(() => backendProxy("http://localhost:9443"), /HTTPS/);
});
test("loopback handler cookies are host-only, HttpOnly and SameSite=Lax without changing their path or value", () => {
  assert.equal(
    loopbackCookie(
      "JSESSIONID=example-test-value; Path=/entgra-ui-request-handler; Domain=localhost; Secure; HttpOnly; SameSite=None",
    ),
    "JSESSIONID=example-test-value; Path=/entgra-ui-request-handler; HttpOnly; SameSite=Lax",
  );
  assert.equal(
    loopbackCookie("__Host-session=example; Secure; Path=/; HttpOnly"),
    "__Host-session=example; Secure; Path=/; HttpOnly",
  );
});
