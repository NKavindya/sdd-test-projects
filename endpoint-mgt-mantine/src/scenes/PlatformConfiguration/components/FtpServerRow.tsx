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
  Checkbox,
  Group,
  PasswordInput,
  TextInput,
} from "@mantine/core";
import { IconCircleMinus } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import type { FtpServer } from "../../../services/platform/ftp";
export interface FtpRow {
  key: number;
  value: FtpServer;
  stored: boolean;
  authorization: boolean;
  original: FtpServer;
}
export default function FtpServerRow({
  row,
  change,
  remove,
  errors,
}: {
  row: FtpRow;
  change: (value: FtpRow) => void;
  remove: () => void;
  errors: Record<string, string>;
}) {
  const { t } = useTranslation();
  return (
    <Group align="start" wrap="nowrap">
      <Group grow align="start" style={{ flex: 1 }}>
        <TextInput
          aria-label={t("pcFtpUrl")}
          placeholder={t("pcFtpUrl")}
          value={row.value.serverurl}
          onChange={(e) =>
            change({
              ...row,
              value: { ...row.value, serverurl: e.currentTarget.value },
            })
          }
          error={errors.serverurl ? t(errors.serverurl) : undefined}
        />
        {row.stored || row.authorization ? (
          <Group grow>
            <TextInput
              aria-label={t("username")}
              placeholder={t("username")}
              value={row.value.username ?? ""}
              onChange={(e) =>
                change({
                  ...row,
                  value: { ...row.value, username: e.currentTarget.value },
                })
              }
              error={errors.username ? t(errors.username) : undefined}
            />
            <PasswordInput
              aria-label={t("password")}
              placeholder={t("password")}
              value={row.value.password ?? ""}
              onChange={(e) =>
                change({
                  ...row,
                  value: { ...row.value, password: e.currentTarget.value },
                })
              }
              error={errors.password ? t(errors.password) : undefined}
            />
          </Group>
        ) : (
          <Checkbox
            label={t("pcFtpAuthorization")}
            onChange={() =>
              change({
                ...row,
                authorization: true,
                value: { ...row.value, username: "", password: "" },
              })
            }
          />
        )}
      </Group>
      <ActionIcon variant="subtle" aria-label={t("remove")} onClick={remove}>
        <IconCircleMinus size={19} />
      </ActionIcon>
    </Group>
  );
}
