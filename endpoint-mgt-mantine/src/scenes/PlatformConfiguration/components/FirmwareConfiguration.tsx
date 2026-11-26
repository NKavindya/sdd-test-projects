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
  Divider,
  Group,
  Loader,
  MultiSelect,
  Select,
  Stack,
  TextInput,
  Tooltip,
} from "@mantine/core";
import { useTranslation } from "react-i18next";
import { useFirmwareConfiguration } from "../hooks/useFirmwareConfiguration";
import {
  firmwareDefaults,
  firmwareConfigPayload,
} from "../../../services/platform/firmware";
export default function FirmwareConfiguration() {
  const flow = useFirmwareConfiguration();
  if (flow.loading) return <Loader />;
  return <Form flow={flow} />;
}
function Form({ flow }: { flow: ReturnType<typeof useFirmwareConfiguration> }) {
  const { t } = useTranslation();
  const initial = flow.value ?? firmwareDefaults;
  const [channels, setChannels] = useState(initial.channels ?? []);
  const [method, setMethod] = useState(
    initial.deliveryConfiguration?.method ?? "APP_STORE",
  );
  const [uri, setUri] = useState(
    method === "CDN" ? (initial.deliveryConfiguration?.cdnUri ?? "") : "",
  );
  const [invalid, setInvalid] = useState(false);
  let urlValid = false;
  try {
    const url = new URL(uri);
    urlValid = ["https:", "http:"].includes(url.protocol);
  } catch {
    /* validated on submit */
  }
  return (
    <form
      noValidate
      className="directory-form"
      onSubmit={(e) => {
        e.preventDefault();
        setInvalid(true);
        if (method && (method !== "CDN" || urlValid))
          void flow.save(firmwareConfigPayload(channels, method, uri));
      }}
    >
      <Stack maw={760} mx="auto">
        <Tooltip label={t("fwChannelsHelp")}>
          <MultiSelect
            label={t("fwChannels")}
            aria-label={t("fwChannels")}
            description={t("fwChannelsDescription")}
            searchable
            searchValue={flow.query}
            onSearchChange={flow.setQuery}
            data={[...new Set([...channels, ...flow.roles])]}
            value={channels}
            onChange={setChannels}
          />
        </Tooltip>
        <Divider label={t("fwDeliveryHeading")} labelPosition="center" />
        <Tooltip label={t("fwMethodHelp")}>
          <Select
            label={t("fwMethod")}
            aria-label={t("fwMethod")}
            description={t("fwMethodDescription")}
            data={[
              { value: "APP_STORE", label: t("fwAppStore") },
              { value: "CDN", label: "CDN" },
            ]}
            value={method}
            onChange={(v) => setMethod(v ?? "")}
            error={invalid && !method ? t("required") : undefined}
          />
        </Tooltip>
        {method === "CDN" && (
          <TextInput
            label={t("fwCdnUri")}
            aria-label={t("fwCdnUri")}
            placeholder="https://d5x1example.cloudfront.net"
            value={uri}
            onChange={(e) => setUri(e.currentTarget.value)}
            error={
              invalid && !urlValid
                ? t(uri ? "fwInvalidUri" : "required")
                : undefined
            }
          />
        )}
        <Group justify="end">
          <Button type="submit" loading={flow.busy} disabled={!flow.canUpdate}>
            {t("save")}
          </Button>
        </Group>
      </Stack>
    </form>
  );
}
