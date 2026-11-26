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
import { useCallback, useEffect, useState } from "react";
import { Button, Group, Loader, Stack } from "@mantine/core";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useSession } from "../../contexts/SessionContext";
import { Permission } from "../feedback";
import { useAsyncResource } from "../../hooks/useAsyncResource";
import { groupHierarchy } from "../../services/api/groups";
import { directoryFailure } from "../Directory/feedback";
import GroupTree from "./GroupTree";
export default function HierarchyBrowser() {
  const { t } = useTranslation();
  const session = useSession();
  const navigate = useNavigate();
  const admin = session.can(["gm:admin:groups:view"]);
  const permitted = session.can([["gm:admin:groups:view", "gm:groups:view"]]);
  const load = useCallback(
    (signal: AbortSignal) => groupHierarchy(admin, "tree", signal),
    [admin],
  );
  const resource = useAsyncResource(load);
  const [selected, setSelected] = useState<number>();
  useEffect(() => {
    if (resource.error) directoryFailure(resource.error, "groupsLoadError");
  }, [resource.error]);
  if (!permitted || resource.forbidden) return <Permission />;
  return resource.loading ? (
    <Loader aria-label={t("loading")} />
  ) : (
    <Stack>
      <GroupTree
        groups={resource.value?.list ?? []}
        selected={selected}
        onSelect={setSelected}
      />
      <Group justify="end" mt="lg">
        <Button
          disabled={selected === undefined}
          onClick={() => navigate("/groups/" + selected)}
        >
          {t("goToGroup")}
        </Button>
      </Group>
    </Stack>
  );
}
