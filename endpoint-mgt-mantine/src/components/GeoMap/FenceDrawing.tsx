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
import "leaflet/dist/leaflet.css";
import "leaflet-draw";
import "leaflet-draw/dist/leaflet.draw.css";
import { useSession } from "../../contexts/SessionContext";
import type { FenceGeometry } from "../../services/geo/types";
import { useTranslation } from "react-i18next";
export default function FenceDrawing({
  initial,
  disabled,
  onChange,
}: {
  initial?: FenceGeometry;
  disabled: boolean;
  onChange: (value: FenceGeometry | undefined) => void;
}) {
  const element = useRef<HTMLDivElement>(null);
  const change = useRef(onChange);
  const geometry = useRef(initial);
  const { config } = useSession();
  const { t } = useTranslation();
  useEffect(() => {
    change.current = onChange;
  }, [onChange]);
  useEffect(() => {
    if (!element.current) return;
    const map = L.map(element.current, {
      zoomAnimation: false,
      fadeAnimation: false,
    }).setView(
      config.geoMap.geofences.defaultCenter,
      config.geoMap.geofences.defaultZoomLevel,
    );
    L.tileLayer(config.geoMap.url, {
      attribution: config.geoMap.attribution,
    }).addTo(map);
    const shapes = L.featureGroup().addTo(map);
    const initial = geometry.current;
    if (initial) {
      if (initial.fenceShape === "circle")
        L.circle([initial.latitude, initial.longitude], {
          radius: initial.radius,
        }).addTo(shapes);
      else
        try {
          L.polygon(JSON.parse(initial.geoJson)).addTo(shapes);
        } catch {
          /* Invalid server geometry cannot be drawn. */
        }
      if (shapes.getLayers().length) map.fitBounds(shapes.getBounds());
    }
    const read = () => {
      const layer = shapes.getLayers()[0];
      if (layer instanceof L.Circle) {
        const p = layer.getLatLng();
        geometry.current = {
          fenceShape: "circle",
          latitude: p.lat,
          longitude: p.lng,
          radius: layer.getRadius(),
        };
        change.current(geometry.current);
      } else if (layer instanceof L.Polygon) {
        geometry.current = {
          fenceShape: "polygon",
          geoJson: JSON.stringify(layer.getLatLngs()),
        };
        change.current(geometry.current);
      } else {
        geometry.current = undefined;
        change.current(undefined);
      }
    };
    let drawing: L.Control | undefined;
    const refresh = () => {
      if (drawing) map.removeControl(drawing);
      if (disabled) return;
      drawing = new L.Control.Draw({
        position: "topright",
        draw: shapes.getLayers().length
          ? false
          : {
              circle: {},
              polygon: { allowIntersection: false },
              polyline: false,
              rectangle: false,
              marker: false,
              circlemarker: false,
            },
        edit: { featureGroup: shapes },
      });
      map.addControl(drawing);
    };
    refresh();
    map.on("draw:created", (event) => {
      const layer = (event as L.LeafletEvent & { layer: L.Layer }).layer;
      shapes.clearLayers();
      shapes.addLayer(layer);
      read();
      refresh();
    });
    map.on("draw:edited", read);
    map.on("draw:deleted", () => {
      read();
      refresh();
    });
    const observer = new ResizeObserver(() => map.invalidateSize());
    observer.observe(element.current);
    return () => {
      observer.disconnect();
      map.stop();
      map.remove();
    };
  }, [config.geoMap, disabled]);
  return (
    <Box
      ref={element}
      h={400}
      aria-label={t("geoDrawingMap")}
      style={{ zIndex: 0 }}
    />
  );
}
