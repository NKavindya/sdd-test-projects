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
import { readFileSync } from "node:fs";
export default defineConfig(({ mode, command }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const target = env.UEM_PROXY_TARGET;
  if (command === "serve" && !target) {
    throw new Error(
      "Set UEM_PROXY_TARGET in .env.local before starting the application.",
    );
  }
  return {
    plugins: [
      react(),
      {
        name: "runtime-config-path",
        configureServer(server) {
          server.middlewares.use((req, res, next) => {
            const path = req.url?.split("?")[0];
            if (
              path !== "/endpoint-mgt/public/conf/config.json" &&
              path !== "/public/conf/config.json"
            )
              return next();
            res.setHeader("Content-Type", "application/json; charset=utf-8");
            res.setHeader("Cache-Control", "no-store");
            res.end(readFileSync("public/conf/config.json", "utf8"));
          });
        },
        generateBundle() {
          this.emitFile({
            type: "asset",
            fileName: "public/conf/config.json",
            source: readFileSync("public/conf/config.json", "utf8"),
          });
        },
      },
    ],
    base: "/endpoint-mgt/",
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes("/internationalization/locales/"))
              return "locale-" + id.split("/").at(-1)?.replace(".json", "");
            if (!id.includes("/node_modules/")) return;
            if (
              id.includes("/react-dom/") ||
              id.includes("/react/") ||
              id.includes("/react-router") ||
              id.includes("/scheduler/")
            )
              return "react";
            if (id.includes("/@mantine/dates/")) return "mantine-dates";
            if (id.includes("/@mantine/")) return "mantine";
            if (id.includes("/i18next/") || id.includes("/react-i18next/"))
              return "i18n";
            if (id.includes("/leaflet/")) return "leaflet";
          },
        },
      },
    },
    server: {
      proxy: target
        ? Object.fromEntries(
            ["/entgra-ui-request-handler", "/api", "/store", "/publisher"].map(
              (path) => [
                path,
                {
                  target,
                  changeOrigin: true,
                  secure: env.UEM_PROXY_INSECURE !== "true",
                  ws: true,
                  cookieDomainRewrite: "",
                },
              ],
            ),
          )
        : undefined,
    },
  };
});
