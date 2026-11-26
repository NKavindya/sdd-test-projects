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
import { useEffect, useRef } from "react";
import { Box } from "@mantine/core";
import L from "leaflet";
import { useTranslation } from "react-i18next";
import "leaflet/dist/leaflet.css";
import { useSession } from "../../contexts/SessionContext";
export type GeoPoint = [number, number, number?];
export default function GeoMap({
  paths = [],
  mode = "plain",
  height = 420,
  markerStatus,
}: {
  paths?: GeoPoint[][];
  mode?: string;
  height?: number;
  markerStatus?: string;
}) {
  const { config } = useSession();
  const { t } = useTranslation();
  const element = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!element.current) return;
    const map = L.map(element.current).setView([7.863382, 80.603342], 8);
    L.tileLayer(config.geoMap.url, {
      attribution: config.geoMap.attribution,
    }).addTo(map);
    const points: GeoPoint[] = [];
    paths.forEach((path) => {
      const valid = path.filter(
        (point) =>
          Number.isFinite(point[0]) &&
          Number.isFinite(point[1]) &&
          Math.abs(point[0]) <= 90 &&
          Math.abs(point[1]) <= 180,
      );
      points.push(...valid);
      if (valid.length > 1)
        L.polyline(
          valid.map((point) => [point[0], point[1]]),
          { color: "#4288BA" },
        ).addTo(map);
      valid.forEach((point, index) => {
        if (mode === "plain" && index !== valid.length - 1) return;
        const marker = L.circleMarker([point[0], point[1]], {
          radius: 6,
          color:
            markerStatus === "ACTIVE"
              ? "#7cb304"
              : markerStatus === "INACTIVE"
                ? "#FFA717"
                : "#4288BA",
          fillOpacity: 0.8,
        }).addTo(map);
        if (point[2] && mode === "timestamp")
          marker.bindTooltip(new Date(point[2]).toLocaleString());
        const anchor = document.createElement("a");
        anchor.href = `https://maps.google.com/?q=${point[0]},${point[1]}`;
        anchor.target = "_blank";
        anchor.rel = "noopener noreferrer";
        anchor.textContent = t("googleMapLocation");
        marker.bindPopup(anchor);
      });
    });
    if (points.length)
      map.fitBounds(
        L.latLngBounds(points.map((point) => [point[0], point[1]])),
        { padding: [30, 30], maxZoom: config.geoMap.defaultZoomLevel },
      );
    const observer = new ResizeObserver(() => map.invalidateSize());
    observer.observe(element.current);
    return () => {
      observer.disconnect();
      map.remove();
    };
  }, [paths, mode, config.geoMap, t, markerStatus]);
  return (
    <Box ref={element} h={height} style={{ zIndex: 0 }} aria-label={t("map")} />
  );
}
