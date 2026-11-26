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
import { lazy, Suspense, useEffect } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { useBootstrap } from "./hooks/useBootstrap";
import { SessionContext, type Session } from "./contexts/SessionContext";
import { authorized, tenantDomain } from "./services/utils/authorization";
import { getBranding } from "./services/session";
import { Loading, ConfigurationError } from "./components/feedback";
import Home from "./scenes/Home";
const Dashboard = lazy(() => import("./scenes/Dashboard"));
const Analytics = lazy(() => import("./scenes/Analytics"));
const Reports = lazy(() => import("./scenes/Reports"));
const DynamicReport = lazy(() => import("./scenes/Reports/DynamicReport"));
const Billing = lazy(() => import("./scenes/Billing"));
const Notifications = lazy(() => import("./scenes/Notifications"));
const PlatformConfiguration = lazy(
  () => import("./scenes/PlatformConfiguration"),
);
const GeoFences = lazy(() => import("./scenes/GeoFences"));
const DeviceLocations = lazy(() => import("./scenes/DeviceLocations"));
const Certificates = lazy(() => import("./scenes/Certificates"));
const Groups = lazy(() => import("./scenes/Groups"));
const AddGroup = lazy(() => import("./scenes/AddGroup"));
const SingleGroup = lazy(() => import("./scenes/SingleGroup"));
const Users = lazy(() => import("./scenes/Users"));
const Roles = lazy(() => import("./scenes/Roles"));
const Tags = lazy(() => import("./scenes/Tags"));
const Login = lazy(() => import("./scenes/Login"));
const Policies = lazy(() => import("./scenes/Policies"));
const PolicyWizard = lazy(() => import("./scenes/PolicyWizard"));
const PolicyPriority = lazy(() => import("./scenes/PolicyPriority"));
const PolicyDetail = lazy(() => import("./scenes/PolicyDetail"));
const Enroll = lazy(() => import("./scenes/Enroll"));
const Abm = lazy(() => import("./scenes/Abm"));
const Devices = lazy(() => import("./scenes/Devices"));
const SingleDevice = lazy(() => import("./scenes/SingleDevice"));
const LocationHistory = lazy(() => import("./scenes/LocationHistory"));
const VirusHistory = lazy(() => import("./scenes/VirusHistory"));
export default function App() {
  const { state, setState } = useBootstrap();
  useEffect(() => {
    if (state.config) {
      document.title = state.branding.appTitle ?? state.config.defaultAppTitle;
      const favicon =
        document.querySelector<HTMLLinkElement>("link[rel=icon]") ??
        document.createElement("link");
      favicon.rel = "icon";
      favicon.href =
        (state.branding.faviconImage?.imageLocationType ??
          state.branding.faviconImage?.imageType) === "URL"
          ? state.branding.faviconImage!.imageLocation
          : `/api/device-mgt/v1.0/whitelabel/${encodeURIComponent(tenantDomain(state.username ?? ""))}/favicon`;
      document.head.appendChild(favicon);
    }
  }, [state.branding, state.config, state.username]);
  if (state.status === "loading") return <Loading />;
  if (state.status === "error" || !state.config) return <ConfigurationError />;
  if (state.status === "anonymous")
    return (
      <Suspense fallback={<Loading />}>
        <Login config={state.config} />
      </Suspense>
    );
  const username = state.username!;
  const config = state.config;
  const scopes = state.scopes!;
  const domain = tenantDomain(username);
  const session: Session = {
    config,
    username,
    scopes,
    domain,
    branding: state.branding,
    uiConfig: state.uiConfig,
    features: state.features,
    can: (required) => authorized(scopes, required),
    refreshBranding: async () => {
      const branding = await getBranding();
      setState((previous) => ({ ...previous, branding }));
    },
  };
  const landing =
    config.analyticEnabledDomains.includes(domain) &&
    !scopes.includes("dm:hide:dashboard")
      ? "/dashboard"
      : "/devices";
  return (
    <SessionContext.Provider value={session}>
      <BrowserRouter basename="/endpoint-mgt">
        <Routes>
          <Route element={<Home />}>
            <Route index element={<Navigate to={landing} replace />} />
            <Route path="login" element={<Navigate to="/" replace />} />
            {!scopes.includes("dm:hide:dashboard") && (
              <Route path="dashboard" element={<Dashboard />} />
            )}
            <Route path="analytics/*" element={<Analytics />} />
            <Route path="reports" element={<Reports />} />
            <Route path="reports/:categoryId" element={<Reports />} />
            <Route
              path="reports/dynamic/:reportName"
              element={<DynamicReport />}
            />
            <Route path="billing" element={<Billing />} />
            <Route path="billing/:year" element={<Billing />} />
            <Route path="devices" element={<Devices />} />
            <Route path="users" element={<Users />} />
            <Route path="groups" element={<Groups />} />
            <Route
              path="configurations/certificates"
              element={<Certificates />}
            />
            <Route path="notifications" element={<Notifications />} />
            <Route
              path="configurations/platform-configuration/*"
              element={<PlatformConfiguration />}
            />
            <Route path="geo-fences" element={<GeoFences />} />
            <Route path="device-locations" element={<DeviceLocations />} />
            <Route path="groups/add-group" element={<AddGroup />} />
            <Route path="groups/:groupId" element={<SingleGroup />} />
            <Route path="roles" element={<Roles />} />
            <Route path="tags" element={<Tags />} />
            <Route path="policies" element={<Policies />} />
            <Route path="policy/add" element={<PolicyWizard />} />
            <Route
              path="policy/edit/:policyId"
              element={<PolicyWizard mode="edit" />}
            />
            <Route
              path="policy/duplicate/:policyId"
              element={<PolicyWizard mode="duplicate" />}
            />
            <Route path="policy/view/:policyId" element={<PolicyDetail />} />
            <Route
              path="policy/view/:policyId/:tab"
              element={<PolicyDetail />}
            />
            <Route path="policy/priority" element={<PolicyPriority />} />
            <Route path="devices/enroll" element={<Enroll />} />
            <Route path="devices/dep-devices" element={<Abm />} />
            <Route path="devices/dep-profiles" element={<Abm profiles />} />
            <Route
              path="devices/:deviceType/:deviceIdentifier"
              element={<SingleDevice />}
            />
            <Route
              path="devices/:deviceType/:deviceIdentifier/:tab"
              element={<SingleDevice />}
            />
            <Route
              path="geo/history/:deviceType/:deviceIdentifier"
              element={<LocationHistory />}
            />
            <Route path="geo/history/:groupId" element={<LocationHistory />} />
            <Route
              path="virus/history/:deviceType/:deviceIdentifier"
              element={<VirusHistory />}
            />
            <Route path="*" element={null} />
          </Route>
        </Routes>
      </BrowserRouter>
    </SessionContext.Provider>
  );
}
