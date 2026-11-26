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
import { useCallback, useEffect, useState } from "react";
import {
  ActionIcon,
  Badge,
  Button,
  Center,
  Checkbox,
  Group,
  Loader,
  Pagination,
  Paper,
  Select,
  Stack,
  Table,
  Text,
  Tooltip,
} from "@mantine/core";
import {
  IconDevices,
  IconEdit,
  IconLink,
  IconRefresh,
} from "@tabler/icons-react";
import { notifications } from "@mantine/notifications";
import { useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useSession } from "../../contexts/SessionContext";
import { useAsyncResource } from "../../hooks/useAsyncResource";
import {
  getAbmDevices,
  getAbmProfiles,
  syncAbm,
  type AbmDevice,
  type AbmProfile,
  type AbmList,
} from "../../services/api/enrollment";
import { actionFailure } from "../../services/utils/errors";
import PageHeader from "../../components/PageHeader";
import { Permission } from "../../components/feedback";
import ProfileForm from "./components/ProfileForm";
import AssignmentForm from "./components/AssignmentForm";
export default function Abm({ profiles = false }: { profiles?: boolean }) {
  const { t } = useTranslation();
  const { can } = useSession();
  const [query, setQuery] = useSearchParams();
  const [page, setPage] = useState(1);
  const [uiSize, setUiSize] = useState("10");
  const [version, setVersion] = useState(0);
  const [selected, setSelected] = useState<string[]>([]);
  const [syncing, setSyncing] = useState(false);
  const [editProfile, setEditProfile] = useState<AbmProfile>();
  const [assignment, setAssignment] = useState<{
    device?: AbmDevice;
    profileUuid?: string;
    edit?: boolean;
  }>();
  const allowed = can(["ios:dep:view"]);
  const canAdd = can(["ios:dep:add"]);
  const result = useAsyncResource<
    AbmList<AbmDevice | AbmProfile> | (AbmDevice | AbmProfile)[]
  >(
    useCallback(
      (signal: AbortSignal) =>
        !allowed
          ? Promise.resolve({ devices: [], profiles: [], count: 0 })
          : profiles
            ? getAbmProfiles(page, signal)
            : getAbmDevices(page, signal),
      [allowed, profiles, page],
    ),
    version,
  );
  const value = result.value;
  const rows =
    (Array.isArray(value)
      ? value
      : profiles
        ? value?.profiles
        : value?.devices) ?? [];
  const total = Array.isArray(value)
    ? value.length
    : (value?.count ?? rows.length);
  useEffect(() => {
    if (result.error)
      notifications.show({
        title: t("error"),
        ...actionFailure(result.error, t("loadError")),
      });
  }, [result.error, t]);
  const closeProfile = () => {
    setEditProfile(undefined);
    if (query.has("add-dep-profile")) {
      const next = new URLSearchParams(query);
      next.delete("add-dep-profile");
      setQuery(next, { replace: true });
    }
  };
  async function sync() {
    setSyncing(true);
    try {
      await syncAbm();
      setVersion((v) => v + 1);
    } catch (error) {
      notifications.show({
        title: t("error"),
        ...actionFailure(error, t("abmSyncError")),
      });
    } finally {
      setSyncing(false);
    }
  }
  if (!allowed || result.forbidden) return <Permission />;
  const columns = profiles
    ? ["profileName", "uuid", "department", "removable", "mandatory"]
    : [
        "serial",
        "model",
        "username",
        "profile",
        "status",
        "loginRequired",
        "agentRequired",
      ];
  return (
    <>
      <PageHeader
        title={t(profiles ? "abmProfiles" : "abmDevices")}
        description={t(
          profiles ? "abmProfilesDescription" : "abmDevicesDescription",
        )}
        actions={
          !profiles && (
            <Button
              leftSection={<IconRefresh size={16} />}
              loading={syncing}
              onClick={() => void sync()}
            >
              {t(syncing ? "syncing" : "syncDevices")}
            </Button>
          )
        }
      />
      <Paper p="lg">
        <Stack>
          {result.loading ? (
            <Center mih={200}>
              <Loader />
            </Center>
          ) : rows.length ? (
            <Table.ScrollContainer minWidth={900}>
              <Table striped highlightOnHover>
                <Table.Thead>
                  <Table.Tr>
                    {!profiles && (
                      <Table.Th>
                        <Checkbox
                          aria-label={t("selectPage")}
                          checked={
                            rows.length > 0 && selected.length === rows.length
                          }
                          indeterminate={
                            selected.length > 0 && selected.length < rows.length
                          }
                          onChange={(e) =>
                            setSelected(
                              e.currentTarget.checked
                                ? (rows as AbmDevice[]).map(
                                    (r) => r.serial_number,
                                  )
                                : [],
                            )
                          }
                        />
                      </Table.Th>
                    )}
                    {columns.map((key) => (
                      <Table.Th key={key}>{t(key)}</Table.Th>
                    ))}
                    {canAdd && <Table.Th>{t("actions")}</Table.Th>}
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {rows.map((row, index) => {
                    const p = row as AbmProfile;
                    const d = row as AbmDevice;
                    return (
                      <Table.Tr
                        key={profiles ? p.uuid : d.serial_number || index}
                      >
                        {!profiles && (
                          <Table.Td>
                            <Checkbox
                              aria-label={d.serial_number}
                              checked={selected.includes(d.serial_number)}
                              onChange={(e) =>
                                setSelected(
                                  e.currentTarget.checked
                                    ? [...selected, d.serial_number]
                                    : selected.filter(
                                        (s) => s !== d.serial_number,
                                      ),
                                )
                              }
                            />
                          </Table.Td>
                        )}
                        {(profiles
                          ? [
                              p.profile_name,
                              p.uuid,
                              p.department,
                              p.is_mdm_removable ? "✓" : "×",
                              p.is_mandatory ? "✓" : "×",
                            ]
                          : [
                              d.serial_number,
                              d.model,
                              d.username,
                              d.profile_uuid,
                              <Badge
                                key="status"
                                color={
                                  d.profile_status === "pushed"
                                    ? "#6ab04c"
                                    : !d.profile_status
                                      ? "#ff7979"
                                      : "#f9ca24"
                                }
                              >
                                {d.profile_status || "—"}
                              </Badge>,
                              d.requireBasicAuth ? "✓" : "×",
                              d.requireAgentInstall ? "✓" : "×",
                            ]
                        ).map((cell, i) => (
                          <Table.Td key={i}>{cell ?? "—"}</Table.Td>
                        ))}
                        {canAdd && (
                          <Table.Td>
                            <Group gap="xs">
                              <Tooltip label={t("editEnrollment")}>
                                <ActionIcon
                                  variant="subtle"
                                  aria-label={t("editEnrollment")}
                                  onClick={() =>
                                    profiles
                                      ? setEditProfile(p)
                                      : setAssignment({ device: d, edit: true })
                                  }
                                >
                                  <IconEdit size={17} />
                                </ActionIcon>
                              </Tooltip>
                              <Tooltip label={t("assignAbmProfile")}>
                                <ActionIcon
                                  variant="subtle"
                                  aria-label={t("assignAbmProfile")}
                                  onClick={() =>
                                    setAssignment(
                                      profiles
                                        ? { profileUuid: p.uuid }
                                        : { device: d },
                                    )
                                  }
                                >
                                  <IconLink size={17} />
                                </ActionIcon>
                              </Tooltip>
                            </Group>
                          </Table.Td>
                        )}
                      </Table.Tr>
                    );
                  })}
                </Table.Tbody>
              </Table>
            </Table.ScrollContainer>
          ) : !result.error ? (
            <Center mih={300}>
              <Stack align="center">
                <IconDevices size={110} color="#a4d8f1" stroke={1} />
                <Text>{t(profiles ? "noAbmProfiles" : "noAbmDevices")}</Text>
                {(!profiles || canAdd) && (
                  <>
                    <Text size="sm" c="dimmed">
                      {t(profiles ? "createAbmHint" : "syncAbmHint")}
                    </Text>
                    <Button
                      loading={syncing}
                      onClick={() =>
                        profiles
                          ? setQuery({ "add-dep-profile": "true" })
                          : void sync()
                      }
                    >
                      {t(profiles ? "createAbmProfile" : "syncDevices")}
                    </Button>
                  </>
                )}
              </Stack>
            </Center>
          ) : (
            <Text c="red">{t("loadError")}</Text>
          )}
          <Group justify="space-between">
            <Text size="sm">
              {t("showingDevices", {
                from: total ? (page - 1) * 10 + 1 : 0,
                to: Math.min(page * 10, total),
                total,
              })}
            </Text>
            <Group>
              {profiles && (
                <Select
                  aria-label={t("pageSize")}
                  w={85}
                  value={uiSize}
                  data={["10", "20", "50"]}
                  onChange={(value) => {
                    setUiSize(value ?? "10");
                    setPage(1);
                    setVersion((v) => v + 1);
                    setSelected([]);
                  }}
                />
              )}
              <Pagination
                value={page}
                total={Math.max(1, Math.ceil(total / 10))}
                disabled={result.loading}
                onChange={(v) => {
                  setPage(v);
                  setSelected([]);
                }}
              />
            </Group>
          </Group>
        </Stack>
      </Paper>
      {canAdd &&
        (editProfile || query.get("add-dep-profile") === "true") &&
        profiles && (
          <ProfileForm profile={editProfile} close={closeProfile} />
        )}{" "}
      {canAdd && assignment && (
        <AssignmentForm
          {...assignment}
          close={() => setAssignment(undefined)}
        />
      )}
    </>
  );
}
