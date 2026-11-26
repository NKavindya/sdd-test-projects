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
import { Fragment, useState } from "react";
import {
  ActionIcon,
  Anchor,
  Badge,
  Group,
  Stack,
  Table,
  Text,
} from "@mantine/core";
import { IconEye, IconPencil, IconTrash } from "@tabler/icons-react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import type { FenceRecord } from "../../../services/geo/types";
import ConfirmAction from "../../../components/Directory/ConfirmAction";
import FenceMap from "./FenceMap";
export default function FenceTable({
  rows,
  edit,
  remove,
}: {
  rows: FenceRecord[];
  edit: (fence: FenceRecord) => void;
  remove: (fence: FenceRecord) => Promise<void>;
}) {
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState<number>();
  return (
    <Table.ScrollContainer minWidth={740}>
      <Table>
        <Table.Thead>
          <Table.Tr>
            {[
              "",
              "Fence Name",
              "Description",
              "Groups",
              "Events",
              "Actions",
            ].map((label) => (
              <Table.Th key={label}>{label}</Table.Th>
            ))}
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {rows.map((fence) => (
            <Fragment key={fence.id}>
              <Table.Tr>
                <Table.Td>
                  <ActionIcon
                    variant="subtle"
                    aria-label="View geo fence"
                    onClick={() =>
                      setExpanded(expanded === fence.id ? undefined : fence.id)
                    }
                  >
                    <IconEye size={17} />
                  </ActionIcon>
                </Table.Td>
                <Table.Td>{fence.fenceName}</Table.Td>
                <Table.Td>{fence.description}</Table.Td>
                <Table.Td>
                  <Group>
                    {(fence.groups ?? []).map((group) => (
                      <Anchor
                        component={Link}
                        to={"/groups/" + group.id}
                        key={group.id}
                      >
                        <Badge tt="none">{group.name}</Badge>
                      </Anchor>
                    ))}
                  </Group>
                </Table.Td>
                <Table.Td>
                  <Group>
                    {(fence.eventConfig ?? []).map((event) => (
                      <Badge key={event.id ?? event.eventLogic}>
                        {event.eventLogic}
                      </Badge>
                    ))}
                  </Group>
                </Table.Td>
                <Table.Td>
                  <Group>
                    <ActionIcon
                      variant="subtle"
                      aria-label={t("edit")}
                      onClick={() => edit(fence)}
                    >
                      <IconPencil size={17} />
                    </ActionIcon>
                    <ConfirmAction
                      title="Sure to Delete?"
                      onConfirm={() => remove(fence)}
                    >
                      {(open) => (
                        <ActionIcon
                          color="red"
                          variant="subtle"
                          aria-label={t("delete")}
                          onClick={open}
                        >
                          <IconTrash size={17} />
                        </ActionIcon>
                      )}
                    </ConfirmAction>
                  </Group>
                </Table.Td>
              </Table.Tr>
              {expanded === fence.id && (
                <Table.Tr>
                  <Table.Td colSpan={6}>
                    <Stack>
                      <Text>
                        {fence.fenceShape === "circle"
                          ? `Latitude: ${fence.latitude}, Longitude: ${fence.longitude}, Radius: ${fence.radius}`
                          : ""}
                      </Text>
                      <FenceMap fences={[fence]} height={260} />
                    </Stack>
                  </Table.Td>
                </Table.Tr>
              )}
            </Fragment>
          ))}
        </Table.Tbody>
      </Table>
    </Table.ScrollContainer>
  );
}
