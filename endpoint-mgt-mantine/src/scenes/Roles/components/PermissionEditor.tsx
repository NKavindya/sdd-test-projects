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
  ActionIcon,
  Box,
  Button,
  Checkbox,
  Group,
  Loader,
  ScrollArea,
  Stack,
} from "@mantine/core";
import { IconChevronDown, IconChevronRight } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { useAsyncResource } from "../../../hooks/useAsyncResource";
import { getRolePermissions, updateRole } from "../../../services/api/roles";
import {
  splitStore,
  type PermissionNode,
} from "../../../services/directory/types";
import {
  normalizePermissions,
  permissionNodes,
  removedPermissions,
  togglePermission,
} from "../../../services/directory/permissions";
import {
  directoryFailure,
  directorySuccess,
} from "../../../components/Directory/feedback";
export default function PermissionEditor({
  name,
  creating = false,
  removed,
  onRemoved,
  onSaved,
  onCancel,
}: {
  name: string;
  creating?: boolean;
  removed: string[];
  onRemoved: (next: string[]) => void;
  onSaved: () => void;
  onCancel: () => void;
}) {
  const { t } = useTranslation();
  const load = useCallback(
    (signal: AbortSignal) => getRolePermissions(name, signal),
    [name],
  );
  const resource = useAsyncResource(load);
  const [checked, setChecked] = useState<string[]>([]);
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [warning, setWarning] = useState(true);
  const nodes = resource.value?.nodeList;
  useEffect(() => {
    if (nodes)
      setChecked(
        creating
          ? []
          : normalizePermissions(
              nodes,
              permissionNodes(nodes)
                .filter((n) => n.isSelected)
                .map((n) => n.resourcePath),
            ),
      );
  }, [nodes, creating]);
  useEffect(() => {
    if (resource.error)
      directoryFailure(resource.error, "rolePermissionsLoadError");
  }, [resource.error]);
  useEffect(() => setCollapsed(new Set()), [nodes]);
  const toggle = (path: string, value: boolean) => {
    if (!nodes) return;
    const next = togglePermission(nodes, checked, path, value);
    if (!creating) onRemoved(removedPermissions(checked, next, removed));
    setChecked(next);
  };
  const tree = (items: PermissionNode[]) =>
    items.map((node) => {
      const children = node.nodeList ?? [];
      const any = permissionNodes(children).some((n) =>
        checked.includes(n.resourcePath),
      );
      return (
        <Stack key={node.resourcePath} gap={8}>
          <Group gap={4} wrap="nowrap">
            {children.length > 0 ? (
              <ActionIcon
                variant="subtle"
                size="sm"
                aria-label={
                  t(
                    collapsed.has(node.resourcePath)
                      ? "expandMenu"
                      : "collapseMenu",
                  ) +
                  " " +
                  node.displayName
                }
                aria-expanded={!collapsed.has(node.resourcePath)}
                onClick={() =>
                  setCollapsed((old) => {
                    const next = new Set(old);
                    if (next.has(node.resourcePath))
                      next.delete(node.resourcePath);
                    else next.add(node.resourcePath);
                    return next;
                  })
                }
              >
                {collapsed.has(node.resourcePath) ? (
                  <IconChevronRight size={15} />
                ) : (
                  <IconChevronDown size={15} />
                )}
              </ActionIcon>
            ) : (
              <Box w={22} />
            )}
            <Checkbox
              label={t(node.displayName.replace(/-/g, "_"), {
                defaultValue: node.displayName,
              })}
              checked={checked.includes(node.resourcePath)}
              indeterminate={!checked.includes(node.resourcePath) && any}
              onChange={(e) =>
                toggle(node.resourcePath, e.currentTarget.checked)
              }
            />
          </Group>
          {children.length > 0 && !collapsed.has(node.resourcePath) && (
            <Stack gap={8} pl={24}>
              {tree(children)}
            </Stack>
          )}
        </Stack>
      );
    });
  const { domain, username } = splitStore(name);
  return (
    <Stack>
      {!creating && warning && (
        <Alert color="yellow" withCloseButton onClose={() => setWarning(false)}>
          {t("rolePermissionsWarning")}
        </Alert>
      )}
      {!nodes ? (
        <Group justify="center" p="xl">
          <Loader aria-label={t("loading")} />
        </Group>
      ) : (
        <ScrollArea.Autosize mah={creating ? undefined : 500}>
          <Stack gap={8} role="group" aria-label={t("assignPermissions")}>
            {tree(nodes)}
          </Stack>
        </ScrollArea.Autosize>
      )}
      <Group justify="end">
        {!creating && (
          <Button variant="default" onClick={onCancel}>
            {t("cancel")}
          </Button>
        )}
        <Button
          loading={busy}
          disabled={!nodes}
          onClick={async () => {
            setBusy(true);
            try {
              await updateRole(name, {
                roleName: domain + "/" + username,
                permissions: checked,
                removedPermissions: creating ? [] : removed,
              });
              directorySuccess("rolePermissionsUpdated");
              onRemoved([]);
              onSaved();
            } catch (e) {
              directoryFailure(e, "rolePermissionsSaveError");
            } finally {
              setBusy(false);
            }
          }}
        >
          {t("assign")}
        </Button>
      </Group>
    </Stack>
  );
}
