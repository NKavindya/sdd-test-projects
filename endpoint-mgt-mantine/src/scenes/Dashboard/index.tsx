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
import { Grid, Group, Paper, Stack } from "@mantine/core";
import GrafanaPanel from "../../components/GrafanaPanel";
import { QuickRange } from "../../components/Analytics/RangeControls";
import { initialWindow, type PanelSpec } from "../../services/analytics/panels";
export default function Dashboard() {
  const [range, setRange] = useState("24");
  const [window, setWindow] = useState(initialWindow);
  const panels: PanelSpec[] = [
    { group: "deviceInventory", panelKey: "overview", id: 2 },
    { group: "deviceInventory", panelKey: "overview", id: 4 },
    { group: "deviceHardware", panelKey: "overview", id: 2 },
    { group: "deviceFirmware", panelKey: "overview", id: 2 },
    { group: "applications", panelKey: "overview", id: 2 },
    {
      group: "deviceConnectivity",
      panelKey: "overview",
      id: 6,
      filters: { connectionType: "MOBILE" },
    },
    { group: "deviceAssignment", panelKey: "overview", id: 5 },
  ];
  return (
    <Paper p="lg">
      <Stack>
        <Group justify="end">
          <QuickRange
            value={range}
            onChange={(r, w) => {
              setRange(r);
              setWindow(w);
            }}
          />
        </Group>
        <Grid>
          {panels.map((p, index) => (
            <Grid.Col key={index} span={{ base: 12, xl: index < 3 ? 4 : 6 }}>
              <GrafanaPanel panel={{ ...p, window }} />
            </Grid.Col>
          ))}
        </Grid>
      </Stack>
    </Paper>
  );
}
