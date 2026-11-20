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
import {
  AppBar,
  Avatar,
  Badge,
  Box,
  Button,
  Collapse,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Drawer,
  FormControl,
  IconButton,
  InputBase,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Select,
  Stack,
  TextField,
  Toolbar,
  Tooltip,
  Typography,
} from "@mui/material";
import {
  Add,
  Apps,
  ArrowBackIosNew,
  ArrowForwardIos,
  Assignment,
  Dashboard,
  Devices,
  ExpandLess,
  ExpandMore,
  Group,
  LocationOn,
  Map,
  Notifications,
  Person,
  Policy,
  Search,
  Settings,
  Shield,
  Store,
  Tag,
  VpnKey,
} from "@mui/icons-material";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useSession } from "../contexts/Session";
import { dm } from "../services/api";
import { record, text } from "../services/model";
import { useNotice } from "../components/Feedback";
import { Tour } from "../components/Tour";
export default function Shell() {
  const session = useSession();
  const { config, username, domain, can, hidden, api } = session;
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const [endpointOpen, setEndpointOpen] = useState(true);
  const [configurationOpen, setConfigurationOpen] = useState(true);
  const [create, setCreate] = useState<HTMLElement | null>(null);
  const [profile, setProfile] = useState<HTMLElement | null>(null);
  const [password, setPassword] = useState(false);
  const [tour, setTour] = useState(false);
  const [unread, setUnread] = useState(0);
  const [notificationPrompt, setNotificationPrompt] = useState(false);
  const [search, setSearch] = useState("");
  const [logoFailed, setLogoFailed] = useState(false);
  const [brand, setBrand] = useState<Record<string, unknown>>({});
  const notice = useNotice();
  useEffect(() => {
    if (can("dm:whitelable:view"))
      void api
        .get(dm + "/whitelabel")
        .then((value) => setBrand(record(value)))
        .catch(() => {});
  }, [api, can]);
  useEffect(() => {
    if (!can("dm:notifications:view")) return;
    const stream = new EventSource("/entgra-ui-request-handler/ConnectSSE", {
      withCredentials: true,
    });
    stream.onmessage = (event) => {
      try {
        const data = record(JSON.parse(event.data));
        if (typeof data.unreadCount === "number") setUnread(data.unreadCount);
        if (typeof data.message === "string") {
          notice(data.message, "info", i18n.t("New Notification"));
          if (
            window.location.pathname === "/endpoint-mgt/notifications" &&
            data.message !== "Connected to notification service."
          )
            setNotificationPrompt(true);
        }
      } catch {
        notice(
          i18n.t("Failed to connect with real-time notification service"),
          "error",
        );
      }
    };
    stream.onerror = () => {
      void api.handler("POST", config.serverConfig.userUri).catch(() => {});
    };
    return () => stream.close();
  }, [api, can, notice, username, config.serverConfig.userUri, i18n]);
  const analytics = config.analyticEnabledDomains.includes(domain);
  const width = collapsed ? 80 : 260;
  const entry = (
    label: string,
    path: string,
    icon: React.ReactNode,
    show = true,
  ) =>
    show ? (
      <ListItemButton
        key={label}
        data-tour={label}
        selected={location.pathname === "/endpoint-mgt" + path}
        onClick={() => navigate(path)}
        sx={{
          pl: collapsed ? 3 : 4,
          py: 1.1,
          "&.Mui-selected": { bgcolor: "#f0f2f5", color: "#111" },
          color: "#c4d7e8",
        }}
      >
        <ListItemIcon sx={{ minWidth: 36, color: "inherit" }}>
          {icon}
        </ListItemIcon>
        {!collapsed && (
          <ListItemText
            primary={t(label)}
            slotProps={{ primary: { sx: { fontSize: 14 } } }}
          />
        )}
      </ListItemButton>
    ) : null;
  const creates = [
    ["Policy", "/policy/add", can("pm:policies:add")],
    ["Group", "/groups/add-group", can("gm:groups:add", "gm:admin:groups:add")],
    ["Role", "/roles?add-new-role=true", can("rm:roles:add")],
    ["User", "/users?add-new-user=true", can("um:users:add")],
    [
      "Certificate",
      "/configurations/certificates?add-new-certificate=true",
      can("cm:cert:add"),
    ],
    [
      "Geo Fence",
      "/geo-fences?add-new-geo-fence=true",
      can("dm:geo:geo-fence:manage"),
    ],
    [
      "ABM Profile",
      "/devices/dep-profiles?add-new-profile=true",
      can("ios:dep:add"),
    ],
    ["Tag", "/tags?add-new-tag=true", can("tm:tags:create")],
  ] as const;
  const destinations = [
    ["All Devices", "/devices", "dm:devices:view"],
    ["Enroll Device", "/devices/enroll", "dm:device:enroll"],
    ["Policies", "/policies", "dm:policies:view"],
    ["Groups", "/groups", "gm:groups:view"],
    ["Users", "/users", "um:users:user-details:view"],
    ["Roles", "/roles", "rm:roles:view"],
    ["Tags", "/tags", "tm:tags:view"],
  ];
  return (
    <Box sx={{ display: "flex", minHeight: "100vh", bgcolor: "#f3f4f6" }}>
      <Drawer
        variant="permanent"
        sx={{
          width,
          flexShrink: 0,
          "& .MuiDrawer-paper": {
            width,
            border: 0,
            color: "white",
            background: "linear-gradient(165deg,#194c72,#245f87)",
          },
        }}
      >
        <Box
          sx={{
            height: 116,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {!logoFailed ? (
            <Box
              component="img"
              src={text(
                brand.logo ?? brand.logoUrl,
                config.serverConfig.invoker.uri +
                  dm +
                  "/whitelabel/" +
                  encodeURIComponent(domain) +
                  (collapsed ? "/icon" : "/logo"),
              )}
              onError={() => setLogoFailed(true)}
              alt={t("Entgra")}
              sx={{ maxWidth: collapsed ? 48 : 210, maxHeight: 70 }}
            />
          ) : (
            <Typography variant="h4" sx={{ fontWeight: 600 }}>
              {collapsed ? "E" : "Entgra"}
            </Typography>
          )}
        </Box>
        <List sx={{ flex: 1 }}>
          <ListItemButton onClick={() => setEndpointOpen(!endpointOpen)}>
            <ListItemIcon sx={{ color: "white", minWidth: 36 }}>
              <Apps />
            </ListItemIcon>
            {!collapsed && (
              <>
                <ListItemText primary={t("Endpoint Mgt")} />
                {endpointOpen ? <ExpandLess /> : <ExpandMore />}
              </>
            )}
          </ListItemButton>
          <Collapse in={endpointOpen}>
            <List disablePadding>
              {entry(
                "Dashboard",
                "/dashboard",
                <Dashboard />,
                analytics && !hidden("dm:hide:dashboard"),
              )}
              {entry(
                "All Devices",
                "/devices",
                <Devices />,
                can("dm:devices:view"),
              )}
              {entry(
                "Enroll Device",
                "/devices/enroll",
                <Add />,
                !hidden("dm:hide:enroll:device"),
              )}
              {entry(
                "ABM Devices",
                "/devices/dep-devices",
                <Devices />,
                !hidden("dm:hide:abm:device"),
              )}
              {entry(
                "ABM Profiles",
                "/devices/dep-profiles",
                <Assignment />,
                !hidden("dm:hide:abm:profile"),
              )}
            </List>
          </Collapse>
          {entry(
            "Policies",
            "/policies",
            <Policy />,
            !hidden("dm:hide:policies"),
          )}
          {entry(
            "Geo Fences",
            "/geo-fences",
            <Map />,
            !hidden("dm:hide:geo:fences"),
          )}
          {entry(
            "Locations",
            "/device-locations",
            <LocationOn />,
            !hidden("dm:hide:device:locations"),
          )}
          {entry(
            "Reports",
            "/reports",
            <Assignment />,
            can("dm:devices:details"),
          )}
          {!hidden("dm:hide:config:configurations") && (
            <>
              <ListItemButton
                data-tour="Configurations"
                onClick={() => setConfigurationOpen(!configurationOpen)}
              >
                <ListItemIcon sx={{ color: "inherit", minWidth: 36 }}>
                  <Settings />
                </ListItemIcon>
                {!collapsed && (
                  <>
                    <ListItemText primary={t("Configurations")} />
                    {configurationOpen ? <ExpandLess /> : <ExpandMore />}
                  </>
                )}
              </ListItemButton>
              <Collapse in={configurationOpen}>
                {entry(
                  "Users",
                  "/users",
                  <Person />,
                  !hidden("dm:hide:config:users"),
                )}
                {entry(
                  "Roles",
                  "/roles",
                  <Shield />,
                  !hidden("dm:hide:config:roles"),
                )}
                {entry("Tags", "/tags", <Tag />, can("tm:tags:view"))}
                {entry(
                  "Groups",
                  "/groups",
                  <Group />,
                  !hidden("dm:hide:config:groups"),
                )}
                {entry(
                  "Certificates",
                  "/configurations/certificates",
                  <VpnKey />,
                  !hidden("dm:hide:config:certificates"),
                )}
                {entry(
                  "Platform",
                  "/configurations/platform-configuration/general-config/general",
                  <Settings />,
                  !hidden("dm:hide:config:platform:config"),
                )}
              </Collapse>
            </>
          )}
          {[
            ["App Store", "app-store", "dm:hide:app:store"],
            ["App Publisher", config.publisherAppName, "dm:hide:app:publisher"],
          ].map(
            ([label, path, scope]) =>
              !hidden(scope) && (
                <ListItemButton
                  key={label}
                  data-tour={label}
                  component="a"
                  href={"/" + path}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <ListItemIcon sx={{ color: "inherit", minWidth: 36 }}>
                    <Store />
                  </ListItemIcon>
                  {!collapsed && <ListItemText primary={t(label)} />}
                </ListItemButton>
              ),
          )}
          {entry(
            "Analytics",
            "/analytics",
            <Dashboard />,
            analytics && !hidden("dm:hide:analytics"),
          )}
        </List>
        <Tooltip title={t(collapsed ? "Expand" : "Collapse")}>
          <IconButton
            sx={{ color: "white", mb: 1 }}
            onClick={() => setCollapsed(!collapsed)}
            aria-label={t(collapsed ? "Expand" : "Collapse")}
          >
            {collapsed ? <ArrowForwardIos /> : <ArrowBackIosNew />}
          </IconButton>
        </Tooltip>
      </Drawer>
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <AppBar
          position="sticky"
          elevation={0}
          sx={{ bgcolor: "#f3f4f6", p: 1.5, color: "#333" }}
        >
          <Toolbar
            sx={{ bgcolor: "white", borderRadius: 2, gap: 2, minHeight: 64 }}
          >
            <Search sx={{ fontSize: "small" }} />
            <FormControl sx={{ maxWidth: 390, flex: 1 }}>
              <InputBase
                placeholder={t("Navigate me to...")}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                slotProps={{ input: { "aria-label": t("Navigate me to...") } }}
              />
              {search && (
                <PaperResults
                  entries={destinations.filter(
                    ([label, , scope]) =>
                      can(scope) &&
                      t(label).toLowerCase().includes(search.toLowerCase()),
                  )}
                  choose={(path) => {
                    navigate(path);
                    setSearch("");
                  }}
                />
              )}
            </FormControl>
            <Box sx={{ flex: 1 }} />
            <Button
              data-tour="Create"
              variant="contained"
              endIcon={<Add />}
              onClick={(e) => setCreate(e.currentTarget)}
            >
              {t("Create")}
            </Button>
            <FormControl size="small" sx={{ minWidth: 130 }}>
              <Select
                value={i18n.language}
                onChange={(e) => {
                  void i18n.changeLanguage(e.target.value);
                  document.documentElement.lang = e.target.value.slice(0, 2);
                }}
                inputProps={{ "aria-label": t("Language") }}
                sx={{ "& fieldset": { border: 0 } }}
              >
                {[
                  ["enUS", "🇺🇸 English"],
                  ["frFR", "🇫🇷 Français"],
                  ["jaJP", "🇯🇵 日本語"],
                  ["esES", "🇪🇸 Español"],
                ].map(([value, label]) => (
                  <MenuItem key={value} value={value}>
                    {label}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            {can("dm:notifications:view") && (
              <IconButton
                aria-label={t("Notifications")}
                onClick={() => navigate("/notifications")}
              >
                <Badge badgeContent={unread} color="error">
                  <Notifications />
                </Badge>
              </IconButton>
            )}
            <IconButton
              data-tour="Profile"
              onClick={(e) => setProfile(e.currentTarget)}
              aria-label={t("Your User Profile")}
            >
              <Avatar sx={{ width: 34, height: 34, bgcolor: "primary.main" }}>
                <Person />
              </Avatar>
            </IconButton>
          </Toolbar>
        </AppBar>
        <Box
          component="main"
          sx={{ p: { xs: 1.5, md: 2.5 }, minHeight: "calc(100vh - 150px)" }}
        >
          <Outlet />
        </Box>
        <Box
          component="footer"
          sx={{ p: 2, textAlign: "center", fontSize: 13 }}
        >
          {text(brand.footerText)
            ? text(brand.footerText).replace(/<[^>]*>/g, "")
            : `Unified Endpoint Manager ${config.serverVersion} | © ${config.currentYear}`}
        </Box>
      </Box>
      <Menu anchorEl={create} open={!!create} onClose={() => setCreate(null)}>
        {creates
          .filter(([, , show]) => show)
          .map(([label, path]) => (
            <MenuItem
              key={label}
              onClick={() => {
                navigate(path);
                setCreate(null);
              }}
            >
              {t(label)}
            </MenuItem>
          ))}
      </Menu>
      <Menu
        anchorEl={profile}
        open={!!profile}
        onClose={() => setProfile(null)}
      >
        <MenuItem disabled>{username}</MenuItem>
        <Divider />
        <MenuItem
          onClick={() => {
            setPassword(true);
            setProfile(null);
          }}
        >
          {t("Change Password")}
        </MenuItem>
        {!config.excludedBillingTenants.includes(domain) && (
          <MenuItem
            onClick={() => {
              navigate("/billing");
              setProfile(null);
            }}
          >
            {t("Usage")}
          </MenuItem>
        )}
        <MenuItem
          onClick={() => {
            setTour(true);
            setProfile(null);
          }}
        >
          {t("Start UI Tour")}
        </MenuItem>
        <MenuItem
          onClick={() => {
            void session.logout().catch(() => notice(t("Error"), "error"));
          }}
        >
          {t("Logout")}
        </MenuItem>
      </Menu>
      {password && <PasswordDialog close={() => setPassword(false)} />}
      <Dialog
        open={notificationPrompt}
        onClose={() => setNotificationPrompt(false)}
      >
        <DialogTitle>{t("New Notification")}</DialogTitle>
        <DialogContent>
          {t(
            "There are new notifications. Please refresh the page to view them.",
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setNotificationPrompt(false)}>
            {t("Dismiss")}
          </Button>
          <Button onClick={() => window.location.reload()}>
            {t("Refresh")}
          </Button>
        </DialogActions>
      </Dialog>
      <Tour requested={tour} close={() => setTour(false)} />
    </Box>
  );
}
function PaperResults({
  entries,
  choose,
}: {
  entries: string[][];
  choose: (path: string) => void;
}) {
  const { t } = useTranslation();
  return (
    <Box
      sx={{
        position: "absolute",
        top: 36,
        bgcolor: "white",
        boxShadow: 3,
        zIndex: 3,
        width: "100%",
      }}
    >
      {entries.map(([label, path]) => (
        <MenuItem key={path} onClick={() => choose(path)}>
          {t(label)}
        </MenuItem>
      ))}
    </Box>
  );
}
function PasswordDialog({ close }: { close: () => void }) {
  const { t } = useTranslation();
  const [values, setValues] = useState(["", "", ""]);
  return (
    <Dialog open onClose={close}>
      <DialogTitle>{t("Change Password")}</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ mt: 1 }}>
          {[
            "Type your current password:",
            "Type a new password:",
            "Confirm your new password:",
          ].map((label, index) => (
            <TextField
              key={label}
              type="password"
              label={t(label)}
              value={values[index]}
              onChange={(e) =>
                setValues(
                  values.map((v, i) => (i === index ? e.target.value : v)),
                )
              }
            />
          ))}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={close}>{t("Cancel")}</Button>
        {/* users-roles.md inventories the endpoint, but does not define its credential-change DTO. */}
        <Button disabled>{t("Change")}</Button>
      </DialogActions>
    </Dialog>
  );
}
