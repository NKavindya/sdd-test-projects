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
import { useEffect, useRef, useState } from "react";
import { Box, Loader, Paper, Stack, Text, Group } from "@mantine/core";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useTranslation } from "react-i18next";
import { useSession } from "../../../contexts/SessionContext";
import { geoView } from "../../../services/api/geo";
import { viewportQuery, clusterColor } from "../../../services/geo/types";
import { directoryFailure } from "../../../components/Directory/feedback";
import type { FenceRecord } from "../../../services/geo/types";
const emptyFences: FenceRecord[] = [];
export default function LocationMap({
  fences = emptyFences,
}: {
  fences?: FenceRecord[];
}) {
  const element = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const { config } = useSession();
  const { t } = useTranslation();
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (!element.current) return;
    const map = L.map(element.current, { minZoom: 2, maxZoom: 18 }).setView(
      config.geoMap.deviceLocation.defaultCenter,
      Math.max(2, config.geoMap.deviceLocation.defaultZoomLevel),
    );
    mapRef.current = map;
    L.tileLayer(config.geoMap.url, {
      attribution: config.geoMap.attribution,
    }).addTo(map);
    let timer: ReturnType<typeof setTimeout>;
    let request: AbortController | undefined;
    const load = () => {
      clearTimeout(timer);
      request?.abort();
      timer = setTimeout(() => {
        request = new AbortController();
        const current = request;
        setLoading(true);
        void geoView(
          viewportQuery(map.getBounds(), map.getZoom()),
          current.signal,
        )
          .catch((e) => {
            if (!current.signal.aborted)
              directoryFailure(e, "geoLocationsError");
          })
          .finally(() => {
            if (!current.signal.aborted) setLoading(false);
          });
      }, 200);
    };
    map.on("moveend", load);
    load();
    const observer = new ResizeObserver(() => map.invalidateSize());
    observer.observe(element.current);
    return () => {
      clearTimeout(timer);
      request?.abort();
      observer.disconnect();
      mapRef.current = null;
      map.remove();
    };
  }, [config.geoMap, t]);
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const layer = L.featureGroup().addTo(map);
    for (const fence of fences) {
      try {
        const shape =
          fence.fenceShape === "circle"
            ? L.circle([fence.latitude, fence.longitude], {
                radius: fence.radius,
              })
            : L.polygon(JSON.parse(fence.geoJson));
        const label = document.createElement("span");
        label.textContent = fence.fenceName;
        shape.bindTooltip(label).addTo(layer);
      } catch {
        /* Invalid geometry does not prevent remaining fences from rendering. */
      }
    }
    return () => {
      layer.remove();
    };
  }, [fences, config.geoMap, t]);
  return (
    <>
      <Box pos="relative">
        <Box
          ref={element}
          h={580}
          aria-label={t("map")}
          style={{ zIndex: 0 }}
        />
        <Paper pos="absolute" top={12} right={12} p="sm" shadow="sm">
          <Stack gap={3}>
            <Group gap="xs">
              <Text size="xs">{t("geoDevicesInView", { count: "—" })}</Text>
              {loading && <Loader size="xs" />}
            </Group>
            <Text size="xs">{t("geoDevicesPerCluster")}</Text>
            {[
              [2, "2–10"],
              [11, "11–100"],
              [101, "101–1000"],
              [1001, ">1000"],
            ].map(([count, label]) => (
              <Group key={label} gap={5}>
                <Box
                  w={9}
                  h={9}
                  bg={clusterColor(Number(count))}
                  style={{ borderRadius: "50%" }}
                />
                <Text size="xs">{label}</Text>
              </Group>
            ))}
          </Stack>
        </Paper>
      </Box>
    </>
  );
}
