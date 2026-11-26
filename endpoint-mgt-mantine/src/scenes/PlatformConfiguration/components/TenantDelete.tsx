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
import { useState } from "react";
import {
  Button,
  Checkbox,
  Group,
  Modal,
  Stack,
  Text,
  TextInput,
} from "@mantine/core";
import { useTranslation } from "react-i18next";
import type { useManageTenants } from "../hooks/useManageTenants";
export default function TenantDelete({
  flow,
}: {
  flow: ReturnType<typeof useManageTenants>;
}) {
  const { t } = useTranslation();
  const [typed, setTyped] = useState("");
  const [invalid, setInvalid] = useState(false);
  return (
    <Modal
      opened
      onClose={() => flow.setSelected(undefined)}
      title={t("mtDeleteThis")}
      closeOnClickOutside={false}
    >
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (!typed) {
            setInvalid(true);
            return;
          }
          if (typed !== flow.selected) {
            flow.setSelected(undefined);
            return;
          }
          void flow.remove(typed);
        }}
      >
        <Stack>
          <Text>{t("mtPermanent")}</Text>
          <Text fw={600}>{flow.selected}</Text>
          <Text>{t("mtRetype")}</Text>
          <TextInput
            label={t("mtDomain")}
            aria-label={t("mtDomain")}
            value={typed}
            onChange={(e) => setTyped(e.currentTarget.value)}
            error={invalid && !typed ? t("mtDomainRequired") : undefined}
          />
          <Checkbox
            label={t("mtArtifacts")}
            checked={flow.deleteArtifacts}
            onChange={(e) => flow.setDeleteArtifacts(e.currentTarget.checked)}
          />
          <Group justify="end">
            <Button
              variant="default"
              onClick={() => flow.setSelected(undefined)}
            >
              {t("cancel")}
            </Button>
            <Button color="red" type="submit" loading={flow.busy}>
              {t("mtDeleteTenant")}
            </Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  );
}
