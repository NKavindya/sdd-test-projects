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
export function timestamp(
  value: number | string | undefined,
): number | undefined {
  if (value === undefined || value === "") return;
  const numeric =
    typeof value === "number"
      ? value
      : /^\d+(\.\d+)?$/.test(value)
        ? Number(value)
        : NaN;
  const result = Number.isFinite(numeric)
    ? numeric > 0 && numeric < 1e12
      ? numeric * 1000
      : numeric
    : Date.parse(String(value));
  return Number.isFinite(result) && result > 0 ? result : undefined;
}
export function relativeTime(
  value: number | string | undefined,
  locale: string,
  now = Date.now(),
): string {
  const time = timestamp(value);
  if (time === undefined) return "";
  const seconds = (time - now) / 1000;
  const units: [Intl.RelativeTimeFormatUnit, number][] = [
    ["year", 31536000],
    ["month", 2592000],
    ["week", 604800],
    ["day", 86400],
    ["hour", 3600],
    ["minute", 60],
    ["second", 1],
  ];
  const [unit, size] = units.find(([, size]) => Math.abs(seconds) >= size) ?? [
    "second",
    1,
  ];
  return new Intl.RelativeTimeFormat(locale.slice(0, 2), {
    numeric: "auto",
  }).format(Math.round(seconds / size), unit);
}
