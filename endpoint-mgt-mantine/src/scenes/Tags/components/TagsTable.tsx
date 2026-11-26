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
  ActionIcon,
  Alert,
  Anchor,
  Group,
  LoadingOverlay,
  Paper,
  Table,
  Tooltip,
} from "@mantine/core";
import { IconPencil, IconTrash } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import Pager from "../../../components/Directory/Pager";
import ConfirmAction from "../../../components/Directory/ConfirmAction";
import {
  directoryFailure,
  directorySuccess,
} from "../../../components/Directory/feedback";
import { deleteTag } from "../../../services/api/tags";
import type { useTagsList } from "../hooks/useTagsList";
export default function TagsTable({
  flow,
}: {
  flow: ReturnType<typeof useTagsList>;
}) {
  const { t } = useTranslation();
  const {
    session,
    page,
    setPage,
    size,
    setSize,
    setEdit,
    editDrafts,
    setDevices,
    resource,
    reload,
    filtered,
    rows,
    manage,
  } = flow;
  return (
    <Paper withBorder p="sm" pos="relative">
      <LoadingOverlay visible={resource.loading} />
      {!session.can(["tm:tags:create"]) && (
        <Alert color="yellow" mb="md">
          {t("tagsManageRestricted")}
        </Alert>
      )}
      <Table verticalSpacing="md">
        <Table.Thead>
          <Table.Tr>
            <Table.Th w="25%">{t("name")}</Table.Th>
            <Table.Th w="50%">{t("description")}</Table.Th>
            {manage && <Table.Th>{t("actions")}</Table.Th>}
            <Table.Th />
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {rows.map((tag) => (
            <Table.Tr key={tag.id}>
              <Table.Td>{tag.name}</Table.Td>
              <Table.Td>{tag.description}</Table.Td>
              {manage && (
                <Table.Td>
                  <Group gap="xs">
                    <Tooltip label={t("editTags")}>
                      <ActionIcon
                        variant="subtle"
                        aria-label={t("editTags")}
                        onClick={() =>
                          setEdit(editDrafts.current.get(tag.id) ?? tag)
                        }
                      >
                        <IconPencil size={16} />
                      </ActionIcon>
                    </Tooltip>
                    {session.can(["tm:tags:delete"]) && (
                      <ConfirmAction
                        onConfirm={async () => {
                          try {
                            await deleteTag(tag.id);
                            directorySuccess("tagDeleted");
                          } catch (e) {
                            directoryFailure(e, "tagDeleteError");
                          } finally {
                            reload();
                          }
                        }}
                      >
                        {(open) => (
                          <Tooltip label={t("removeTag")}>
                            <ActionIcon
                              variant="subtle"
                              color="red"
                              aria-label={t("removeTag")}
                              onClick={open}
                            >
                              <IconTrash size={16} />
                            </ActionIcon>
                          </Tooltip>
                        )}
                      </ConfirmAction>
                    )}
                  </Group>
                </Table.Td>
              )}
              <Table.Td>
                <Anchor
                  component="button"
                  size="sm"
                  onClick={() => setDevices(tag)}
                >
                  {t("devices")}
                </Anchor>
              </Table.Td>
            </Table.Tr>
          ))}
          {!rows.length && !resource.loading && (
            <Table.Tr>
              <Table.Td colSpan={4}>{t("noData")}</Table.Td>
            </Table.Tr>
          )}
        </Table.Tbody>
      </Table>
      <Pager
        page={page}
        size={size}
        total={filtered.length}
        loading={resource.loading}
        kind="tags"
        onChange={(p, s) => {
          setPage(p);
          setSize(s);
        }}
      />
    </Paper>
  );
}
