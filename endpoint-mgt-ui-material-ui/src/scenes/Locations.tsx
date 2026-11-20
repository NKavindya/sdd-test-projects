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
import { Box, Button, Stack, TextField } from "@mui/material";
import {
  MapContainer,
  Marker,
  Popup,
  TileLayer,
  Polyline,
  useMap,
} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import dayjs from "dayjs";
import { useSession } from "../contexts/Session";
import { dm } from "../services/api";
import { items, record, text } from "../services/model";
import { useResource } from "../hooks/useResource";
import { Failure, Loading, Permission } from "../components/Feedback";
import { Page } from "../components/Page";
const marker = L.divIcon({
  html: '<span style="display:block;background:#4288BA;border:3px solid white;border-radius:50%;width:18px;height:18px;box-shadow:0 1px 5px #555"></span>',
  className: "eem-marker",
  iconSize: [18, 18],
});
export default function Locations({ history = false }: { history?: boolean }) {
  const { api, can, config } = useSession();
  const { t } = useTranslation();
  const { deviceType, deviceIdentifier, groupId } = useParams();
  const [from, setFrom] = useState(dayjs().subtract(1, "day").valueOf());
  const [to, setTo] = useState(Date.now());
  const [range, setRange] = useState({ from, to });
  const [playing, setPlaying] = useState(false);
  const [position, setPosition] = useState(0);
  const scope = history ? "dm:devices:details" : "dm:geo:an:view";
  const resource = useResource(
    (signal) =>
      can(scope)
        ? api.get(
            history
              ? dm +
                  "/devices/" +
                  (groupId
                    ? encodeURIComponent(groupId)
                    : encodeURIComponent(deviceType ?? "") +
                      "/" +
                      encodeURIComponent(deviceIdentifier ?? "")) +
                  "/location-history"
              : dm + "/geo-services/stats/device-locations",
            history ? { ...range, type: "path" } : undefined,
            signal,
          )
        : Promise.resolve(undefined),
    [history, JSON.stringify(range), deviceIdentifier, groupId],
  );
  const points: [number, number][] = history
    ? (Array.isArray(record(resource.data).pathSnapshot)
        ? (record(resource.data).pathSnapshot as unknown[])
        : items(resource.data).flatMap(
            (row) =>
              (record(row.historySnapshot).pathSnapshot as unknown[]) ?? [],
          )
      )
        .filter(Array.isArray)
        .map((point) => [Number(point[0]), Number(point[1])])
    : items(resource.data).map((row) => {
        const location = record(row.deviceLocation ?? row.location ?? row);
        return [Number(location.latitude), Number(location.longitude)];
      });
  const valid = points.filter(
    (point) => Number.isFinite(point[0]) && Number.isFinite(point[1]),
  );
  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(
      () =>
        setPosition((n) => {
          if (n >= valid.length - 1) {
            setPlaying(false);
            return n;
          }
          return n + 1;
        }),
      500,
    );
    return () => clearInterval(timer);
  }, [playing, valid.length]);
  if (!can(scope)) return <Permission />;
  return (
    <Page title={history ? "Location History" : "Device Locations"}>
      {history && (
        <Stack direction="row" sx={[{ mb: 3, flexWrap: "wrap" }, { gap: 2 }]}>
          <TextField
            type="datetime-local"
            label={t("From")}
            value={dayjs(from).format("YYYY-MM-DDTHH:mm")}
            onChange={(e) => setFrom(dayjs(e.target.value).valueOf())}
          />
          <TextField
            type="datetime-local"
            label={t("To")}
            value={dayjs(to).format("YYYY-MM-DDTHH:mm")}
            onChange={(e) => setTo(dayjs(e.target.value).valueOf())}
          />
          <Button
            disabled={from >= to}
            onClick={() => {
              setRange({ from, to });
              setPosition(0);
            }}
          >
            {t("Search")}
          </Button>
          <Button disabled={!valid.length} onClick={() => setPlaying(!playing)}>
            {t(playing ? "Pause" : "Play")}
          </Button>
        </Stack>
      )}
      {resource.loading ? (
        <Loading />
      ) : resource.error ? (
        <Failure error={resource.error} retry={resource.reload} />
      ) : (
        <Box sx={{ height: 550 }}>
          <MapContainer
            center={valid[0] ?? config.geoMap.deviceLocation.defaultCenter}
            zoom={config.geoMap.deviceLocation.defaultZoomLevel}
            style={{ height: "100%", width: "100%" }}
          >
            <TileLayer
              url={config.geoMap.url}
              attribution={config.geoMap.attribution}
            />
            <Fit points={valid} />
            {history && valid.length > 1 && <Polyline positions={valid} />}
            {(history ? [valid[position]].filter(Boolean) : valid).map(
              (point, index) => (
                <Marker key={index} position={point} icon={marker}>
                  <Popup>
                    {history
                      ? t("Location History")
                      : text(items(resource.data)[index]?.name)}
                  </Popup>
                </Marker>
              ),
            )}
          </MapContainer>
        </Box>
      )}
    </Page>
  );
}
function Fit({ points }: { points: [number, number][] }) {
  const map = useMap();
  const key = JSON.stringify(points);
  useEffect(() => {
    if (points.length)
      map.fitBounds(points, { maxZoom: 16, padding: [30, 30] });
  }, [map, key]);
  return null;
}
