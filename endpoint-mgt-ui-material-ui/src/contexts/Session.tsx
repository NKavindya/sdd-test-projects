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
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { createApi, ApiError, type Api } from "../services/api";
import { loadConfig, type Config } from "../services/config";
import {
  authorized,
  domainOf,
  record,
  safeRedirect,
  text,
  type RecordData,
  type Requirement,
} from "../services/model";
import { Alert, Box, CircularProgress, Typography } from "@mui/material";
import { useTranslation } from "react-i18next";
interface Session {
  config: Config;
  api: Api;
  username: string;
  domain: string;
  scopes: string[];
  ui: RecordData;
  can: (...required: Requirement[]) => boolean;
  hidden: (scope: string) => boolean;
  login: (username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}
// Local HTTP development uses its own handler-backed form session. Production
// continues to honor the tenant's SSO configuration without this override.
const localFormLogin =
  import.meta.env.DEV && import.meta.env.VITE_DEV_FORM_LOGIN !== "false";
const Context = createContext<Session | null>(null);
export const useSession = () => {
  const value = useContext(Context);
  if (!value) throw new Error("Session provider");
  return value;
};
export function SessionProvider({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const [state, setState] = useState<{
    config: Config;
    api: Api;
    username: string;
    scopes: string[];
    ui: RecordData;
  } | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    let redirecting = false;
    let bootstrapped = false;
    let unauthorized = false;
    let config: Config;
    let ui: RecordData = {};
    const expired = () => {
      if (!active || redirecting) return;
      redirecting = true;
      if (
        location.pathname === "/endpoint-mgt/login" &&
        (localFormLogin || ui.isSsoEnable !== true)
      )
        return;
      setState(null);
      const redirect = safeRedirect(location.pathname + location.search);
      if (!localFormLogin && ui.isSsoEnable === true)
        location.assign(config.serverConfig.ssoLoginUri);
      else if (location.pathname !== "/endpoint-mgt/login")
        location.assign(
          "/endpoint-mgt/login?redirect=" + encodeURIComponent(redirect),
        );
    };
    void (async () => {
      try {
        config = await loadConfig();
        const api = createApi(config, () => {
          unauthorized = true;
          if (bootstrapped) expired();
        });
        let username = "";
        let scopes: string[] = [];
        try {
          username = await api.handler<string>(
            "POST",
            config.serverConfig.userUri,
          );
          if (typeof username !== "string") throw new Error("identity");
          const response = await api.handler(
            "GET",
            config.serverConfig.scopeUri,
          );
          scopes = text(record(response).userScopes)
            .split(/\s+/)
            .filter(Boolean);
        } catch (error) {
          username = "";
          scopes = [];
          if (!(error instanceof ApiError && error.status === 401)) {
            setFailed(true);
            return;
          }
        }
        ui = record(
          await api.direct("GET", config.serverConfig.appUiConfigUri),
        );
        if (!active) return;
        bootstrapped = true;
        if (unauthorized) {
          username = "";
          scopes = [];
        }
        if (!username && location.pathname !== "/endpoint-mgt/login") {
          expired();
          return;
        }
        if (!username && !localFormLogin && ui.isSsoEnable === true) {
          expired();
          return;
        }
        setState({ config, api, username, scopes, ui });
      } catch {
        if (active) setFailed(true);
      }
    })();
    return () => {
      active = false;
    };
  }, []);
  const value = useMemo<Session | null>(
    () =>
      state
        ? {
            ...state,
            domain: domainOf(state.username),
            can: (...required) => authorized(state.scopes, required),
            hidden: (scope) => state.scopes.includes(scope),
            login: async (username, password) => {
              await state.api.handler(
                "POST",
                state.config.serverConfig.loginUri,
                new URLSearchParams({ username, password }),
                {
                  headers: {
                    "Content-Type": "application/x-www-form-urlencoded",
                  },
                },
              );
              location.assign(
                safeRedirect(
                  new URLSearchParams(location.search).get("redirect"),
                ),
              );
            },
            logout: async () => {
              await state.api.handler(
                "POST",
                state.config.serverConfig.logoutUri,
              );
              setState(null);
              if (!localFormLogin && state.ui.isSsoEnable === true)
                await state.api.handler(
                  "POST",
                  state.config.serverConfig.ssoLogoutUri,
                );
              location.assign("/endpoint-mgt/login");
            },
          }
        : null,
    [state],
  );
  if (failed)
    return (
      <Box sx={{ m: 8, textAlign: "center" }}>
        <Alert severity="error">
          {t("Error occurred while loading the configuration")}
        </Alert>
        <Typography>{t("Please refresh your browser window")}</Typography>
      </Box>
    );
  if (!value)
    return (
      <Box sx={{ display: "grid", placeItems: "center", height: "100vh" }}>
        <CircularProgress aria-label={t("Loading...")} />
      </Box>
    );
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
