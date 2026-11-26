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
import { useCallback, useState } from "react";
import { useForm } from "@mantine/form";
import { useTranslation } from "react-i18next";
import { useSession } from "../../../contexts/SessionContext";
import { useAsyncResource } from "../../../hooks/useAsyncResource";
import {
  fenceGroups,
  fenceConfiguration,
  saveFence,
} from "../../../services/api/geo";
import {
  eventOptions,
  eventsFromValues,
  type FenceGeometry,
  type FenceBody,
} from "../../../services/geo/types";
import {
  directorySuccess,
  directoryFailure,
} from "../../../components/Directory/feedback";
export function useFenceForm(
  onSaved: () => void,
  existing?: FenceBody,
  fenceId?: number,
) {
  const session = useSession();
  const { t } = useTranslation();
  const groupAllowed = session.can([
    ["gm:admin:groups:view", "gm:groups:view"],
  ]);
  const confAllowed = session.can(["dm:conf:view"]);
  const groups = useAsyncResource(
    useCallback(
      (signal: AbortSignal) =>
        groupAllowed
          ? fenceGroups(signal)
          : Promise.resolve({ list: [], count: 0 }),
      [groupAllowed],
    ),
  );
  const configuration = useAsyncResource(
    useCallback(
      (signal: AbortSignal) =>
        confAllowed
          ? fenceConfiguration(signal)
          : Promise.resolve({ configuration: [] }),
      [confAllowed],
    ),
  );
  const [geometry, setGeometry] = useState<FenceGeometry | undefined>(existing);
  const [geometryError, setGeometryError] = useState(false);
  const [busy, setBusy] = useState(false);
  const form = useForm({
    initialValues: {
      name: existing?.fenceName ?? "",
      description: existing?.description ?? "",
      groups: existing?.groupIds ?? [],
      IN: existing?.eventConfig.find((e) => e.eventLogic === "IN")?.actions[0]
        ? JSON.stringify(
            existing.eventConfig.find((e) => e.eventLogic === "IN")!.actions[0],
          )
        : (null as string | null),
      OUT: existing?.eventConfig.find((e) => e.eventLogic === "OUT")?.actions[0]
        ? JSON.stringify(
            existing.eventConfig.find((e) => e.eventLogic === "OUT")!
              .actions[0],
          )
        : (null as string | null),
      STATIONARY: existing?.eventConfig.find(
        (e) => e.eventLogic === "STATIONARY",
      )?.actions[0]
        ? JSON.stringify(
            existing.eventConfig.find((e) => e.eventLogic === "STATIONARY")!
              .actions[0],
          )
        : (null as string | null),
    },
    validate: {
      name: (v) => (v.trim() ? null : t("geoNameRequired")),
      groups: (v) => (v.length ? null : t("geoGroupsRequired")),
      IN: (_, v) =>
        v.IN || v.OUT || v.STATIONARY ? null : t("geoEventsRequired"),
    },
  });
  const disabled =
    !groupAllowed ||
    !confAllowed ||
    groups.loading ||
    configuration.loading ||
    !!groups.error ||
    !!configuration.error;
  const submit = form.onSubmit(
    async (values) => {
      if (disabled) return;
      setGeometryError(!geometry);
      if (!geometry) return;
      setBusy(true);
      try {
        await saveFence(
          {
            ...geometry,
            fenceName: values.name,
            description: values.description,
            groupIds: values.groups,
            eventConfig: eventsFromValues(values, existing?.eventConfig),
          },
          fenceId,
        );
        directorySuccess(fenceId === undefined ? "geoCreated" : "geoUpdated");
        onSaved();
      } catch (e) {
        directoryFailure(e, "error");
      } finally {
        setBusy(false);
      }
    },
    () => setGeometryError(!geometry),
  );
  return {
    form,
    groups,
    configuration,
    groupAllowed,
    confAllowed,
    disabled,
    busy,
    geometryError,
    geometry,
    setGeometry: (value: FenceGeometry | undefined) => {
      setGeometry(value);
      if (value) setGeometryError(false);
    },
    submit,
    options: (logic: string) =>
      eventOptions(configuration.value?.configuration ?? [], logic),
  };
}
