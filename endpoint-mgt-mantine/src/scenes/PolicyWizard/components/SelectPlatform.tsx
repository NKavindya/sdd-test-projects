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
  Badge,
  Button,
  Group,
  Paper,
  Radio,
  SimpleGrid,
  Stack,
  Text,
  ThemeIcon,
  Title,
} from "@mantine/core";
import { useTranslation } from "react-i18next";
import PlatformIcon from "../../../components/devices/PlatformIcon";
import DocumentationLink from "../../../components/docs/DocumentationLink";
const platforms = [
  {
    type: "android",
    tags: ["passcode", "restrictions", "apps", "wifi"],
    guide: "android-policies",
    color: "green",
  },
  {
    type: "ios",
    tags: ["passcode", "mail", "certificates", "vpn"],
    guide: "ios-macos-policies",
    color: "gray",
  },
  {
    type: "windows",
    tags: ["bitlocker", "defender", "applocker", "updates"],
    guide: "windows-policies",
    color: "blue",
  },
];
export default function SelectPlatform({
  value,
  change,
  next,
}: {
  value: string;
  change: (platform: string) => void;
  next: () => void;
}) {
  const { t } = useTranslation();
  return (
    <Stack>
      <Text size="sm" c="dimmed">
        {t("policy_platform_intro")}
      </Text>
      <div role="radiogroup" aria-label={t("selectPlatform")}>
        <SimpleGrid cols={{ base: 1, sm: 3 }}>
          {platforms.map(({ type, tags, guide, color }, index) => (
            <Paper
              key={type}
              role="radio"
              aria-label={t(type)}
              aria-checked={value === type}
              tabIndex={value === type || (!value && index === 0) ? 0 : -1}
              onClick={() => change(type)}
              onKeyDown={(event) => {
                if (event.target !== event.currentTarget) return;
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  change(type);
                }
                if (
                  ["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp"].includes(
                    event.key,
                  )
                ) {
                  event.preventDefault();
                  const offset = ["ArrowRight", "ArrowDown"].includes(event.key)
                    ? 1
                    : -1;
                  const next =
                    (index + offset + platforms.length) % platforms.length;
                  change(platforms[next].type);
                  const cards =
                    event.currentTarget.parentElement?.querySelectorAll<HTMLElement>(
                      '[role="radio"]',
                    );
                  cards?.[next]?.focus();
                }
              }}
              p="lg"
              radius="md"
              style={{
                cursor: "pointer",
                border: `1px solid ${value === type ? "#4288BA" : "#ddd"}`,
                background: value === type ? "#f6fbff" : "white",
                display: "flex",
              }}
            >
              <Stack gap="sm" style={{ flex: 1 }}>
                <Group justify="space-between" align="start">
                  <ThemeIcon
                    color={color}
                    variant="light"
                    radius="md"
                    size={44}
                  >
                    <PlatformIcon type={type} size={24} />
                  </ThemeIcon>
                  <Radio.Indicator checked={value === type} />
                </Group>
                <Title order={4}>{t(type)}</Title>
                <Text size="xs" c="dimmed">
                  {t(`policy_platform_${type}_subtitle`)}
                </Text>
                <Text size="sm" style={{ flex: 1 }}>
                  {t(`policy_platform_${type}_description`)}
                </Text>
                <Group gap={6} mt="md">
                  {tags.map((tag) => (
                    <Badge
                      key={tag}
                      color="gray"
                      variant="light"
                      radius="xl"
                      fw={400}
                      tt="none"
                    >
                      {t(`policy_platform_${type}_tag_${tag}`)}
                    </Badge>
                  ))}
                </Group>
                <Text size="sm">
                  <DocumentationLink path={`policies/#${guide}`}>
                    {t(`policy_platform_${type}_doc`)}
                  </DocumentationLink>
                </Text>
              </Stack>
            </Paper>
          ))}
        </SimpleGrid>
      </div>
      <Group
        justify="space-between"
        pt="md"
        style={{ borderTop: "1px solid #eee" }}
      >
        <Text size="sm">
          {value ? t("label_selectedPlatform", { platform: t(value) }) : ""}
        </Text>
        <Button disabled={!value} onClick={next}>
          {t("continue")}
        </Button>
      </Group>
    </Stack>
  );
}
