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
import { Group, Pagination, Select, Text } from "@mantine/core";
import { useTranslation } from "react-i18next";
export default function Pager({
  page,
  size,
  total,
  loading,
  kind,
  onChange,
}: {
  page: number;
  size: number;
  total: number;
  loading: boolean;
  kind: string;
  onChange: (page: number, size: number) => void;
}) {
  const { t } = useTranslation();
  return (
    <Group justify="space-between" mt="md">
      <Text size="xs">
        {t("directoryRange", {
          from: total ? (page - 1) * size + 1 : 0,
          to: Math.min(page * size, total),
          total,
          kind: t(kind).toLowerCase(),
        })}
      </Text>
      <Group>
        <Select
          w={85}
          aria-label={t("pageSize")}
          data={["10", "20", "50", "100"]}
          value={String(size)}
          disabled={loading}
          onChange={(v) => onChange(1, Number(v))}
        />
        <Pagination
          total={Math.max(1, Math.ceil(total / size))}
          value={page}
          disabled={loading}
          onChange={(p) => onChange(p, size)}
        />
      </Group>
    </Group>
  );
}
