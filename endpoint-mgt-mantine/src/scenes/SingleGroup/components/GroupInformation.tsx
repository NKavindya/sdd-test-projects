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
  Accordion,
  ActionIcon,
  Anchor,
  Button,
  Grid,
  Group,
  Paper,
  Stack,
  Text,
  Tooltip,
} from "@mantine/core";
import { IconPencil } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { useSession } from "../../../contexts/SessionContext";
import type { DeviceGroup } from "../../../services/groups/types";
import { defaultGroup, stripGroupMarkup } from "../../../services/groups/types";
import { updateGroup } from "../../../services/api/groups";
import {
  directoryFailure,
  directorySuccess,
} from "../../../components/Directory/feedback";
import GroupActions, {
  type GroupAction,
} from "../../../components/groups/GroupActions";
import RichGroupEditor from "../../../components/groups/RichGroupEditor";
export default function GroupInformation({
  group,
  roles,
  onAction,
  onReload,
  onDeleted,
}: {
  group: DeviceGroup;
  roles: string[];
  onAction: (action: GroupAction, group: DeviceGroup) => void;
  onReload: () => void;
  onDeleted: () => void;
}) {
  const { t } = useTranslation();
  const session = useSession();
  const [name, setName] = useState(group.name);
  const [description, setDescription] = useState(group.description ?? "");
  const [editor, setEditor] = useState<"name" | "description">();
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    setName(group.name);
    setDescription(group.description ?? "");
  }, [group.name, group.description]);
  const canEdit =
    !defaultGroup(group.name) && session.can(["gm:groups:update"]);
  const save = async () => {
    setEditor(undefined);
    setBusy(true);
    try {
      await updateGroup(group.id, {
        ...group,
        name: stripGroupMarkup(name),
        description: stripGroupMarkup(description),
      });
      directorySuccess("groupUpdated");
      onReload();
    } catch (e) {
      directoryFailure(e, "groupUpdateError");
    } finally {
      setBusy(false);
    }
  };
  const card = (label: string, body: React.ReactNode) => (
    <Paper withBorder p="lg" mih={100}>
      <Stack gap="sm">
        <Group gap="xs">
          <Text fw={600}>{t(label)}</Text>
          {canEdit && ["groupName", "groupDescription"].includes(label) && (
            <Tooltip
              label={t(
                label === "groupName"
                  ? "editGroupName"
                  : "editGroupDescription",
              )}
            >
              <ActionIcon
                variant="subtle"
                aria-label={t(
                  label === "groupName"
                    ? "editGroupName"
                    : "editGroupDescription",
                )}
                disabled={busy}
                onClick={() =>
                  setEditor(label === "groupName" ? "name" : "description")
                }
              >
                <IconPencil size={16} />
              </ActionIcon>
            </Tooltip>
          )}
        </Group>
        {body}
      </Stack>
    </Paper>
  );
  return (
    <Accordion defaultValue="information" variant="filled">
      <Accordion.Item value="information">
        <Accordion.Control>{t("groupInformation")}</Accordion.Control>
        <Accordion.Panel>
          <Grid gap="md">
            <Grid.Col span={6}>
              <Stack>
                {card("groupOwner", <Text size="sm">{group.owner}</Text>)}
                {card(
                  "groupName",
                  editor === "name" ? (
                    <>
                      <RichGroupEditor
                        value={name}
                        label={t("groupName")}
                        onChange={setName}
                      />
                      <Group>
                        <Button
                          variant="default"
                          size="xs"
                          onClick={() => setEditor(undefined)}
                        >
                          {t("cancel")}
                        </Button>
                        <Button size="xs" onClick={() => void save()}>
                          {t("save")}
                        </Button>
                      </Group>
                    </>
                  ) : (
                    <Text>{stripGroupMarkup(group.name)}</Text>
                  ),
                )}
                {card(
                  "groupDescription",
                  editor === "description" ? (
                    <>
                      <RichGroupEditor
                        value={description}
                        label={t("groupDescription")}
                        onChange={setDescription}
                      />
                      <Group>
                        <Button
                          variant="default"
                          size="xs"
                          onClick={() => setEditor(undefined)}
                        >
                          {t("cancel")}
                        </Button>
                        <Button size="xs" onClick={() => void save()}>
                          {t("save")}
                        </Button>
                      </Group>
                    </>
                  ) : (
                    <Text>{stripGroupMarkup(group.description ?? "")}</Text>
                  ),
                )}
              </Stack>
            </Grid.Col>
            <Grid.Col span={6}>
              <Stack>
                {card(
                  "actions",
                  <Group>
                    <GroupActions
                      group={group}
                      edit={false}
                      related={false}
                      onAction={onAction}
                      onReload={onReload}
                      onDeleted={onDeleted}
                    />
                    {session.can(["gm:devices:view"]) && (
                      <Anchor
                        component="button"
                        size="sm"
                        onClick={() => onAction("devices", group)}
                      >
                        {t("devices")}
                      </Anchor>
                    )}
                  </Group>,
                )}
                {card("assignedRoles", <Text>{roles.join(" ")}</Text>)}
                {card("changeGroupLevel", null)}
              </Stack>
            </Grid.Col>
          </Grid>
        </Accordion.Panel>
      </Accordion.Item>
    </Accordion>
  );
}
