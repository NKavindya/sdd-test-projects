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
import { Anchor, Box, Grid } from "@mantine/core";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { useSession } from "../../contexts/SessionContext";
import { ConfigurationError, Permission } from "../feedback";
import {
  grafanaPanelUrl,
  type PanelSpec,
} from "../../services/analytics/panels";
export default function GrafanaPanel({
  panel,
  title,
}: {
  panel: PanelSpec;
  title?: string;
}) {
  const session = useSession();
  const { i18n, t } = useTranslation();
  const [language] = useState(i18n.language);
  let src = "";
  let configurationError = false;
  try {
    src = grafanaPanelUrl(session.config, location.origin, panel, language);
  } catch {
    configurationError = true;
  }
  return (
    <Box>
      <Box
        style={{
          border: "1px solid #eee",
          borderRadius: 5,
          overflow: "hidden",
        }}
        h={panel.height ?? 300}
      >
        {!session.can(["grafana:api:view"]) ? (
          <Permission />
        ) : configurationError ? (
          <ConfigurationError />
        ) : (
          <iframe
            title={
              title ?? panel.group + " " + panel.panelKey + " panel " + panel.id
            }
            src={src}
            width="100%"
            height={panel.height ?? 300}
            style={{ border: 0, display: "block" }}
          />
        )}
      </Box>
      {panel.link && (
        <Anchor
          component={Link}
          to={panel.link}
          target="_blank"
          rel="noopener noreferrer"
        >
          {t("analyticsMoreDetails")}
        </Anchor>
      )}
    </Box>
  );
}
export function PanelGrid({ panels }: { panels: PanelSpec[] }) {
  return (
    <Grid>
      {panels.map((panel, index) => (
        <Grid.Col
          key={panel.group + panel.panelKey + index}
          span={{ base: 12, xl: panel.full ? 12 : 6 }}
        >
          <GrafanaPanel panel={panel} />
        </Grid.Col>
      ))}
    </Grid>
  );
}
