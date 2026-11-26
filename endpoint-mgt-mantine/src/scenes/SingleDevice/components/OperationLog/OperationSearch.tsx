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
import { Accordion, Button, Group, MultiSelect, Stack } from "@mantine/core";
import { DateTimePicker } from "@mantine/dates";
import { useTranslation } from "react-i18next";
export default function OperationSearch({
  codeOptions,
  onApply,
}: {
  codeOptions: string[];
  onApply: (value: string) => void;
}) {
  const { t } = useTranslation();
  const [codes, setCodes] = useState<string[]>([]);
  const [states, setStates] = useState<string[]>([]);
  const [created, setCreated] = useState<[string | null, string | null]>([
    null,
    null,
  ]);
  const [updated, setUpdated] = useState<[string | null, string | null]>([
    null,
    null,
  ]);
  function search(clear = false) {
    const params = new URLSearchParams();
    if (!clear) {
      codes.forEach((code) => params.append("operationCode", code));
      states.forEach((status) => params.append("operationStatus", status));
      for (const [range, prefix] of [
        [created, "created"],
        [updated, "updated"],
      ] as const) {
        if (range[0])
          params.set(
            prefix + "From",
            String(Math.floor(new Date(range[0]).getTime() / 1000)),
          );
        if (range[1])
          params.set(
            prefix + "To",
            String(
              Math.floor(
                Math.min(new Date(range[1]).getTime(), Date.now()) / 1000,
              ),
            ),
          );
      }
    } else {
      setCodes([]);
      setStates([]);
      setCreated([null, null]);
      setUpdated([null, null]);
    }
    onApply(params.toString());
  }
  return (
    <Accordion>
      <Accordion.Item value="search">
        <Accordion.Control>{t("searchOperationLogs")}</Accordion.Control>
        <Accordion.Panel>
          <Stack>
            <MultiSelect
              label={t("operationCode")}
              data={codeOptions}
              value={codes}
              onChange={setCodes}
            />
            <MultiSelect
              label={t("operationStatus")}
              data={[
                "PENDING",
                "ERROR",
                "IN_PROGRESS",
                "NOTNOW",
                "COMPLETED",
                "REPEATED",
                "REQUIRED_CONFIRMATION",
                "CONFIRMED",
              ]}
              value={states}
              onChange={setStates}
            />
            <DateTimePicker
              type="range"
              label={t("createdDate")}
              value={created}
              onChange={setCreated}
              maxDate={new Date()}
            />
            <DateTimePicker
              type="range"
              label={t("updatedDate")}
              value={updated}
              onChange={setUpdated}
              maxDate={new Date()}
            />
            <Group>
              <Button onClick={() => search()}>{t("search")}</Button>
              <Button variant="default" onClick={() => search(true)}>
                {t("clear")}
              </Button>
            </Group>
          </Stack>
        </Accordion.Panel>
      </Accordion.Item>
    </Accordion>
  );
}
