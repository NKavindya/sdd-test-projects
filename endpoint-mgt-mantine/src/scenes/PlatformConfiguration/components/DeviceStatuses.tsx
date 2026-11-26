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
  ActionIcon,
  Button,
  Group,
  Modal,
  MultiSelect,
  Radio,
  Stack,
  Switch,
  Text,
  Tooltip,
} from "@mantine/core";
import { IconQuestionMark } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { useStatusFilters } from "../hooks/useStatusFilters";
import { useSession } from "../../../contexts/SessionContext";
const statuses = [
  "CREATED",
  "ACTIVE",
  "INACTIVE",
  "UNREACHABLE",
  "UNCLAIMED",
  "SUSPENDED",
  "BLOCKED",
  "REMOVED",
  "DISENROLLMENT_REQUESTED",
];
export default function DeviceStatuses() {
  const { t } = useTranslation();
  const flow = useStatusFilters();
  const label = t(flow.enabled ? "pcDisableFilter" : "pcEnableFilter");
  const manage = useSession().can(["dm:conf:manage"]);
  return (
    <Stack align="center">
      <Group>
        <Switch
          label={label}
          checked={flow.enabled}
          disabled={flow.flagBusy}
          onChange={() => void flow.toggle()}
        />
        <Tooltip label={label}>
          <ActionIcon variant="subtle" aria-label={label}>
            <IconQuestionMark size={16} />
          </ActionIcon>
        </Tooltip>
      </Group>
      <Radio.Group
        value={flow.platform}
        onChange={flow.setPlatform}
        aria-label={t("platform")}
      >
        <Group>
          {[
            ["android", "Android"],
            ["windows", "Windows"],
            ["ios", "iOS"],
          ].map(([value, label]) => (
            <Radio key={value} value={value} label={label} />
          ))}
        </Group>
      </Radio.Group>
      {flow.enabled && (
        <MultiSelect
          w="100%"
          aria-label={t("pcAllowedStatuses")}
          placeholder={t("pcAllowedStatusesPlaceholder", {
            platform: flow.platform,
          })}
          data={statuses}
          value={flow.statuses}
          onChange={(v) => void flow.change(v)}
        />
      )}
      <Modal
        opened={flow.missing.length > 0}
        onClose={flow.close}
        title={t("pcStatusNotFound")}
        closeButtonProps={{ "aria-label": t("close") }}
      >
        <Stack>
          <Text>{t("pcStatusNotFoundBody")}</Text>
          <Group justify="end">
            <Button
              disabled={!manage}
              loading={flow.resetBusy}
              onClick={() => void flow.reset()}
            >
              {t("ok")}
            </Button>
          </Group>
        </Stack>
      </Modal>
    </Stack>
  );
}
