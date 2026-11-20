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
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const target = env.UEM_ORIGIN;
  return {
    base: "/endpoint-mgt/",
    plugins: [
      react(),
      {
        name: "eem-runtime-config",
        configureServer(server) {
          server.middlewares.use((req, _res, next) => {
            if (
              req.url?.split("?")[0] === "/endpoint-mgt/public/conf/config.json"
            )
              req.url = "/endpoint-mgt/conf/config.json";
            next();
          });
        },
        generateBundle() {
          this.emitFile({
            type: "asset",
            fileName: "public/conf/config.json",
            source: JSON.stringify(JSON.parse(requireConfig()), null, 2),
          });
        },
      },
    ],
    server: {
      port: 5173,
      proxy: target
        ? Object.fromEntries(
            ["/entgra-ui-request-handler", "/api"].map((path) => [
              path,
              { target, changeOrigin: true, secure: true },
            ]),
          )
        : undefined,
    },
  };
});
import { readFileSync } from "node:fs";
function requireConfig() {
  return readFileSync(
    new URL("./public/conf/config.json", import.meta.url),
    "utf8",
  );
}
