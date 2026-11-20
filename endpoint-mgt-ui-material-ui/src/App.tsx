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
import { Component, lazy, Suspense, useMemo, type ReactNode } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import {
  Box,
  Button,
  CssBaseline,
  ThemeProvider,
  Typography,
  createTheme,
} from "@mui/material";
import { enUS, esES, frFR, jaJP } from "@mui/material/locale";
import { useTranslation } from "react-i18next";
import { SessionProvider, useSession } from "./contexts/Session";
import { FeedbackProvider, Loading } from "./components/Feedback";
const Login = lazy(() => import("./scenes/Login"));
const Shell = lazy(() => import("./scenes/Shell"));
const Devices = lazy(() => import("./scenes/Devices"));
const Directory = lazy(() => import("./scenes/Directory"));
const Groups = lazy(() => import("./scenes/Groups"));
const AddGroup = lazy(() =>
  import("./scenes/Groups").then((module) => ({ default: module.AddGroup })),
);
const Certificates = lazy(() => import("./scenes/Certificates"));
const Notifications = lazy(() => import("./scenes/Notifications"));
const Policies = lazy(() => import("./scenes/Policies"));
const PolicyPriority = lazy(() =>
  import("./scenes/Policies").then((module) => ({
    default: module.PolicyPriority,
  })),
);
const PolicyEditor = lazy(() =>
  import("./scenes/Policies").then((module) => ({
    default: module.PolicyEditor,
  })),
);
const SingleDevice = lazy(() => import("./scenes/SingleDevice"));
const Enroll = lazy(() => import("./scenes/Enroll"));
const Platform = lazy(() => import("./scenes/Platform"));
const Locations = lazy(() => import("./scenes/Locations"));
const GeoFences = lazy(() => import("./scenes/GeoFences"));
const Analytics = lazy(() => import("./scenes/Analytics"));
const Reports = lazy(() => import("./scenes/Reports"));
const DynamicReport = lazy(() =>
  import("./scenes/Reports").then((module) => ({
    default: module.DynamicReport,
  })),
);
const Billing = lazy(() => import("./scenes/Billing"));
const ABM = lazy(() => import("./scenes/ABM"));
const themeOptions = {
  palette: { primary: { main: "#4288BA" }, background: { default: "#f3f4f6" } },
  typography: { fontFamily: "Poppins, sans-serif", fontSize: 14 },
  shape: { borderRadius: 8 },
  components: {
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: { root: { textTransform: "none" } },
    },
    MuiTableCell: { styleOverrides: { root: { borderColor: "#edf0f3" } } },
  },
} as const;
function Landing() {
  const { domain, config, hidden } = useSession();
  return (
    <Navigate
      replace
      to={
        config.analyticEnabledDomains.includes(domain) &&
        !hidden("dm:hide:dashboard")
          ? "/dashboard"
          : "/devices"
      }
    />
  );
}
function Protected() {
  const { username } = useSession();
  return username ? <Shell /> : <Navigate replace to="/login" />;
}
class ErrorBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? <Recovery /> : this.props.children;
  }
}
function Recovery() {
  const { t } = useTranslation();
  return (
    <Box sx={{ p: 5 }}>
      <Typography>{t("Error")}</Typography>
      <Button onClick={() => location.reload()}>
        {t("Please refresh your browser window")}
      </Button>
    </Box>
  );
}
export default function App() {
  const { i18n } = useTranslation();
  const theme = useMemo(
    () =>
      createTheme(
        themeOptions,
        { enUS, esES, frFR, jaJP }[i18n.language as "enUS"] ?? enUS,
      ),
    [i18n.language],
  );
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <ErrorBoundary>
        <FeedbackProvider>
          <SessionProvider>
            <BrowserRouter basename="/endpoint-mgt">
              <Suspense fallback={<Loading />}>
                <Routes>
                  <Route path="login" element={<Login />} />
                  <Route element={<Protected />}>
                    <Route index element={<Landing />} />
                    <Route path="devices" element={<Devices />} />
                    <Route path="devices/enroll" element={<Enroll />} />
                    <Route path="devices/dep-devices" element={<ABM />} />
                    <Route
                      path="devices/dep-profiles"
                      element={<ABM profiles />}
                    />
                    <Route
                      path="devices/:deviceType/:deviceIdentifier"
                      element={<SingleDevice />}
                    />
                    <Route
                      path="devices/:deviceType/:deviceIdentifier/:tab"
                      element={<SingleDevice />}
                    />
                    <Route path="policies" element={<Policies />} />
                    <Route
                      path="policy/priority"
                      element={<PolicyPriority />}
                    />
                    <Route
                      path="policy/add"
                      element={<PolicyEditor mode="add" />}
                    />
                    {(["edit", "duplicate", "view"] as const).map((mode) => (
                      <Route
                        key={mode}
                        path={`policy/${mode}/:policyId`}
                        element={<PolicyEditor mode={mode} />}
                      />
                    ))}
                    <Route
                      path="users"
                      element={<Directory key="users" kind="users" />}
                    />
                    <Route
                      path="roles"
                      element={<Directory key="roles" kind="roles" />}
                    />
                    <Route
                      path="tags"
                      element={<Directory key="tags" kind="tags" />}
                    />
                    <Route path="groups" element={<Groups />} />
                    <Route path="groups/add-group" element={<AddGroup />} />
                    <Route path="groups/:groupId" element={<Groups />} />
                    <Route
                      path="configurations/certificates"
                      element={<Certificates />}
                    />
                    <Route
                      path="configurations/platform-configuration"
                      element={
                        <Navigate
                          to="/configurations/platform-configuration/general-config/general"
                          replace
                        />
                      }
                    />
                    <Route
                      path="configurations/platform-configuration/*"
                      element={<Platform />}
                    />
                    <Route path="notifications" element={<Notifications />} />
                    <Route path="geo-fences" element={<GeoFences />} />
                    <Route path="device-locations" element={<Locations />} />
                    <Route
                      path="geo/history/:deviceType/:deviceIdentifier"
                      element={<Locations history />}
                    />
                    <Route
                      path="geo/history/:groupId"
                      element={<Locations history />}
                    />
                    <Route path="dashboard" element={<Analytics />} />
                    <Route path="analytics/*" element={<Analytics />} />
                    <Route path="reports" element={<Reports />} />
                    <Route
                      path="reports/dynamic/:reportName"
                      element={<DynamicReport />}
                    />
                    <Route path="reports/:categoryId" element={<Reports />} />
                    <Route path="billing" element={<Billing />} />
                    <Route path="billing/:year" element={<Billing />} />
                    <Route path="*" element={null} />
                  </Route>
                </Routes>
              </Suspense>
            </BrowserRouter>
          </SessionProvider>
        </FeedbackProvider>
      </ErrorBoundary>
    </ThemeProvider>
  );
}
