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
  Button,
  Group,
  Modal,
  NumberInput,
  Select,
  Stack,
  Tooltip,
} from "@mantine/core";
import { useForm } from "@mantine/form";
import { useTranslation } from "react-i18next";
import { useAsyncResource } from "../../../hooks/useAsyncResource";
import {
  tenantOptions,
  type TenantCost,
} from "../../../services/api/tenantConfiguration";
import { directoryFailure } from "../../../components/Directory/feedback";
export default function BillingConfigurationForm({
  existing,
  rows,
  onClose,
  onSave,
}: {
  existing?: TenantCost;
  rows: TenantCost[];
  onClose: () => void;
  onSave: (value: TenantCost) => Promise<void>;
}) {
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);
  const form = useForm({
    initialValues: {
      tenantDomain: existing?.tenantDomain ?? "",
      cost: existing?.cost ?? ("" as number | string),
    },
    validate: {
      tenantDomain: (v) => (v ? null : t("bcTenantRequired")),
      cost: (v) =>
        v === ""
          ? t("bcCostRequired")
          : Number(v) < 0
            ? t("bcCostInvalid")
            : null,
    },
  });
  const tenants = useAsyncResource(
    useCallback((signal: AbortSignal) => tenantOptions(signal), []),
  );
  useEffect(() => {
    if (tenants.error) directoryFailure(tenants.error, "bcTenantsError");
  }, [tenants.error]);
  const duplicate = rows.some(
    (row) =>
      row.tenantDomain === form.values.tenantDomain &&
      row.tenantDomain !== existing?.tenantDomain,
  );
  return (
    <Modal
      opened
      onClose={onClose}
      title={t(existing ? "bcUpdateBill" : "bcAddTitle")}
      closeButtonProps={{ "aria-label": t("close") }}
    >
      <form
        noValidate
        onSubmit={form.onSubmit(async (values) => {
          if (duplicate) return;
          setBusy(true);
          await onSave({
            tenantDomain: values.tenantDomain,
            cost: Number(values.cost),
          });
          setBusy(false);
        })}
      >
        <Stack>
          <Tooltip label={t("bcAlreadyExists")} opened={duplicate}>
            <Select
              label={t("bcTenantDomain")}
              required
              data={tenants.value?.map((tenant) => tenant.domain) ?? []}
              {...form.getInputProps("tenantDomain")}
            />
          </Tooltip>
          <NumberInput
            label={t("bcCost")}
            required
            {...form.getInputProps("cost")}
          />
          <Group justify="end">
            <Button type="submit" disabled={duplicate} loading={busy}>
              {t(existing ? "edit" : "add")}
            </Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  );
}
