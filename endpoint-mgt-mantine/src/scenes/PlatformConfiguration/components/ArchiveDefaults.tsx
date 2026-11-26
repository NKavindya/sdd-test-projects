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
import { useEffect, useState } from "react";
import {
  Button,
  Group,
  NumberInput,
  Select,
  Stack,
  Text,
  Tooltip,
} from "@mantine/core";
import { useTranslation } from "react-i18next";
import { notifications } from "@mantine/notifications";
import {
  archiveMax,
  type ArchivePeriod,
} from "../../../services/platform/notificationConfiguration";
import { saveArchiveDefaults } from "../../../services/api/notificationConfiguration";
import { directoryFailure } from "../../../components/Directory/feedback";
export default function ArchiveDefaults({
  type = "DB",
  period = { value: 12, unit: "months" },
}: {
  type?: string;
  period?: ArchivePeriod;
}) {
  const { t } = useTranslation();
  const [value, setValue] = useState<number | string>(period.value);
  const [unit, setUnit] = useState<string>(period.unit);
  const [archive, setArchive] = useState(type);
  const [saved, setSaved] = useState(
    JSON.stringify([type, period.value, period.unit]),
  );
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    setArchive(type);
    setValue(period.value);
    setUnit(period.unit);
    setSaved(JSON.stringify([type, period.value, period.unit]));
  }, [type, period.value, period.unit]);
  return (
    <Stack>
      <Text size="sm">{t("ncArchiveDescription")}</Text>
      <Group>
        <Tooltip label={t("ncArchiveTypeHint")}>
          <Select
            aria-label={t("ncArchiveType")}
            w={100}
            data={["DB"]}
            value={archive}
            onChange={(v) => setArchive(v ?? "DB")}
          />
        </Tooltip>
        <Tooltip label={t("ncArchiveValueHint")}>
          <NumberInput
            aria-label={t("ncArchiveValue")}
            w={110}
            min={1}
            max={archiveMax(unit)}
            value={value}
            onChange={setValue}
          />
        </Tooltip>
        <Tooltip label={t("ncArchiveUnitHint")}>
          <Select
            aria-label={t("ncArchiveUnit")}
            w={130}
            data={["days", "weeks", "months", "years"].map((value) => ({
              value,
              label: t("nc" + value),
            }))}
            value={unit}
            onChange={(v) => {
              setUnit(v ?? "months");
              setValue((old) =>
                Math.min(Number(old) || 1, archiveMax(v ?? "months")),
              );
            }}
          />
        </Tooltip>
        <Tooltip label={t("ncArchiveSaveHint")}>
          <Button
            disabled={
              !value || JSON.stringify([archive, value, unit]) === saved
            }
            loading={busy}
            onClick={() => {
              setBusy(true);
              void saveArchiveDefaults(archive, {
                value: Number(value),
                unit: unit as ArchivePeriod["unit"],
              })
                .then(() => {
                  setSaved(JSON.stringify([archive, value, unit]));
                  notifications.show({
                    title: t("ncDone"),
                    message: t("ncDefaultsSaved"),
                    color: "green",
                  });
                })
                .catch((e) => directoryFailure(e, "ncDefaultsError"))
                .finally(() => setBusy(false));
            }}
          >
            {t("save")}
          </Button>
        </Tooltip>
      </Group>
    </Stack>
  );
}
