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
  Component,
  type ReactNode,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ActionIcon,
  Alert,
  Button,
  FocusTrap,
  Grid,
  Group,
  Loader,
  Paper,
  Stack,
  Tabs,
  Text,
  Title,
  Tooltip,
} from "@mantine/core";
import { IconArrowsMaximize, IconArrowsMinimize } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { useSession } from "../../../../contexts/SessionContext";
import { getPolicySchema } from "../../../../services/api/policies";
import {
  buildProfile,
  mergeSchema,
  hasContentErrors,
} from "../../../../services/policies/engine";
import type {
  PolicySchema,
  ProfileFeature,
} from "../../../../services/policies/types";
import { useAsyncResource } from "../../../../hooks/useAsyncResource";
import PolicyPanel from "./PolicyPanel";
import WindowsPolicySearch from "./WindowsPolicySearch";
import Admx from "./Admx";
import DocumentationLink from "../../../../components/docs/DocumentationLink";
import "./styles.css";
const emptyFeatures: ProfileFeature[] = [];
function ConfigureProfileContent({
  deviceType,
  stored = emptyFeatures,
  schema,
  onSchema,
  viewOnly = false,
  back,
  continueToNext,
}: {
  deviceType: string;
  stored?: ProfileFeature[];
  schema?: PolicySchema;
  onSchema?: (schema: PolicySchema) => void;
  viewOnly?: boolean;
  back?: () => void;
  continueToNext?: (features: ProfileFeature[]) => void;
}) {
  const { t } = useTranslation();
  const { can } = useSession();
  const allowed = can([
    deviceType === "android"
      ? "and:conf:view"
      : deviceType === "ios"
        ? "ios:conf:view"
        : "win:conf:view",
  ]);
  const [local, setLocal] = useState<PolicySchema>();
  const [full, setFull] = useState(false);
  const [attempted, setAttempted] = useState(false);
  const [tab, setTab] = useState("general");
  const [panelKey, setPanelKey] = useState<string | null>(null);
  const resource = useAsyncResource(
    useCallback(
      (signal: AbortSignal) =>
        allowed && !schema
          ? getPolicySchema(deviceType, undefined, signal)
          : Promise.resolve(null),
      [allowed, schema, deviceType],
    ),
  );
  useEffect(() => {
    if (resource.value && !schema)
      setLocal(mergeSchema(resource.value, stored, viewOnly));
  }, [resource.value, schema, stored, viewOnly]);
  const current = schema ?? local;
  const latest = useRef(current);
  useLayoutEffect(() => {
    latest.current = current;
  }, [current]);
  const change = useCallback(
    (value: PolicySchema | ((previous: PolicySchema) => PolicySchema)) => {
      const previous = latest.current;
      if (!previous) return;
      const next = typeof value === "function" ? value(previous) : value;
      latest.current = next;
      setLocal(next);
      onSchema?.(next);
    },
    [onSchema],
  );
  useEffect(() => {
    if (!full) return;
    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape") setFull(false);
    };
    window.addEventListener("keydown", close);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", close);
    };
  }, [full]);
  const validation = useMemo(
    () =>
      current
        ? buildProfile(current, deviceType)
        : { features: [], errors: {} },
    [current, deviceType],
  );
  const panels = useMemo(
    () =>
      [...(current?.policies ?? [])].sort((a, b) =>
        t(a.name).localeCompare(t(b.name)),
      ),
    [current?.policies, t],
  );
  const selected = panels.find((panel) => panel.key === panelKey) ?? panels[0];
  const liveError = panels.some(
    (panel) =>
      panel.isActivePolicy &&
      panel.features.some((feature) => hasContentErrors(feature.content)),
  );
  const body = !allowed ? (
    <Alert color="yellow">{t("policyConfigurationsPermission")}</Alert>
  ) : resource.loading && !current ? (
    <Loader />
  ) : resource.error ? (
    <Alert color="red">{t("policySchemaLoadError")}</Alert>
  ) : !current ? (
    <Alert>{t("noData")}</Alert>
  ) : (
    <Stack className="profile-sections">
      {deviceType === "windows" && (
        <Alert color="blue">
          {t("label_windowsPolicyDescription_part1")}
          <DocumentationLink path="policies/#windows-policies">
            {t("label_windowsPolicyDocumentation")}
          </DocumentationLink>
          {t("label_windowsPolicyDescription_part2")}
          <DocumentationLink path="policies/#group-policies-admx">
            {t("label_admxPolicyDocumentation")}
          </DocumentationLink>
        </Alert>
      )}
      {deviceType === "windows" && !viewOnly && (
        <WindowsPolicySearch
          initial={current.keywordSelections}
          update={change}
          selectPanel={setPanelKey}
        />
      )}
      <Tabs
        className="profile-kinds"
        value={tab}
        onChange={(value) => setTab(value ?? "general")}
      >
        <Tabs.List>
          <Tabs.Tab value="general">{t("generalPolicies")}</Tabs.Tab>
          {deviceType === "windows" && (
            <Tabs.Tab value="admx">{t("groupPolicies")} (ADMX)</Tabs.Tab>
          )}
        </Tabs.List>
        <Tabs.Panel className="profile-kind-panel" value={tab} pt="md">
          {tab === "admx" ? (
            <Admx
              namespaces={current.admxPolicies ?? []}
              disabled={viewOnly}
              errors={attempted ? validation.errors : {}}
              update={(admxPolicies) =>
                change((previous) => ({ ...previous, admxPolicies }))
              }
            />
          ) : (
            <Tabs
              className="profile-tabs"
              orientation="vertical"
              value={selected?.key ?? null}
              onChange={setPanelKey}
              styles={{
                root: { display: "block" },
                list: { border: 0 },
                tabLabel: { whiteSpace: "normal", overflowWrap: "anywhere" },
              }}
            >
              <Grid
                gap="xl"
                className="profile-grid"
                styles={{ inner: { height: full ? "100%" : undefined } }}
              >
                <Grid.Col
                  span={{ base: 12, md: 3 }}
                  className="profile-nav-column"
                >
                  <div
                    className="profile-navigation"
                    aria-label={t("generalPolicies")}
                  >
                    <Tabs.List>
                      {panels.map((panel) => (
                        <Tabs.Tab
                          key={panel.key}
                          value={panel.key}
                          style={{
                            whiteSpace: "normal",
                            textAlign: "left",
                            overflowWrap: "anywhere",
                            flexShrink: 0,
                            height: "auto",
                          }}
                        >
                          {t(panel.name)}
                          {panel.isActivePolicy ? " •" : ""}
                        </Tabs.Tab>
                      ))}
                    </Tabs.List>
                  </div>
                </Grid.Col>
                <Grid.Col
                  span={{ base: 12, md: 9 }}
                  className="profile-content-column"
                >
                  <div className="profile-content">
                    {selected ? (
                      <Tabs.Panel value={selected.key}>
                        <PolicyPanel
                          panel={selected}
                          deviceType={deviceType}
                          disabled={viewOnly}
                          errors={attempted ? validation.errors : {}}
                          update={(updater) =>
                            change((previous) => ({
                              ...previous,
                              policies: previous.policies.map((panel) =>
                                panel.key === selected.key
                                  ? updater(panel)
                                  : panel,
                              ),
                            }))
                          }
                        />
                      </Tabs.Panel>
                    ) : (
                      <Text c="dimmed">{t("noData")}</Text>
                    )}
                  </div>
                </Grid.Col>
              </Grid>
            </Tabs>
          )}
        </Tabs.Panel>
      </Tabs>
      {attempted && Object.keys(validation.errors).length > 0 && (
        <Alert color="red">{t("profileValidationFailed")}</Alert>
      )}
    </Stack>
  );
  return (
    <FocusTrap active={full}>
      <Paper
        className={
          full ? "configure-profile profile-fullscreen" : "configure-profile"
        }
        p="lg"
        style={
          full
            ? { position: "fixed", inset: 0, zIndex: 250, overflow: "hidden" }
            : undefined
        }
        role={full ? "dialog" : undefined}
        aria-label={full ? t("configureProfile") : undefined}
        aria-modal={full || undefined}
      >
        <Stack className="profile-stack">
          <Group justify="space-between">
            <Title order={4}>{t("configureProfile")}</Title>
            <Tooltip label={t(full ? "exitFullScreen" : "policyFullScreen")}>
              <ActionIcon
                aria-label={t(full ? "exitFullScreen" : "policyFullScreen")}
                variant="subtle"
                onClick={() => setFull(!full)}
              >
                {full ? (
                  <IconArrowsMinimize size={18} />
                ) : (
                  <IconArrowsMaximize size={18} />
                )}
              </ActionIcon>
            </Tooltip>
          </Group>
          <div className="profile-body">{body}</div>
          {!viewOnly && (
            <Group justify="end">
              {back && (
                <Button variant="default" onClick={back}>
                  {t("back")}
                </Button>
              )}
              <Button
                disabled={
                  !allowed ||
                  !validation.features.length ||
                  liveError ||
                  (attempted && Object.keys(validation.errors).length > 0)
                }
                onClick={() => {
                  setAttempted(true);
                  const value = latest.current;
                  if (!value) return;
                  const result = buildProfile(value, deviceType);
                  onSchema?.(value);
                  if (
                    !Object.keys(result.errors).length &&
                    result.features.length
                  )
                    continueToNext?.(result.features);
                }}
              >
                {t("continue")}
              </Button>
            </Group>
          )}
        </Stack>
      </Paper>
    </FocusTrap>
  );
}

class ProfileBoundary extends Component<
  { children: ReactNode; fallback: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
export default function ConfigureProfile(
  props: Parameters<typeof ConfigureProfileContent>[0],
) {
  const { t } = useTranslation();
  return (
    <ProfileBoundary
      key={props.deviceType}
      fallback={
        <Stack>
          <Title order={4}>{t("configureProfile")}</Title>
          <Alert color="red" title={t("error")}>
            {t("policySchemaLoadError")}
          </Alert>
          {props.back && (
            <Button variant="default" onClick={props.back}>
              {t("back")}
            </Button>
          )}
        </Stack>
      }
    >
      <ConfigureProfileContent {...props} />
    </ProfileBoundary>
  );
}
