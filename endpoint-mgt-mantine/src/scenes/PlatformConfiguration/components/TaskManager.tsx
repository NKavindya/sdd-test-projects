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
import { useCallback, useEffect } from "react";
import { Button, Group, Loader, Select, Stack, Text } from "@mantine/core";
import { useTranslation } from "react-i18next";
import { useSession } from "../../../contexts/SessionContext";
import { Permission } from "../../../components/feedback";
import { useAsyncResource } from "../../../hooks/useAsyncResource";
import { tenantOptions } from "../../../services/api/tenantConfiguration";
import { useDynamicTasks } from "../hooks/useDynamicTasks";
import DynamicTaskTable from "./DynamicTaskTable";
import { directoryFailure } from "../../../components/Directory/feedback";
export default function TaskManager() {
  const session = useSession();
  return session.domain === "carbon.super" &&
    session.can(["admin:dynamic-task-configurations:view"]) ? (
    <Content />
  ) : (
    <Permission />
  );
}
function Content() {
  const { t } = useTranslation();
  const session = useSession();
  const flow = useDynamicTasks();
  const canTenants = session.can(["admin:tenant:view"]);
  const tenants = useAsyncResource(
    useCallback(
      (signal: AbortSignal) =>
        canTenants ? tenantOptions(signal) : Promise.resolve([]),
      [canTenants],
    ),
  );
  useEffect(() => {
    if (tenants.error) directoryFailure(tenants.error, "bcTenantsError");
  }, [tenants.error]);
  if (flow.resource.forbidden) return <Permission />;
  return (
    <Stack>
      {canTenants && (
        <Group>
          <Text size="sm">{t("dtSelectTenant")}</Text>
          <Select
            aria-label={t("bcTenantDomain")}
            w={220}
            data={[
              ...new Set([
                "carbon.super",
                ...(tenants.value ?? []).map((tenant) => tenant.domain),
              ]),
            ]}
            value={flow.domain}
            onChange={(value) => flow.setDomain(value ?? "carbon.super")}
          />
          <Button loading={flow.busy} onClick={() => void flow.save()}>
            {t("dtUpdate")}
          </Button>
          <Button
            variant="default"
            disabled={flow.busy}
            onClick={() => void flow.save(true)}
          >
            {t("dtReset")}
          </Button>
        </Group>
      )}
      {flow.resource.loading ? (
        <Loader />
      ) : (
        <DynamicTaskTable
          rows={flow.rows}
          onChange={flow.setRows}
          disabled={flow.busy}
        />
      )}
    </Stack>
  );
}
