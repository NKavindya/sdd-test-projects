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
import { Button, IconButton, Stack, TextField } from "@mui/material";
import { Delete } from "@mui/icons-material";
import { useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import dayjs from "dayjs";
import { useSession } from "../contexts/Session";
import { dm } from "../services/api";
import { count, items, record, text, type RecordData } from "../services/model";
import { useResource } from "../hooks/useResource";
import { Confirm, Failure, Loading, Permission } from "../components/Feedback";
import { DataTable, Empty, Page } from "../components/Page";
import { FormDialog } from "../components/FormDialog";
export default function Certificates() {
  const { api, can } = useSession();
  const { t } = useTranslation();
  const [query, setQuery] = useSearchParams();
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);
  const [serial, setSerial] = useState("");
  const [filter, setFilter] = useState("");
  const [remove, setRemove] = useState<RecordData>();
  const base = "/certificate-mgt/v1.0/admin/certificates";
  const resource = useResource(
    (signal) =>
      can("cm:cert:view")
        ? api.get(
            base,
            { offset: page * size, limit: size, serialNumber: filter },
            signal,
          )
        : Promise.resolve([]),
    [page, size, filter],
  );
  const metadata = useResource(
    (signal) =>
      can("dm:metadata:view")
        ? api
            .get(dm + "/metadata/CERTIFICATE_DELETE", undefined, signal)
            .catch(() => undefined)
        : Promise.resolve(undefined),
    [],
  );
  let deletion = false;
  try {
    deletion =
      record(JSON.parse(text(record(metadata.data).metaValue)))
        .isCertificateDelete === true;
  } catch {
    /* Absent metadata defaults to no delete. */
  }
  if (!can("cm:cert:view")) return <Permission />;
  return (
    <Page title="Certificates">
      <Stack direction="row" sx={[{ mb: 3 }, { gap: 2 }]}>
        <TextField
          label={t("Serial Number")}
          size="small"
          value={serial}
          onChange={(e) => setSerial(e.target.value)}
        />
        <Button
          onClick={() => {
            setFilter(serial);
            setPage(0);
          }}
        >
          {t("Search")}
        </Button>
      </Stack>
      {resource.loading ? (
        <Loading />
      ) : resource.error ? (
        <Failure error={resource.error} retry={resource.reload} />
      ) : !count(resource.data) ? (
        <Empty
          title="There are no certificates to show"
          action={can("cm:cert:add") ? "Add Certificate" : undefined}
          onClick={() => setQuery({ "add-new-certificate": "true" })}
        />
      ) : (
        <DataTable
          rows={items(resource.data)}
          id="serialNumber"
          page={page}
          size={size}
          total={count(resource.data)}
          onPage={setPage}
          onSize={setSize}
          columns={[
            { key: "serialNumber", label: "Serial Number" },
            { key: "commonName", label: "Common Name" },
            { key: "username", label: "Username" },
            {
              key: "notBefore",
              label: "Valid From",
              render: (row) =>
                dayjs(Number(row.notBefore)).format("YYYY-MM-DD"),
            },
            {
              key: "notAfter",
              label: "Valid To",
              render: (row) => dayjs(Number(row.notAfter)).format("YYYY-MM-DD"),
            },
            ...(deletion && can("cm:cert:delete")
              ? [
                  {
                    key: "actions",
                    label: "Actions",
                    render: (row: RecordData) => (
                      <IconButton
                        color="error"
                        aria-label={t("Delete")}
                        onClick={() => setRemove(row)}
                      >
                        <Delete />
                      </IconButton>
                    ),
                  },
                ]
              : []),
          ]}
        />
      )}{" "}
      {query.has("add-new-certificate") && can("cm:cert:add") && (
        <FormDialog
          title="Add Certificate"
          fields={[
            { key: "serial", label: "Serial Number", required: true },
            { key: "pem", label: "PEM", multiline: true, required: true },
          ]}
          close={() => setQuery({})}
          save={async (values) => {
            await api.send("POST", base, [values]);
            resource.reload();
          }}
        />
      )}
      {remove && (
        <Confirm
          title="Delete"
          body="Are you sure?"
          onClose={() => setRemove(undefined)}
          onConfirm={async () => {
            await api.send("DELETE", base, undefined, {
              serialNumber: remove.serialNumber,
            });
            resource.reload();
          }}
        />
      )}
    </Page>
  );
}
