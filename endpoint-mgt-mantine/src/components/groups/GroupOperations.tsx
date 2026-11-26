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
import {
  Alert,
  Drawer,
  Group,
  Loader,
  SimpleGrid,
  Stack,
  Tabs,
  Text,
} from "@mantine/core";
import { useTranslation } from "react-i18next";
import { useSession } from "../../contexts/SessionContext";
import { getFeatures } from "../../services/session";
import { useAsyncResource } from "../../hooks/useAsyncResource";
import { groupDeviceTypes } from "../../services/api/groups";
import {
  operationMetadata,
  sendOperation,
} from "../../services/api/operations";
import { directoryFailure } from "../Directory/feedback";
import { notifications } from "@mantine/notifications";
import OperationTile from "../operations/OperationTile";
export default function GroupOperations({
  groupIds,
  onClose,
}: {
  groupIds: string[];
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const session = useSession();
  const [type, setType] = useState("android");
  const ids = groupIds.join(",");
  const allowed = session.can(["gm:devices-types:view"]);
  const eligibility = useAsyncResource(
    useCallback(
      (signal: AbortSignal) =>
        allowed
          ? groupDeviceTypes(ids.split(","), signal)
          : Promise.resolve(null),
      [allowed, ids],
    ),
  );
  const resource = useAsyncResource(
    useCallback(() => getFeatures(type), [type]),
  );
  const eligible =
    !!eligibility.value?.[
      type === "ios"
        ? "hasIos"
        : type === "windows"
          ? "hasWindows"
          : "hasAndroid"
    ];
  useEffect(() => {
    const error = resource.error ?? eligibility.error;
    if (error) directoryFailure(error, "operationsError");
  }, [resource.error, eligibility.error]);
  const platform =
    type === "ios" ? "iOS" : type === "windows" ? "Windows" : "Android";
  const features = (resource.value ?? []).filter((feature) => {
    const scope = operationMetadata(feature).scope;
    return (
      !feature.hidden &&
      (!scope || session.can(scope.split(/\s+/).filter(Boolean)))
    );
  });
  return (
    <Drawer
      opened
      onClose={onClose}
      closeButtonProps={{ "aria-label": t("close") }}
      title={t("operations")}
      position="right"
      size={380}
    >
      <Tabs value={type} onChange={(value) => setType(value ?? "android")}>
        <Tabs.List>
          {[
            ["android", "Android"],
            ["ios", "iOS"],
            ["windows", "Windows"],
          ].map(([value, label]) => (
            <Tabs.Tab key={value} value={value}>
              {label}
            </Tabs.Tab>
          ))}
        </Tabs.List>
      </Tabs>
      <Stack mt="md">
        {!eligible && (
          <Alert color="yellow">
            {t("groupPlatformRequired", { platform })}
          </Alert>
        )}
        {resource.loading || eligibility.loading ? (
          <Group justify="center">
            <Loader />
          </Group>
        ) : !features.length ? (
          <Text c="dimmed">{t("noOperations")}</Text>
        ) : (
          <SimpleGrid cols={3}>
            {features.map((feature, index) => (
              <OperationTile
                key={feature.code + index}
                feature={feature}
                disabled={!eligible}
                run={(values) => {
                  void sendOperation(
                    feature,
                    { identifiers: groupIds },
                    "group",
                    values,
                  )
                    .then(() =>
                      notifications.show({
                        title: t("done"),
                        message: t("operationTriggered"),
                        color: "green",
                        autoClose: 4000,
                      }),
                    )
                    .catch((error) =>
                      directoryFailure(error, "operationsError"),
                    );
                }}
              />
            ))}
          </SimpleGrid>
        )}
      </Stack>
    </Drawer>
  );
}
