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
import { useSession } from "../../../contexts/SessionContext";
import type { FenceRecord } from "../../../services/geo/types";
export default function FenceMap({
  fences,
  names = false,
  onEdit,
  onDelete,
  height = 550,
}: {
  fences: FenceRecord[];
  names?: boolean;
  onEdit?: (fence: FenceRecord) => void;
  onDelete?: (fence: FenceRecord) => void;
  height?: number;
}) {
  const element = useRef<HTMLDivElement>(null);
  const { config } = useSession();
  useEffect(() => {
    if (!element.current) return;
    const map = L.map(element.current).setView(
      config.geoMap.geofences.defaultCenter,
      config.geoMap.geofences.defaultZoomLevel,
    );
    L.tileLayer(config.geoMap.url, {
      attribution: config.geoMap.attribution,
    }).addTo(map);
    const shapes = L.featureGroup().addTo(map);
    for (const fence of fences) {
      try {
        let shape: L.Circle | L.Polygon;
        if (fence.fenceShape === "circle") {
          if (
            ![fence.latitude, fence.longitude, fence.radius].every(
              Number.isFinite,
            )
          )
            continue;
          shape = L.circle([fence.latitude, fence.longitude], {
            radius: fence.radius,
          });
        } else shape = L.polygon(JSON.parse(fence.geoJson));
        shape.addTo(shapes);
        const label = document.createElement("span");
        label.textContent = fence.fenceName;
        shape.bindTooltip(label, { permanent: names });
        const popup = document.createElement("div");
        const title = document.createElement("strong");
        title.textContent = fence.fenceName;
        popup.append(title);
        for (const group of fence.groups ?? []) {
          const link = document.createElement("a");
          link.href = "/endpoint-mgt/groups/" + group.id;
          link.textContent = group.name;
          popup.append(document.createElement("br"), link);
        }
        for (const event of fence.eventConfig ?? [])
          for (const action of event.actions ?? []) {
            const link = document.createElement("a");
            link.href =
              "/endpoint-mgt/configurations/platform-configuration/alerting-config/geo?actionType=" +
              encodeURIComponent(action.actionType);
            link.textContent = event.eventLogic;
            popup.append(document.createElement("br"), link);
          }
        for (const [label, handler] of [
          ["Edit", onEdit],
          ["Delete", onDelete],
        ] as const)
          if (handler) {
            const button = document.createElement("button");
            button.textContent = label;
            button.onclick = () => handler(fence);
            popup.append(document.createElement("br"), button);
          }
        shape.bindPopup(popup);
      } catch {
        /* Invalid geometry leaves the remaining fences usable. */
      }
    }
    if (shapes.getLayers().length)
      map.fitBounds(shapes.getBounds(), {
        maxZoom: config.geoMap.geofences.defaultZoomLevel,
      });
    const observer = new ResizeObserver(() => map.invalidateSize());
    observer.observe(element.current);
    return () => {
      observer.disconnect();
      map.remove();
    };
  }, [fences, names, config.geoMap, onEdit, onDelete]);
  return (
    <Box ref={element} h={height} aria-label="Map" style={{ zIndex: 0 }} />
  );
}
