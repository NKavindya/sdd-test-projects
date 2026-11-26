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
import { useState } from "react";
import {
  ActionIcon,
  Badge,
  Button,
  Card,
  Group,
  Modal,
  SimpleGrid,
  Stack,
  Text,
} from "@mantine/core";
import { IconPencil, IconPlus, IconTrash } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { useReportCatalogue } from "../hooks/useReportCatalogue";
import type { ReportCategory } from "../../../services/platform/reportCatalogue";
import ReportCategoryIcon from "../../../components/ReportCategoryIcon";
import ConfirmAction from "../../../components/Directory/ConfirmAction";
import ReportCategoryForm from "./ReportCategoryForm";
export default function ReportCategories() {
  const { t } = useTranslation();
  const flow = useReportCatalogue("rcLoadError");
  const [edit, setEdit] = useState<ReportCategory | null>();
  const [blocked, setBlocked] = useState<ReportCategory>();
  return (
    <>
      <SimpleGrid cols={{ base: 1, lg: 2, xl: 3 }}>
        <Card
          withBorder
          component="button"
          style={{ borderStyle: "dashed" }}
          onClick={() => setEdit(null)}
        >
          <Stack align="center" p="lg">
            <IconPlus />
            <Text fw={600}>{t("rcAdd")}</Text>
          </Stack>
        </Card>
        {flow.categories.map((c) => (
          <Card withBorder key={c.name}>
            <Stack>
              <ReportCategoryIcon value={c.icon} name={c.name} />
              <Group>
                <Text fw={600}>{c.name}</Text>
                {c.name === "Default" && <Badge>{t("rcSystem")}</Badge>}
              </Group>
              <Text size="sm">{c.description}</Text>
              {c.name !== "Default" && (
                <Group justify="end">
                  <ActionIcon
                    aria-label={t("edit")}
                    variant="subtle"
                    onClick={() => setEdit(c)}
                  >
                    <IconPencil size={16} />
                  </ActionIcon>
                  {c.reports.length ? (
                    <ActionIcon
                      aria-label={t("delete")}
                      variant="subtle"
                      color="gray"
                      onClick={() => setBlocked(c)}
                    >
                      <IconTrash size={16} />
                    </ActionIcon>
                  ) : (
                    <ConfirmAction
                      title={t("delete")}
                      confirmLabel={t("delete")}
                      onConfirm={async () => {
                        await flow.mutate(
                          (current) =>
                            current
                              .filter((x) => x.name !== c.name)
                              .map(({ name, description, icon, reports }) => ({
                                name,
                                description,
                                icon,
                                reports,
                              })),
                          "rcSaved",
                          "rcSaveError",
                        );
                      }}
                    >
                      {(open) => (
                        <ActionIcon
                          aria-label={t("delete")}
                          variant="subtle"
                          color="red"
                          onClick={open}
                        >
                          <IconTrash size={16} />
                        </ActionIcon>
                      )}
                    </ConfirmAction>
                  )}
                </Group>
              )}
            </Stack>
          </Card>
        ))}
      </SimpleGrid>
      {edit !== undefined && (
        <ReportCategoryForm
          flow={flow}
          category={edit ?? undefined}
          onClose={() => setEdit(undefined)}
        />
      )}
      <Modal
        opened={!!blocked}
        onClose={() => setBlocked(undefined)}
        title={t("rcBlockedTitle", { name: blocked?.name })}
      >
        <Text>
          {t("rcBlocked", {
            name: blocked?.name,
            count: blocked?.reports.length,
          })}
        </Text>
        <Button mt="md" onClick={() => setBlocked(undefined)}>
          {t("ok")}
        </Button>
      </Modal>
    </>
  );
}
