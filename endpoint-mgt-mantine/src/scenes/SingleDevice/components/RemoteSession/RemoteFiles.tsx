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
  Alert,
  Anchor,
  Button,
  Group,
  Modal,
  Select,
  SimpleGrid,
  Stack,
  Table,
  Text,
  TextInput,
  Title,
} from "@mantine/core";
import { Link } from "react-router-dom";
import { notifications } from "@mantine/notifications";
import { useTranslation } from "react-i18next";
import { loadDeviceConfiguration } from "../../../../services/api/devices";
import type { RemoteFile } from "../../hooks/useRemoteSession";
interface FtpServer {
  serverurl: string;
  username?: string;
  password?: string;
}
export default function RemoteFiles({
  files,
  send,
  serverFiles = [],
}: {
  files: RemoteFile[];
  send: (code: string, payload?: unknown) => void;
  serverFiles?: RemoteFile[];
}) {
  const { t } = useTranslation();
  const [path, setPath] = useState("/");
  const [search, setSearch] = useState("");
  const [servers, setServers] = useState<FtpServer[]>([]);
  const [server, setServer] = useState<string | null>(null);
  const [action, setAction] = useState<{
    type: "copy" | "rename" | "delete";
    file: RemoteFile;
    server?: boolean;
  } | null>(null);
  const [destination, setDestination] = useState("");
  useEffect(() => {
    let cancelled = false;
    loadDeviceConfiguration()
      .then((result) => {
        const parsed: FtpServer[] = [];
        for (const entry of result.configuration) {
          try {
            const value: unknown = JSON.parse(entry.value);
            if (
              value &&
              typeof value === "object" &&
              "serverurl" in value &&
              typeof value.serverurl === "string"
            )
              parsed.push(value as FtpServer);
          } catch {
            /* Sibling configuration entries are not FTP JSON. */
          }
        }
        if (!cancelled) setServers(parsed);
      })
      .catch(() =>
        notifications.show({
          title: t("error"),
          message: t("uiConfigError"),
          color: "red",
        }),
      );
    send("GET_FILE_SYSTEM", "/");
    return () => {
      cancelled = true;
    };
  }, [send, t]);
  function chooseServer(value: string | null) {
    setServer(value);
    if (!value) return;
    const selected = servers.find((item) => item.serverurl === value);
    if (!selected) return;
    try {
      const url = new URL(selected.serverurl);
      send("CONNECT_SERVER", {
        username: selected.username ?? "",
        password: selected.password ?? "",
        host: url.hostname,
        port: Number(url.port) || 21,
      });
    } catch {
      notifications.show({
        title: t("error"),
        message: t("contractUnavailable"),
        color: "red",
      });
    }
  }
  function confirm() {
    if (!action) return;
    const filePath =
      action.file.path ?? path.replace(/\/$/, "") + "/" + action.file.name;
    if (action.type === "delete") send("DELETE_FILE_FROM_DEVICE", filePath);
    if (action.type === "rename")
      send("RENAME_FILE", { filePath, rename: destination });
    if (action.type === "copy" && action.server)
      send("DOWNLOAD_SERVICE", {
        serverFile: filePath,
        localFile: destination,
      });
    else if (action.type === "copy")
      send("UPLOAD_SERVICE", { serverFile: destination, localFile: filePath });
    setAction(null);
    setDestination("");
  }
  return (
    <>
      <SimpleGrid cols={{ base: 1, md: 2 }}>
        <Stack>
          <Title order={4}>{t("agentFiles")}</Title>
          <Group align="end">
            <TextInput
              label={t("path")}
              value={path}
              onChange={(event) => setPath(event.currentTarget.value)}
            />
            <Button onClick={() => send("GET_FILE_SYSTEM", path)}>
              {t("refresh")}
            </Button>
          </Group>
          <TextInput
            placeholder={t("searchLocalFile")}
            aria-label={t("searchLocalFile")}
            value={search}
            onChange={(event) => setSearch(event.currentTarget.value)}
          />
          <Table>
            <Table.Thead>
              <Table.Tr>
                {["name", "size", "lastModified", "actions"].map((key) => (
                  <Table.Th key={key}>{t(key)}</Table.Th>
                ))}
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {files
                .filter((file) => file.name.includes(search))
                .map((file) => (
                  <Table.Tr key={file.path ?? file.name}>
                    <Table.Td>{file.name}</Table.Td>
                    <Table.Td>{file.size}</Table.Td>
                    <Table.Td>{file.lastModified}</Table.Td>
                    <Table.Td>
                      {(["copy", "rename", "delete"] as const).map((type) => (
                        <Button
                          key={type}
                          disabled={type === "copy" && !server}
                          variant="subtle"
                          color={type === "delete" ? "red" : undefined}
                          onClick={() => {
                            setDestination(type === "rename" ? file.name : "");
                            setAction({ type, file });
                          }}
                        >
                          {t(type)}
                        </Button>
                      ))}
                    </Table.Td>
                  </Table.Tr>
                ))}
            </Table.Tbody>
          </Table>
        </Stack>
        <Stack>
          <Title order={4}>{t("serverFiles")}</Title>
          <Select
            placeholder={t("selectServer")}
            aria-label={t("selectServer")}
            data={servers.map((item) => item.serverurl)}
            value={server}
            onChange={chooseServer}
          />
          <Button variant="default" onClick={() => setServer(null)}>
            {t("resetServer")}
          </Button>
          <Anchor
            component={Link}
            to="/configurations/platform-configuration/general-config/add-server"
          >
            {t("addServerLink")}
          </Anchor>
          <Table>
            <Table.Thead>
              <Table.Tr>
                {["name", "size", "lastModified", "actions"].map((key) => (
                  <Table.Th key={key}>{t(key)}</Table.Th>
                ))}
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {serverFiles.map((file) => (
                <Table.Tr key={file.path ?? file.name}>
                  <Table.Td>{file.name}</Table.Td>
                  <Table.Td>{file.size}</Table.Td>
                  <Table.Td>{file.lastModified}</Table.Td>
                  <Table.Td>
                    <Button
                      variant="subtle"
                      disabled={!file.path}
                      onClick={() => {
                        setDestination("");
                        setAction({ type: "copy", file, server: true });
                      }}
                    >
                      {t("copy")}
                    </Button>
                    <Button disabled variant="subtle">
                      {t("rename")}
                    </Button>
                    <Button disabled color="red" variant="subtle">
                      {t("delete")}
                    </Button>
                  </Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
          <Alert color="yellow">{t("contractUnavailable")}</Alert>
        </Stack>
      </SimpleGrid>
      {action && (
        <Modal
          opened
          onClose={() => setAction(null)}
          title={t(action.type)}
          centered
        >
          <Stack>
            <Text>{t("confirmFileAction", { name: action.file.name })}</Text>
            {action.type !== "delete" && (
              <TextInput
                label={t(action.type === "rename" ? "name" : "destination")}
                value={destination}
                onChange={(event) => setDestination(event.currentTarget.value)}
              />
            )}
            <Group justify="flex-end">
              <Button variant="default" onClick={() => setAction(null)}>
                {t("cancel")}
              </Button>
              <Button
                disabled={action.type !== "delete" && !destination}
                color={action.type === "delete" ? "red" : undefined}
                onClick={confirm}
              >
                {t("ok")}
              </Button>
            </Group>
          </Stack>
        </Modal>
      )}
    </>
  );
}
