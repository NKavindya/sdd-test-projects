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
import { Group, SegmentedControl } from "@mantine/core";
import { DateTimePicker } from "@mantine/dates";
import dayjs from "dayjs";
import { useTranslation } from "react-i18next";
import { quickWindow, type TimeWindow } from "../../services/analytics/panels";
export function QuickRange({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string, window: TimeWindow) => void;
}) {
  return (
    <SegmentedControl
      aria-label="Date range"
      value={value}
      data={[
        { value: "24", label: "Last 24 hours" },
        { value: "7", label: "Last 7 days" },
        { value: "30", label: "Last 30 days" },
      ]}
      onChange={(v) => onChange(v, quickWindow(v))}
    />
  );
}
export default function RangeControls({
  value,
  onChange,
}: {
  value: TimeWindow;
  onChange: (v: TimeWindow) => void;
}) {
  const { t } = useTranslation();
  return (
    <Group justify="end">
      <DateTimePicker
        label={t("analyticsFrom")}
        value={dayjs(value.from).format("YYYY-MM-DD HH:mm:ss")}
        onChange={(v) => {
          if (v) onChange({ ...value, from: dayjs(v).valueOf() });
        }}
      />
      <DateTimePicker
        label={t("analyticsTo")}
        value={dayjs(value.to).format("YYYY-MM-DD HH:mm:ss")}
        onChange={(v) => {
          if (v) onChange({ ...value, to: dayjs(v).valueOf() });
        }}
      />
    </Group>
  );
}
