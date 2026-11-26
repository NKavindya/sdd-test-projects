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
import type { ReactNode } from "react";
import {
  Alert,
  ActionIcon,
  Anchor,
  Divider,
  Group,
  Stack,
  Text,
  Title,
  Tooltip,
} from "@mantine/core";
import {
  IconHelpCircle,
  IconAlertTriangle,
  IconInfoCircle,
  IconCircleX,
} from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import {
  widgetType,
  type PolicyItem,
} from "../../../../services/policies/types";
import { resolveDocumentation } from "../../../../components/docs/resolveDocumentation";
import { useSession } from "../../../../contexts/SessionContext";
export default function WidgetChrome({
  item,
  children,
  text = false,
}: {
  item: PolicyItem;
  children: ReactNode;
  text?: boolean;
}) {
  const { t } = useTranslation();
  const { branding, config } = useSession();
  const link = item.docLink
    ? resolveDocumentation(
        item.docLink,
        branding.docUrl,
        config.documents,
        location.origin,
      )
    : undefined;
  return (
    <Stack gap="xs">
      {!text && item.divider && <Divider label={t(item.divider)} />}{" "}
      {item.subTitle && <Title order={4}>{t(item.subTitle)}</Title>}
      {item.notifications?.map((notice) => (
        <Alert
          icon={
            notice.type === "error" ? (
              <IconCircleX size={18} />
            ) : notice.type === "warning" ? (
              <IconAlertTriangle size={18} />
            ) : (
              <IconInfoCircle size={18} />
            )
          }
          key={notice.value}
          color={
            notice.type === "error"
              ? "red"
              : notice.type === "warning"
                ? "yellow"
                : "blue"
          }
        >
          {t(notice.value)}
        </Alert>
      ))}
      {(item.label || item.name) &&
        !["checkbox", "table"].includes(widgetType(item) ?? "") && (
          <Group justify="space-between">
            <Group gap="xs">
              {text ? (
                <Title order={3}>
                  {t(item.label ?? item.name ?? item.key)}
                </Title>
              ) : (
                <Text fw={500}>
                  {t(item.label ?? item.name ?? item.key)}
                  {item.isRequired || item.isNoneEmptyTable ? (
                    <Text component="span" c="red">
                      {" "}
                      *
                    </Text>
                  ) : null}
                </Text>
              )}
              {item.tooltip && (
                <Tooltip
                  label={t(item.tooltip)}
                  multiline
                  maw={400}
                  events={{ hover: true, focus: true, touch: false }}
                >
                  <ActionIcon
                    aria-label={t(item.tooltip)}
                    variant="subtle"
                    size="sm"
                  >
                    <IconHelpCircle size={16} />
                  </ActionIcon>
                </Tooltip>
              )}
            </Group>
            {link && (
              <Anchor
                href={link}
                target="_blank"
                rel="noopener noreferrer"
                size="sm"
              >
                {t("seeMoreDetails")}
              </Anchor>
            )}
          </Group>
        )}
      {children}
    </Stack>
  );
}
