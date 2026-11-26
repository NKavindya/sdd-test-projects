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
  Badge,
  Button,
  Group,
  LoadingOverlay,
  Modal,
  Pagination,
  ScrollArea,
  Stack,
  Table,
  Text,
} from "@mantine/core";
import { useTranslation } from "react-i18next";
import { useAsyncResource } from "../../hooks/useAsyncResource";
import { groupPolicies } from "../../services/api/groups";
import type { DeviceGroup } from "../../services/groups/types";
import { directoryFailure } from "../Directory/feedback";
import PlatformIcon from "../devices/PlatformIcon";
export default function GroupPolicies({
  group,
  onClose,
}: {
  group: DeviceGroup;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const [page, setPage] = useState(1);
  const load = useCallback(
    (signal: AbortSignal) => groupPolicies(group.id, page, signal),
    [group.id, page],
  );
  const resource = useAsyncResource(load);
  useEffect(() => {
    if (resource.error) directoryFailure(resource.error, "policiesLoadError");
  }, [resource.error]);
  return (
    <Modal
      opened
      onClose={onClose}
      closeButtonProps={{ "aria-label": t("close") }}
      title={t("groupAssignedPoliciesTitle", { name: group.name })}
      size={1100}
      closeOnClickOutside={false}
    >
      <Stack pos="relative">
        <LoadingOverlay visible={resource.loading} />
        <Text size="sm" c="dimmed">
          {t("groupAssignedPoliciesHint")}
        </Text>
        {!resource.loading && !resource.value?.policies.length ? (
          <Text ta="center" my={32}>
            {t("groupAssignedPoliciesEmpty")}
          </Text>
        ) : (
          <ScrollArea>
            <Table miw={850}>
              <Table.Thead>
                <Table.Tr>
                  {[
                    "policyName",
                    "type",
                    "description",
                    "status",
                    "compliance",
                    "policyType",
                  ].map((key) => (
                    <Table.Th key={key}>{t(key)}</Table.Th>
                  ))}
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {resource.value?.policies.map((policy) => (
                  <Table.Tr key={policy.id}>
                    <Table.Td>{policy.policyName}</Table.Td>
                    <Table.Td>
                      <PlatformIcon type={policy.profile?.deviceType ?? ""} />
                    </Table.Td>
                    <Table.Td>
                      <Text lineClamp={1}>{policy.description}</Text>
                    </Table.Td>
                    <Table.Td>
                      <Badge color={policy.active ? "green" : "yellow"}>
                        {t(policy.active ? "ACTIVE" : "INACTIVE")}
                      </Badge>
                      {policy.updated && (
                        <Badge color="violet">{t("updated")}</Badge>
                      )}
                    </Table.Td>
                    <Table.Td>{t(policy.compliance ?? "")}</Table.Td>
                    <Table.Td>{t(policy.policyType ?? "")}</Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          </ScrollArea>
        )}
        <Group justify="end">
          <Pagination
            value={page}
            onChange={setPage}
            total={Math.max(1, Math.ceil((resource.value?.count ?? 0) / 10))}
            disabled={resource.loading}
          />
          <Button onClick={onClose}>{t("close")}</Button>
        </Group>
      </Stack>
    </Modal>
  );
}
