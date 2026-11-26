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
import { useCallback, useState } from "react";
import {
  ActionIcon,
  Button,
  Checkbox,
  Group,
  Modal,
  Pagination,
  Popover,
  Stack,
  Table,
  Text,
  Tooltip,
} from "@mantine/core";
import { IconRefresh } from "@tabler/icons-react";
import { notifications } from "@mantine/notifications";
import { useTranslation } from "react-i18next";
import { useSession } from "../../../../contexts/SessionContext";
import {
  getDevice,
  getOperationLog,
  updateOperation,
  updateOperations,
  type DeviceDetails,
  type Operation,
} from "../../../../services/api/singleDevice";
import { useAsyncResource } from "../../../../hooks/useAsyncResource";
import TypedConfirmation from "../../../../components/TypedConfirmation";
import { Loading, Permission, Failure } from "../../../../components/feedback";
import { actionFailure } from "../../../../services/utils/errors";
import OperationRows from "./OperationRows";
import OperationSearch from "./OperationSearch";
export default function OperationLog({ device }: { device: DeviceDetails }) {
  const { t } = useTranslation();
  const session = useSession();
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const [filters, setFilters] = useState("");
  const [selected, setSelected] = useState<Operation[]>([]);
  const [single, setSingle] = useState<Operation | null>(null);
  const [danger, setDanger] = useState(false);
  const [bulk, setBulk] = useState(false);
  const [busy, setBusy] = useState(false);
  const [expanded, setExpanded] = useState<number[]>([]);
  const load = useCallback(
    async (signal: AbortSignal) => {
      void revision;
      const latest = await getDevice(
        device.type,
        device.deviceIdentifier,
        signal,
      );
      const params = new URLSearchParams(filters);
      params.set("offset", String((page - 1) * 10));
      params.set("limit", "10");
      params.set("owner", latest.enrolmentInfo.owner);
      params.set("ownership", latest.enrolmentInfo.ownership);
      return getOperationLog(
        device.type,
        device.deviceIdentifier,
        params,
        signal,
      );
    },
    [device.type, device.deviceIdentifier, filters, page, revision],
  );
  const resource = useAsyncResource(load);
  const rows = resource.value?.operations ?? [];
  const canUpdate = session.can(["dm:devices:ops:status:update"]);
  async function selectAll(checked: boolean) {
    if (!checked) {
      setSelected([]);
      return;
    }
    setBusy(true);
    try {
      const pending: Operation[] = [];
      let offset = 0;
      while (true) {
        const result = await getOperationLog(
          device.type,
          device.deviceIdentifier,
          new URLSearchParams({
            offset: String(offset),
            limit: "1000",
            operationStatus: "PENDING",
            owner: device.enrolmentInfo.owner,
            ownership: device.enrolmentInfo.ownership,
          }),
        );
        pending.push(
          ...result.operations.filter(
            (operation) => operation.status === "PENDING",
          ),
        );
        if (result.operations.length < 1000 || pending.length >= result.count)
          break;
        offset += 1000;
      }
      setSelected(pending);
    } catch (error) {
      notifications.show({
        title: t("error"),
        ...actionFailure(error, t("operationsError")),
      });
    } finally {
      setBusy(false);
    }
  }
  async function save() {
    setBusy(true);
    try {
      if (single)
        await updateOperation(device.type, device.deviceIdentifier, single);
      else
        await updateOperations(device.type, device.deviceIdentifier, selected);
      notifications.show({
        title: t("success"),
        message: single
          ? t("operationUpdated")
          : t("operationsUpdated", { count: selected.length }),
        color: "green",
      });
      setSingle(null);
      setBulk(false);
      setSelected([]);
      setRevision((value) => value + 1);
    } catch (error) {
      notifications.show({
        title: t("error"),
        ...actionFailure(error, t("operationUpdateError")),
      });
    } finally {
      setBusy(false);
    }
  }
  return (
    <Stack>
      <Group justify="space-between">
        <Text fw={500}>{t("operationLogs")}</Text>
        <Tooltip label={t("refreshOperationLog")}>
          <ActionIcon
            aria-label={t("refreshOperationLog")}
            variant="subtle"
            onClick={() => setRevision((value) => value + 1)}
          >
            <IconRefresh />
          </ActionIcon>
        </Tooltip>
      </Group>
      <OperationSearch
        codeOptions={(session.features[device.type] ?? []).map(
          (feature) => feature.code,
        )}
        onApply={(value) => {
          setFilters(value);
          setSelected([]);
          setPage(1);
          setRevision((previous) => previous + 1);
        }}
      />
      {!!resource.error && <Failure message={t("operationsError")} />}{" "}
      {resource.forbidden ? (
        <Permission />
      ) : resource.loading ? (
        <Loading />
      ) : (
        <>
          <Group>
            {rows.some((operation) => operation.status === "PENDING") &&
              canUpdate && (
                <>
                  <Tooltip label={t("selectAllPendingHelp")}>
                    <Checkbox
                      aria-label={t("selectAllPending")}
                      checked={selected.length > 0}
                      disabled={busy}
                      onChange={(event) => {
                        void selectAll(event.currentTarget.checked);
                      }}
                    />
                  </Tooltip>
                  <Popover opened={danger} onChange={setDanger} width={300}>
                    <Popover.Target>
                      <Button
                        disabled={!selected.length || busy}
                        color="red"
                        variant="subtle"
                        onClick={() => setDanger(true)}
                      >
                        {t("markError")}
                      </Button>
                    </Popover.Target>
                    <Popover.Dropdown>
                      <Stack>
                        <Text>
                          {t("movePendingError", { count: selected.length })}
                        </Text>
                        <Text>{t("proceedQuestion")}</Text>
                        <Group>
                          <Button
                            variant="default"
                            onClick={() => setDanger(false)}
                          >
                            {t("cancel")}
                          </Button>
                          <Button
                            color="red"
                            onClick={() => {
                              setDanger(false);
                              setBulk(true);
                            }}
                          >
                            {t("continue")}
                          </Button>
                        </Group>
                      </Stack>
                    </Popover.Dropdown>
                  </Popover>
                </>
              )}
          </Group>
          <Table>
            <Table.Thead>
              <Table.Tr>
                <Table.Th />
                <Table.Th>{t("operationCode")}</Table.Th>
                <Table.Th>{t("created")}</Table.Th>
                <Table.Th>{t("received")}</Table.Th>
                <Table.Th>{t("status")}</Table.Th>
                <Table.Th />
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {rows.map((operation) => (
                <OperationRows
                  key={operation.id}
                  operation={operation}
                  expanded={expanded.includes(operation.id)}
                  onExpand={() =>
                    setExpanded((previous) =>
                      previous.includes(operation.id)
                        ? previous.filter((id) => id !== operation.id)
                        : [...previous, operation.id],
                    )
                  }
                  selected={selected.some((item) => item.id === operation.id)}
                  onSelect={(checked) =>
                    setSelected((previous) =>
                      checked
                        ? [...previous, operation]
                        : previous.filter((item) => item.id !== operation.id),
                    )
                  }
                  canUpdate={canUpdate}
                  onStatus={() => setSingle(operation)}
                />
              ))}
            </Table.Tbody>
          </Table>
          <Group justify="space-between">
            <Text size="xs">
              {t("operationsRange", {
                from: rows.length ? (page - 1) * 10 + 1 : 0,
                to: Math.min(page * 10, resource.value?.count ?? 0),
                total: resource.value?.count ?? 0,
              })}
            </Text>
            <Pagination
              total={Math.max(1, Math.ceil((resource.value?.count ?? 0) / 10))}
              value={page}
              onChange={(value) => {
                setPage(value);
                setSelected([]);
              }}
            />
          </Group>
        </>
      )}
      {single && (
        <Modal
          opened
          onClose={() => setSingle(null)}
          title={t("confirm")}
          centered
        >
          <Stack>
            <Text>
              {t("confirmOperationStatus", {
                status: single.status,
                selectedStatus: "ERROR",
              })}
            </Text>
            <Group justify="flex-end">
              <Button variant="default" onClick={() => setSingle(null)}>
                {t("no")}
              </Button>
              <Button
                loading={busy}
                onClick={() => {
                  void save();
                }}
              >
                {t("yes")}
              </Button>
            </Group>
          </Stack>
        </Modal>
      )}
      {bulk && (
        <TypedConfirmation
          title={t("confirmBulkStatus")}
          body={t("bulkStatusWarning", { count: selected.length })}
          phrase={session.username}
          confirmLabel={t("confirm")}
          onClose={() => setBulk(false)}
          onConfirm={() => {
            void save();
          }}
          busy={busy}
        />
      )}
    </Stack>
  );
}
