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
import { useCallback, useEffect, useRef, useState } from "react";
import { notifications } from "@mantine/notifications";
import { useTranslation } from "react-i18next";
import {
  connectRemoteDevice,
  remoteCredentials,
} from "../../../services/api/singleDevice";
export interface RemoteFile {
  name: string;
  path?: string;
  size?: number;
  lastModified?: string;
}
export function useRemoteSession(type: string, id: string) {
  const { t } = useTranslation();
  const socket = useRef<WebSocket | null>(null);
  const generation = useRef(0);
  const connecting = useRef(false);
  const [status, setStatus] = useState<"idle" | "connecting" | "connected">(
    "idle",
  );
  const [screen, setScreen] = useState<Blob | null>(null);
  const [shell, setShell] = useState("");
  const [logcat, setLogcat] = useState("");
  const [messages, setMessages] = useState<string[]>([]);
  const [files, setFiles] = useState<RemoteFile[]>([]);
  const [liveFeed, setLiveFeed] = useState<Record<string, unknown>>({});
  const close = useCallback(() => {
    generation.current++;
    connecting.current = false;
    const current = socket.current;
    socket.current = null;
    if (current) {
      current.onclose = null;
      current.close();
    }
    setStatus("idle");
    setScreen(null);
  }, []);
  useEffect(
    () => () => {
      generation.current++;
      connecting.current = false;
      const current = socket.current;
      if (current) {
        current.onclose = null;
        current.close();
        socket.current = null;
      }
    },
    [type, id],
  );
  async function connect() {
    if (socket.current || connecting.current || status !== "idle") return;
    connecting.current = true;
    const attempt = generation.current;
    setStatus("connecting");
    try {
      const { data } = await remoteCredentials();
      if (attempt !== generation.current) return;
      if (!data["default-access-token"] || !data["remote-session-base-url"])
        throw new Error("Invalid credentials");
      const base = new URL(data["remote-session-base-url"]);
      if (base.protocol !== "wss:")
        throw new Error("Invalid websocket protocol");
      base.pathname =
        base.pathname.replace(/\/$/, "") +
        `/${encodeURIComponent(type)}/${encodeURIComponent(id)}`;
      base.searchParams.set("websocketToken", data["default-access-token"]);
      const connection = new WebSocket(base);
      connection.binaryType = "blob";
      socket.current = connection;
      connection.onopen = () => {
        void connectRemoteDevice(type, id).catch(() => {
          notifications.show({
            title: t("error"),
            message: t("remoteError"),
            color: "red",
          });
          close();
        });
      };
      connection.onmessage = (event) => {
        if (socket.current !== connection) return;
        if (event.data instanceof Blob) {
          setScreen(event.data);
          return;
        }
        try {
          const frame = JSON.parse(String(event.data)) as {
            code: string;
            operationResponse?: string;
            payload?: unknown;
            status?: string;
          };
          switch (frame.code) {
            case "REMOTE_CONNECT":
              setStatus("connected");
              break;
            case "REMOTE_SHELL":
              if (frame.status !== "NEW")
                setShell(
                  (previous) =>
                    previous + "\n" + (frame.operationResponse ?? ""),
                );
              break;
            case "REMOTE_LOGCAT":
              setLogcat(frame.operationResponse ?? "");
              break;
            case "CHAT":
              if (frame.operationResponse)
                setMessages((previous) => [
                  ...previous,
                  frame.operationResponse!,
                ]);
              break;
            case "GET_FILE_SYSTEM": {
              const parsed: unknown = JSON.parse(
                frame.operationResponse ?? "[]",
              );
              if (Array.isArray(parsed))
                setFiles(
                  parsed.filter(
                    (file): file is RemoteFile =>
                      !!file &&
                      typeof file === "object" &&
                      typeof file.name === "string",
                  ),
                );
              break;
            }
            case "LIVE_FEED": {
              const parsed: unknown = JSON.parse(
                frame.operationResponse ?? "{}",
              );
              if (
                parsed &&
                typeof parsed === "object" &&
                !Array.isArray(parsed)
              )
                setLiveFeed(parsed as Record<string, unknown>);
              break;
            }
          }
        } catch {
          /* GAP-17: unknown inbound frames are ignored without exposing payloads. */
        }
      };
      connection.onclose = () => {
        connecting.current = false;
        socket.current = null;
        setStatus("idle");
        setScreen(null);
        notifications.show({ message: t("remoteDisconnected") });
      };
      connection.onerror = () => {
        notifications.show({
          title: t("error"),
          message: t("remoteError"),
          color: "red",
        });
        close();
      };
    } catch {
      if (attempt !== generation.current) return;
      connecting.current = false;
      setStatus("idle");
      notifications.show({
        title: t("error"),
        message: t("remoteTokenError"),
        color: "red",
      });
    }
  }
  const send = useCallback((code: string, payload?: unknown) => {
    if (socket.current?.readyState === WebSocket.OPEN)
      socket.current.send(
        JSON.stringify({ code, ...(payload === undefined ? {} : { payload }) }),
      );
  }, []);
  return {
    status,
    screen,
    shell,
    logcat,
    messages,
    files,
    liveFeed,
    connect,
    close,
    send,
  };
}
