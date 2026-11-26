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
  Alert,
  Button,
  Group,
  Loader,
  NumberInput,
  Paper,
  Stack,
  Table,
  Text,
  Tooltip,
} from "@mantine/core";
import { IconEdit, IconGripVertical } from "@tabler/icons-react";
import { notifications } from "@mantine/notifications";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useSession } from "../../contexts/SessionContext";
import { useAsyncResource } from "../../hooks/useAsyncResource";
import {
  allPolicies,
  changedPriorities,
  savePriorities,
} from "../../services/api/policies";
import type { Policy } from "../../services/policies/types";
import { actionFailure } from "../../services/utils/errors";
import { Permission } from "../../components/feedback";
import PageHeader from "../../components/PageHeader";
import PlatformIcon from "../../components/devices/PlatformIcon";
import PolicyConfirm from "../Policies/components/PolicyConfirm";
export default function PolicyPriority() {
  const { t } = useTranslation();
  const { can } = useSession();
  const navigate = useNavigate();
  const allowed = can(["dm:policies:view"]);
  const result = useAsyncResource(
    useCallback(
      (signal: AbortSignal) =>
        allowed
          ? allPolicies(signal)
          : Promise.resolve({ policies: [], count: 0 }),
      [allowed],
    ),
  );
  const [rows, setRows] = useState<Policy[]>([]);
  const [saved, setSaved] = useState<Policy[]>([]);
  const [dragging, setDragging] = useState<number>();
  const [editing, setEditing] = useState<number>();
  const [position, setPosition] = useState<number | string>("");
  const [busy, setBusy] = useState(false);
  const [apply, setApply] = useState(false);
  useEffect(() => {
    if (result.value) {
      const sorted = [...result.value.policies].sort(
        (a, b) =>
          (a.priority ?? Infinity) - (b.priority ?? Infinity) || a.id - b.id,
      );
      setRows(sorted);
      setSaved(sorted);
    }
  }, [result.value]);
  const dirty = rows.some((row, i) => saved[i]?.id !== row.id);
  const interactive = can([
    "pm:policies:priorities:update",
    "pm:policies:change",
  ]);
  function move(from: number, to: number) {
    if (!interactive || !Number.isInteger(to) || to < 0 || to >= rows.length)
      return;
    const next = [...rows];
    next.splice(to, 0, next.splice(from, 1)[0]);
    setRows(next);
    setEditing(undefined);
  }
  async function save() {
    const values = changedPriorities(rows, saved);
    if (!dirty) {
      notifications.show({
        title: t("success"),
        message: t("prioritiesSaved"),
      });
      return;
    }
    setBusy(true);
    try {
      await savePriorities(values);
      setSaved(rows.map((row, index) => ({ ...row, priority: index + 1 })));
      setRows(rows.map((row, index) => ({ ...row, priority: index + 1 })));
      notifications.show({
        title: t("success"),
        message: t("prioritiesSaved"),
      });
    } catch (error) {
      notifications.show({
        title: t("error"),
        ...actionFailure(error, t("prioritiesSaveError")),
      });
    } finally {
      setBusy(false);
    }
  }
  if (!allowed || result.forbidden) return <Permission />;
  return (
    <>
      <PageHeader
        title={t("policyPriorityTitle")}
        breadcrumbs={[
          { label: t("policies"), to: "/policies" },
          { label: t("priorities") },
        ]}
        description={t("policyPriorityDescription")}
      />
      <Paper p="lg">
        <Stack>
          <Group>
            <Button
              disabled={!can(["pm:policies:priorities:update"]) || !dirty}
              loading={busy}
              onClick={() => void save()}
            >
              {t("savePriorityOrder")}
            </Button>
            {can(["pm:policies:change"]) && (
              <Button disabled={dirty || busy} onClick={() => setApply(true)}>
                {t("applyChangesDevices")}
              </Button>
            )}
          </Group>
          {result.loading ? (
            <Loader />
          ) : result.error ? (
            <Alert color="red">{t("policiesLoadError")}</Alert>
          ) : (
            <Table.ScrollContainer minWidth={900}>
              <Table style={{ opacity: interactive ? 1 : 0.55 }}>
                <Table.Thead>
                  <Table.Tr>
                    {[
                      "",
                      "priorityId",
                      "deviceType",
                      "policyName",
                      "ownershipType",
                      "assignedRoles",
                      "complianceType",
                    ].map((key, i) => (
                      <Table.Th key={i}>{key ? t(key) : ""}</Table.Th>
                    ))}
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {rows.map((row, index) => (
                    <Table.Tr
                      key={row.id}
                      onDragOver={(e) => {
                        if (interactive) e.preventDefault();
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        if (dragging !== undefined) move(dragging, index);
                        setDragging(undefined);
                      }}
                    >
                      <Table.Td>
                        <ActionIcon
                          variant="subtle"
                          draggable={interactive && !busy}
                          disabled={!interactive || busy}
                          aria-label={t("dragPolicy", { name: row.policyName })}
                          onDragStart={(event) => {
                            event.dataTransfer.effectAllowed = "move";
                            event.dataTransfer.setData(
                              "text/plain",
                              String(index),
                            );
                            setDragging(index);
                          }}
                        >
                          <IconGripVertical size={18} />
                        </ActionIcon>
                      </Table.Td>
                      <Table.Td>
                        {editing === row.id ? (
                          <NumberInput
                            aria-label={t("priorityId")}
                            min={1}
                            max={rows.length}
                            value={position}
                            onChange={setPosition}
                            onKeyDown={(e) => {
                              if (e.key === "Enter")
                                move(index, Number(position) - 1);
                              if (e.key === "Escape") setEditing(undefined);
                            }}
                            onBlur={() => move(index, Number(position) - 1)}
                          />
                        ) : (
                          <Group gap="xs">
                            <Text>{index + 1}</Text>
                            <Tooltip label={t("editPriority")}>
                              <ActionIcon
                                disabled={!interactive || busy}
                                variant="subtle"
                                aria-label={
                                  t("editPriority") + " " + row.policyName
                                }
                                onClick={() => {
                                  setEditing(row.id);
                                  setPosition(index + 1);
                                }}
                              >
                                <IconEdit size={15} />
                              </ActionIcon>
                            </Tooltip>
                          </Group>
                        )}
                      </Table.Td>
                      <Table.Td>
                        <PlatformIcon type={row.profile.deviceType} />
                      </Table.Td>
                      <Table.Td>{row.policyName}</Table.Td>
                      <Table.Td>{row.ownershipType ?? "NONE"}</Table.Td>
                      <Table.Td>{row.roles?.join(", ") || "NONE"}</Table.Td>
                      <Table.Td>{t(row.compliance)}</Table.Td>
                    </Table.Tr>
                  ))}
                </Table.Tbody>
              </Table>
            </Table.ScrollContainer>
          )}
        </Stack>
      </Paper>
      {apply && (
        <PolicyConfirm
          action="apply"
          close={() => setApply(false)}
          done={() => {
            setTimeout(() => navigate("/policies"), 1000);
          }}
        />
      )}
    </>
  );
}
