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
import { useEffect, useState } from "react";
import { notifications } from "@mantine/notifications";
import i18n from "../services/internationalization";
import { ApiError, configureClient, loadConfig } from "../services/api/client";
import type {
  RuntimeConfig,
  Branding,
  UiConfig,
  Feature,
} from "../services/api/types";
import {
  getUiConfig,
  probe,
  getScopes,
  getBranding,
  getFeatures,
} from "../services/session";

export interface BootstrapState {
  status: "loading" | "error" | "anonymous" | "authenticated";
  config?: RuntimeConfig;
  username?: string;
  scopes?: string[];
  branding: Branding;
  uiConfig: UiConfig;
  features: Record<string, Feature[]>;
}
export function useBootstrap() {
  const [state, setState] = useState<BootstrapState>({
    status: "loading",
    branding: {},
    uiConfig: {},
    features: {},
  });
  useEffect(() => {
    let disposed = false;
    let redirecting = false;
    const notify = (key: string) =>
      notifications.show({
        title: i18n.t("error"),
        message: i18n.t(key),
        color: "red",
        autoClose: false,
      });
    async function start() {
      try {
        ["start", "end", "tenant"].forEach((key) =>
          localStorage.removeItem(key),
        );
        const config = await loadConfig();
        let uiConfig: UiConfig = {};
        const recover = () => {
          if (redirecting || disposed) return;
          redirecting = true;
          setState({
            status: "anonymous",
            config,
            branding: {},
            uiConfig,
            features: {},
          });
          if (!uiConfig.isSsoEnable && location.pathname.endsWith("/login"))
            return;
          const redirect = encodeURIComponent(location.href);
          location.replace(
            uiConfig.isSsoEnable
              ? `${config.serverConfig.ssoLoginUri}?redirect=${redirect}`
              : `/endpoint-mgt/login?redirect=${redirect}`,
          );
        };
        configureClient(config, recover);
        const uiPromise = getUiConfig(config)
          .then((result) => {
            uiConfig = result;
            return true;
          })
          .catch((error) => {
            if (error instanceof ApiError && error.status === 401) return true;
            notify("uiConfigError");
            return false;
          });
        let username: string;
        try {
          username = await probe(config);
        } catch (error) {
          if (!(error instanceof ApiError) || error.status !== 401) throw error;
          const uiOk = await uiPromise;
          if (error instanceof ApiError && error.status === 401 && uiOk) {
            if (disposed) return;
            if (uiConfig.isSsoEnable || !location.pathname.endsWith("/login")) {
              recover();
              return;
            }
            setState({
              status: "anonymous",
              config,
              branding: {},
              uiConfig,
              features: {},
            });
            return;
          }
          throw error;
        }
        let scopes: string[];
        try {
          scopes = await getScopes(config);
        } catch {
          notify("scopesError");
          await uiPromise;
          recover();
          return;
        }
        await uiPromise;
        if (disposed) return;
        setState({
          status: "authenticated",
          config,
          username,
          scopes,
          branding: {},
          uiConfig,
          features: {},
        });
        if (location.pathname.endsWith("/login")) {
          location.replace("/endpoint-mgt/");
          return;
        }
        getBranding()
          .then((branding) => {
            if (!disposed) setState((previous) => ({ ...previous, branding }));
          })
          .catch(() => {
            /* Whitelabel failure intentionally keeps defaults. */
          });
        if (scopes.includes("dm:device-type:features:view"))
          for (const type of config.deviceTypes) {
            getFeatures(type)
              .then((features) => {
                if (!disposed)
                  setState((previous) => ({
                    ...previous,
                    features: {
                      ...previous.features,
                      [type.toLowerCase()]: features,
                    },
                  }));
              })
              .catch(() => notify("operationsError"));
          }
      } catch {
        if (!disposed)
          setState((previous) => ({ ...previous, status: "error" }));
      }
    }
    void start();
    return () => {
      disposed = true;
    };
  }, []);
  return { state, setState };
}
