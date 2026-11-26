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
import { useState, useEffect } from "react";
import { Button, Group, Stack } from "@mantine/core";
import { useTranslation } from "react-i18next";
import {
  readFtpServers,
  mergeFtpServers,
  type FtpServer,
} from "../../../services/platform/ftp";
import type { ConfigurationEntry } from "../../../services/platform/configuration";
import FtpServerRow, { type FtpRow } from "./FtpServerRow";
import { directoryFailure } from "../../../components/Directory/feedback";
export default function FtpConfiguration({
  entries,
  busy,
  save,
}: {
  entries: ConfigurationEntry[];
  busy: boolean;
  save: (
    values: ConfigurationEntry[],
    successKey: string,
    errorKey: string,
  ) => Promise<boolean>;
}) {
  const { t } = useTranslation();
  const [rows, setRows] = useState<FtpRow[]>(() =>
    readFtpServers(entries).map((value, index) => ({
      key: index,
      value,
      original: value,
      stored: true,
      authorization: true,
    })),
  );
  const [deleted, setDeleted] = useState<FtpServer[]>([]);
  const [changed, setChanged] = useState(false);
  const [everAdded, setEverAdded] = useState(false);
  const [errors, setErrors] = useState<Record<number, Record<string, string>>>(
    {},
  );
  useEffect(() => {
    readFtpServers(entries, () =>
      directoryFailure(undefined, "pcSomethingWrong"),
    );
  }, [entries]);
  const submit = async () => {
    const next: typeof errors = {};
    for (const row of rows) {
      if (row.stored) continue;
      const invalid: Record<string, string> = {};
      if (!row.value.serverurl.trim()) invalid.serverurl = "pcMissingServerUrl";
      if (row.authorization) {
        if (!row.value.username?.trim()) invalid.username = "pcMissingUsername";
        if (!row.value.password) invalid.password = "pcMissingPassword";
      }
      if (Object.keys(invalid).length) next[row.key] = invalid;
    }
    setErrors(next);
    if (Object.keys(next).length) return;
    const saved = await save(
      mergeFtpServers(
        entries,
        rows.map((row) => row.value),
        deleted,
        rows
          .filter(
            (row) =>
              row.stored && row.value.serverurl !== row.original.serverurl,
          )
          .map((row) => row.original),
      ),
      "pcFtpSaved",
      "pcFtpSaveError",
    );
    if (saved) {
      setChanged(false);
      setDeleted([]);
    }
  };
  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
    >
      <Stack maw={680} mx="auto">
        {rows.map((row) => (
          <FtpServerRow
            key={row.key}
            row={row}
            errors={errors[row.key] ?? {}}
            change={(value) => {
              setRows((old) => old.map((r) => (r.key === row.key ? value : r)));
              if (row.stored) setChanged(true);
            }}
            remove={() => {
              setRows((old) => old.filter((r) => r.key !== row.key));
              if (row.stored) {
                setDeleted((old) => [...old, row.original]);
                setChanged(true);
              }
            }}
          />
        ))}
        <Button
          variant="default"
          style={{ borderStyle: "dashed" }}
          onClick={() => {
            setRows((old) => [
              ...old,
              {
                key: Date.now(),
                value: { serverurl: "" },
                original: { serverurl: "" },
                stored: false,
                authorization: false,
              },
            ]);
            setEverAdded(true);
          }}
        >
          + {t("pcAddField")}
        </Button>
        {(rows.length > 0 || everAdded || deleted.length > 0) && (
          <Group justify="end">
            <Button type="submit" loading={busy}>
              {t(changed ? "update" : "add")}
            </Button>
          </Group>
        )}
      </Stack>
    </form>
  );
}
