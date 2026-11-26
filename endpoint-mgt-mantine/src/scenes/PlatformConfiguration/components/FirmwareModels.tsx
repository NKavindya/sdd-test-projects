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
import {
  Button,
  Group,
  Loader,
  SegmentedControl,
  Stack,
  Table,
  Text,
} from "@mantine/core";
import { useTranslation } from "react-i18next";
import { useFirmwareModels } from "../hooks/useFirmwareModels";
import FirmwareModelForm from "./FirmwareModelForm";
export default function FirmwareModels() {
  const { t } = useTranslation();
  const flow = useFirmwareModels();
  // Bind only the scene-defined fields from the array observed on the live backend.
  // Unknown envelopes remain an explicit GAP-31 surface.
  const value = flow.resource.value;
  const models =
    Array.isArray(value) &&
    value.every(
      (row) =>
        row &&
        typeof row === "object" &&
        typeof row.firmwareModelName === "string" &&
        typeof row.description === "string",
    )
      ? (value as { firmwareModelName: string; description: string }[])
      : null;
  return (
    <Stack>
      <SegmentedControl
        value={flow.platform}
        onChange={flow.setPlatform}
        data={[
          { value: "ANDROID", label: "Android" },
          { value: "WINDOWS", label: "Windows" },
          { value: "IOS", label: "iOS" },
        ]}
      />
      <Text size="sm">{t("fmDescription")}</Text>
      <Group justify="end">
        <Button onClick={() => flow.setOpened(true)}>{t("fmCreate")}</Button>
      </Group>
      {flow.resource.loading ? (
        <Loader mx="auto" />
      ) : (
        <>
          <Table withTableBorder withColumnBorders>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>{t("name")}</Table.Th>
                <Table.Th>{t("description")}</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {models?.length ? (
                models.map((model, index) => (
                  <Table.Tr key={index}>
                    <Table.Td>{model.firmwareModelName}</Table.Td>
                    <Table.Td>{model.description}</Table.Td>
                  </Table.Tr>
                ))
              ) : (
                <Table.Tr>
                  <Table.Td colSpan={2}>
                    {models ? <Text ta="center">{t("noData")}</Text> : null}
                  </Table.Td>
                </Table.Tr>
              )}
            </Table.Tbody>
          </Table>
        </>
      )}
      <FirmwareModelForm flow={flow} />
    </Stack>
  );
}
