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
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Button,
  Group,
  NumberInput,
  Paper,
  Select,
  Stack,
  Text,
} from "@mantine/core";
import { DateTimePicker } from "@mantine/dates";
import { useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import dayjs from "dayjs";
import { useSession } from "../../contexts/SessionContext";
import { useAsyncResource } from "../../hooks/useAsyncResource";
import {
  getDevice,
  getGroupHeader,
  getLocationHistory,
  type HistorySnapshot,
} from "../../services/api/singleDevice";
import GeoMap, { type GeoPoint } from "../../components/GeoMap";
import PageHeader from "../../components/PageHeader";
import { Failure, Loading, Permission } from "../../components/feedback";
export default function LocationHistory() {
  const { deviceType, deviceIdentifier, groupId } = useParams();
  const session = useSession();
  return session.can(
    deviceType
      ? ["dm:devices:details"]
      : ["gm:groups:groups-view", "dm:devices:view"],
  ) ? (
    <HistoryContent type={deviceType} id={deviceIdentifier ?? groupId ?? ""} />
  ) : (
    <Permission />
  );
}
function HistoryContent({
  type,
  id,
}: {
  type: string | undefined;
  id: string;
}) {
  const { t } = useTranslation();
  const [range, setRange] = useState<[string | null, string | null]>(() => [
    dayjs().subtract(1, "day").startOf("day").format("YYYY-MM-DD HH:mm:ss"),
    dayjs().add(2, "hour").format("YYYY-MM-DD HH:mm:ss"),
  ]);
  const [applied, setApplied] = useState<[string, string]>(
    range as [string, string],
  );
  const [dirty, setDirty] = useState(false);
  const [mode, setMode] = useState("plain");
  const [speed, setSpeed] = useState<string | number>(5);
  const [pause, setPause] = useState<string | number>(1);
  const [playing, setPlaying] = useState(false);
  const [cursor, setCursor] = useState(0);
  const header = useAsyncResource(
    useCallback(
      (signal) =>
        type ? getDevice(type, id, signal) : getGroupHeader(id, signal),
      [type, id],
    ),
  );
  const history = useAsyncResource(
    useCallback(
      (signal) =>
        getLocationHistory(
          type,
          id,
          new Date(applied[0]).getTime(),
          new Date(applied[1]).getTime(),
          signal,
        ),
      [type, id, applied],
    ),
  );
  const paths = useMemo(() => {
    const result = history.value;
    if (!result) return [];
    return Array.isArray(result)
      ? result.map((item) => item.historySnapshot?.pathSnapshot ?? [])
      : [(result as HistorySnapshot).pathSnapshot ?? []];
  }, [history.value]);
  const total = Math.max(0, ...paths.map((path) => path.length));
  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(
      () =>
        setCursor((value) => {
          if (value >= total) {
            setPlaying(false);
            return value;
          }
          return value + 1;
        }),
      Math.max(50, 1000 / (Number(speed) + 1) + Number(pause) * 100),
    );
    return () => clearInterval(timer);
  }, [playing, total, speed, pause]);
  const shown = useMemo(
    () =>
      mode === "animated"
        ? paths.map((path) => path.slice(0, Math.max(1, cursor)))
        : paths,
    [paths, mode, cursor],
  );
  if (header.loading) return <Loading />;
  if (header.forbidden || history.forbidden) return <Permission />;
  if (header.error || !header.value?.name)
    return <Failure message={t("locationLoadError")} />;
  const name = header.value.name;
  return (
    <>
      <PageHeader
        title={
          type
            ? t("locationHistoryTitle", { name })
            : t("groupHistoryTitle", { name })
        }
      />
      <Paper p="lg">
        <Stack>
          <Group align="end">
            <DateTimePicker
              type="range"
              label={t("dateTimeRange")}
              value={range}
              onChange={(value) => {
                setRange(value);
                setDirty(true);
              }}
              w={460}
            />
            <Button
              disabled={!dirty || !range[0] || !range[1] || history.loading}
              onClick={() => {
                if (range[0] && range[1]) {
                  setApplied([range[0], range[1]]);
                  setDirty(false);
                  setCursor(0);
                  setPlaying(false);
                }
              }}
            >
              {t("search")}
            </Button>
            <Select
              aria-label={t("viewMode")}
              value={mode}
              onChange={(value) => {
                setMode(value ?? "plain");
                setPlaying(false);
              }}
              data={["plain", "timestamp", "locationPoint", "animated"].map(
                (value) => ({ value, label: t("mapMode_" + value) }),
              )}
            />
          </Group>
          {mode === "animated" && (
            <Group>
              <NumberInput
                min={0}
                max={10}
                w={100}
                label={t("speed")}
                value={speed}
                onChange={setSpeed}
              />
              <NumberInput
                min={0}
                max={10}
                w={100}
                label={t("pause")}
                value={pause}
                onChange={setPause}
              />
              <Button
                disabled={!total}
                onClick={() => setPlaying((value) => !value)}
              >
                {t(playing ? "pause" : "play")}
              </Button>
              <Button
                disabled={!total}
                variant="default"
                onClick={() => {
                  setCursor(0);
                  setPlaying(true);
                }}
              >
                {t("replay")}
              </Button>
              <Button
                variant="default"
                onClick={() => {
                  setCursor(0);
                  setPlaying(false);
                }}
              >
                {t("reset")}
              </Button>
              <Text size="xs">
                {cursor}/{total}
              </Text>
            </Group>
          )}
          {history.loading ? (
            <Loading />
          ) : history.error ? (
            <Failure message={t("locationLoadError")} />
          ) : (
            <GeoMap paths={shown as GeoPoint[][]} mode={mode} height={560} />
          )}
        </Stack>
      </Paper>
    </>
  );
}
