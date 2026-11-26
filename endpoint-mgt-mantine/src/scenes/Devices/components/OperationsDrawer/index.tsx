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
import { useEffect, useState } from "react";
import {
  Alert,
  Drawer,
  Group,
  Loader,
  SimpleGrid,
  Tabs,
  Text,
} from "@mantine/core";
import { useTranslation } from "react-i18next";
import { useSession } from "../../../../contexts/SessionContext";
import {
  operationMetadata,
  sendDeviceOperation,
} from "../../../../services/api/operations";
import { notifications } from "@mantine/notifications";
import type { Feature } from "../../../../services/api/types";
import {
  buildOperationTarget,
  loadDeviceOperations,
  type Device,
} from "../../../../services/api/devices";
import OperationTile from "../../../../components/operations/OperationTile";
export default function OperationsDrawer({
  devices,
  global,
  onClose,
  selection,
  filters,
  count,
  embedded = false,
}: {
  devices: Device[];
  global: boolean;
  onClose: () => void;
  selection: {
    mode: "All" | "Custom";
    include: string[];
    exclude: string[];
  } | null;
  filters: Record<string, string>;
  count: number;
  embedded?: boolean;
}) {
  const { t } = useTranslation();
  const session = useSession();
  const [type, setType] = useState(devices[0]?.type ?? "android");
  const [catalogue, setCatalogue] = useState<Feature[]>([]);
  const [loading, setLoading] = useState(true);
  const [failure, setFailure] = useState(false);
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setFailure(false);
    loadDeviceOperations(type)
      .then((result) => {
        if (!cancelled) setCatalogue(result);
      })
      .catch(() => {
        if (!cancelled) {
          setFailure(true);
          notifications.show({
            title: t("error"),
            message: t("operationsError"),
            color: "red",
            autoClose: 10000,
          });
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [type, t]);
  const blocked =
    devices.some((device) =>
      ["REMOVED", "DISENROLLMENT_REQUESTED"].includes(
        device.enrolmentInfo.status,
      ),
    ) ||
    (global && !devices.some((device) => device.type === type));
  const body = (
    <>
      {global && (
        <Tabs
          value={type}
          onChange={(value) => {
            if (value) setType(value);
          }}
        >
          <Tabs.List>
            {session.config.deviceTypes.map((platform) => (
              <Tabs.Tab key={platform} value={platform.toLowerCase()}>
                {platform}
              </Tabs.Tab>
            ))}
          </Tabs.List>
        </Tabs>
      )}
      {loading ? (
        <Group justify="center" mt={100}>
          <Loader />
        </Group>
      ) : failure ? (
        <Alert color="red">{t("operationsError")}</Alert>
      ) : !catalogue.length ? (
        <Text c="dimmed" ta="center" mt="xl">
          {t("noOperations")}
        </Text>
      ) : (
        <SimpleGrid cols={3} mt="md">
          {catalogue
            .filter(
              (item) =>
                !item.hidden &&
                (!operationMetadata(item).scope ||
                  session.can(
                    operationMetadata(item).scope!.split(/\s+/).filter(Boolean),
                  )),
            )
            .map((item, index) => (
              <OperationTile
                key={item.code + index}
                feature={item}
                disabled={blocked}
                run={(values) => {
                  void sendDeviceOperation(
                    item,
                    buildOperationTarget(devices, selection, filters, count),
                    type,
                    values,
                  )
                    .then(() =>
                      notifications.show({
                        title: t("done"),
                        message: t("label_operation_triggered"),
                        color: "green",
                        autoClose: 4000,
                      }),
                    )
                    .catch(() =>
                      notifications.show({
                        title: t("error"),
                        message: t("operationsError"),
                        color: "red",
                        autoClose: 10000,
                      }),
                    );
                }}
              />
            ))}
        </SimpleGrid>
      )}
    </>
  );
  return embedded ? (
    body
  ) : (
    <Drawer
      opened
      onClose={onClose}
      closeButtonProps={{ "aria-label": t("close") }}
      title={t("operations")}
      position="right"
      size={360}
    >
      {body}
    </Drawer>
  );
}
