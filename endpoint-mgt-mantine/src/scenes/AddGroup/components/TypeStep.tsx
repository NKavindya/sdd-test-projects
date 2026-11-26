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
  Divider,
  Group,
  Loader,
  Radio,
  Stack,
  Text,
} from "@mantine/core";
import { useTranslation } from "react-i18next";
import type { DeviceGroup } from "../../../services/groups/types";
import GroupTree from "../../../components/groups/GroupTree";
export default function TypeStep({
  type,
  onType,
  parent,
  onParent,
  groups,
  loading,
  onContinue,
}: {
  type: string;
  onType: (value: string) => void;
  parent?: number;
  onParent: (id: number | undefined) => void;
  groups: DeviceGroup[];
  loading: boolean;
  onContinue: () => void;
}) {
  const { t } = useTranslation();
  return (
    <Stack>
      <Radio.Group
        value={type}
        onChange={(v) => {
          onType(v);
          if (v === "top") onParent(undefined);
        }}
      >
        <Group>
          <Radio value="top" label={t("topLevelGroup")} />
          <Radio value="nested" label={t("hierarchicalGroup")} />
        </Group>
      </Radio.Group>
      <Divider />
      <Text size="sm">{t("groupTypeIntro")}</Text>
      {type === "nested" &&
        (loading ? (
          <Loader />
        ) : (
          <GroupTree
            groups={groups}
            selected={parent}
            onSelect={onParent}
            expanded
          />
        ))}
      <Group justify="end">
        <Button
          disabled={type === "nested" && parent === undefined}
          onClick={onContinue}
        >
          {t("continue")}
        </Button>
      </Group>
    </Stack>
  );
}
