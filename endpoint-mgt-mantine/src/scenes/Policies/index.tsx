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
  Alert,
  Button,
  Center,
  Group,
  Loader,
  Modal,
  Pagination,
  Paper,
  Select,
  Stack,
  Text,
} from "@mantine/core";
import { IconShieldCheck } from "@tabler/icons-react";
import { notifications } from "@mantine/notifications";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useSession } from "../../contexts/SessionContext";
import { useAsyncResource } from "../../hooks/useAsyncResource";
import { listPolicies } from "../../services/api/policies";
import type { Policy } from "../../services/policies/types";
import { actionFailure } from "../../services/utils/errors";
import { Permission } from "../../components/feedback";
import PageHeader from "../../components/PageHeader";
import PolicySearch from "./components/PolicySearch";
import PolicyRows from "./components/PolicyRows";
import PolicyConfirm, { type PolicyAction } from "./components/PolicyConfirm";
import AssignmentsSummary from "./components/AssignmentsSummary";
export default function Policies() {
  const { t } = useTranslation();
  const { can } = useSession();
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(10);
  const [version, setVersion] = useState(0);
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [selected, setSelected] = useState<number[]>([]);
  const [action, setAction] = useState<PolicyAction>();
  const [assignees, setAssignees] = useState<Policy>();
  const allowed = can(["dm:policies:view"]);
  const result = useAsyncResource(
    useCallback(
      (signal: AbortSignal) =>
        allowed
          ? listPolicies(page, size, filters, signal)
          : Promise.resolve({ policies: [], count: 0 }),
      [allowed, page, size, filters],
    ),
    version,
  );
  useEffect(() => {
    if (result.error)
      notifications.show({
        title: t("error"),
        ...actionFailure(result.error, t("policiesLoadError")),
      });
  }, [result.error, t]);
  if (!allowed || result.forbidden) return <Permission />;
  const rows = result.value?.policies ?? [];
  const count = result.value?.count ?? 0;
  return (
    <>
      <PageHeader
        title={t("policies")}
        description={t("policies_description")}
      />
      <Paper p="lg">
        <Stack>
          <PolicySearch
            search={(value) => {
              setFilters(value);
              setPage(1);
              setSelected([]);
            }}
          />
          {can(["pm:policies:change"]) && (
            <Group>
              <Button component={Link} to="/policy/priority">
                {t("policyPriorityAction")}
              </Button>
              <Button onClick={() => setAction("apply")}>
                {t("applyChangesDevices")}
              </Button>
            </Group>
          )}
          {["remove", "activate", "deactivate"].some((key) =>
            can(["pm:policies:" + key]),
          ) && (
            <Group gap="xs">
              {(["remove", "activate", "deactivate"] as const).map(
                (key) =>
                  can(["pm:policies:" + key]) && (
                    <Button
                      key={key}
                      variant="light"
                      color={key === "remove" ? "red" : undefined}
                      disabled={!selected.length || result.loading}
                      onClick={() => setAction(key)}
                    >
                      {t("policyAction_" + key)}
                    </Button>
                  ),
              )}
            </Group>
          )}
          {result.loading ? (
            <Center mih={200}>
              <Loader />
            </Center>
          ) : rows.length ? (
            <PolicyRows
              rows={rows}
              selected={selected}
              select={setSelected}
              assignees={setAssignees}
            />
          ) : result.error ? (
            <Alert color="red">{t("policiesLoadError")}</Alert>
          ) : (
            <Center mih={280}>
              <Stack align="center">
                <IconShieldCheck size={100} stroke={1} color="#a4d8f1" />
                <Text>{t("noPoliciesToShow")}</Text>
                {can(["pm:policies:add"]) && (
                  <>
                    <Text c="dimmed">{t("addNewPolicyHint")}</Text>
                    <Button component={Link} to="/policy/add">
                      {t("addNewPolicy")}
                    </Button>
                  </>
                )}
              </Stack>
            </Center>
          )}
          <Group justify="space-between">
            <Text size="sm">
              {t("showingPolicies", {
                from: count ? (page - 1) * size + 1 : 0,
                to: Math.min(page * size, count),
                total: count,
              })}
            </Text>
            <Group>
              <Select
                aria-label={t("pageSize")}
                w={85}
                value={String(size)}
                data={["10", "20", "50", "100"]}
                onChange={(value) => {
                  setSize(Number(value ?? 10));
                  setPage(1);
                  setSelected([]);
                }}
              />
              <Pagination
                total={Math.max(1, Math.ceil(count / size))}
                value={page}
                onChange={(value) => {
                  setPage(value);
                  setSelected([]);
                }}
                disabled={result.loading}
              />
            </Group>
          </Group>
        </Stack>
      </Paper>
      {action && (
        <PolicyConfirm
          action={action}
          selected={rows.filter((row) => selected.includes(row.id))}
          close={() => setAction(undefined)}
          done={() => {
            setVersion((v) => v + 1);
            setSelected([]);
          }}
        />
      )}
      {assignees && (
        <Modal
          opened
          onClose={() => setAssignees(undefined)}
          title={t("assignees")}
        >
          <AssignmentsSummary policy={assignees} />
        </Modal>
      )}
    </>
  );
}
