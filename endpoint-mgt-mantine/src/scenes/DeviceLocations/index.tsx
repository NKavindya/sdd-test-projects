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
import { Alert, Button, Group, Paper } from "@mantine/core";
import { useTranslation } from "react-i18next";
import { useSession } from "../../contexts/SessionContext";
import { Permission } from "../../components/feedback";
import PageHeader from "../../components/PageHeader";
import type { FenceRecord } from "../../services/geo/types";
import { listFences } from "../../services/api/geo";
import { directoryFailure } from "../../components/Directory/feedback";
import ConnectivityMenu from "./components/ConnectivityMenu";
import LocationMap from "./components/LocationMap";
export default function DeviceLocations() {
  return useSession().can(["dm:geo:an:view"]) ? <Content /> : <Permission />;
}
function Content() {
  const session = useSession();
  const { t } = useTranslation();
  const [overlay, setOverlay] = useState(false);
  const [fences, setFences] = useState<FenceRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const allowed = session.can(["dm:geo:geo-fence:manage"]);
  const toggle = async () => {
    setOverlay(!overlay);
    if (overlay || !allowed) return;
    setLoading(true);
    try {
      const response = await listFences();
      setFences(Array.isArray(response.data) ? response.data : []);
    } catch (e) {
      directoryFailure(e, "geoLoadError");
    } finally {
      setLoading(false);
    }
  };
  return (
    <>
      <PageHeader
        title={t("deviceLocations")}
        description={t("geoLocationsDescription")}
        actions={
          <Group>
            <ConnectivityMenu />
            <Button
              variant="default"
              loading={loading}
              onClick={() => void toggle()}
            >
              {t(overlay ? "geoRemoveFences" : "geoViewFences")}
            </Button>
          </Group>
        }
      />
      <Paper p="xl">
        {!allowed && (
          <Alert color="yellow" mb="sm">
            {t("geoOverlayPermission")}
          </Alert>
        )}
        <LocationMap fences={overlay && allowed ? fences : undefined} />
      </Paper>
    </>
  );
}
