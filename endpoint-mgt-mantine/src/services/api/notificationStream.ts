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
export interface NotificationEvent {
  unreadCount?: number;
  message?: string;
}
export function subscribeNotifications(
  onEvent: (event: NotificationEvent) => void,
  onParseError: () => void,
  onError: () => void,
) {
  const stream = new EventSource("/entgra-ui-request-handler/ConnectSSE", {
    withCredentials: true,
  });
  stream.onmessage = (event) => {
    try {
      const value: unknown = JSON.parse(event.data);
      if (!value || typeof value !== "object")
        throw new Error("Invalid notification event");
      onEvent(value as NotificationEvent);
    } catch {
      onParseError();
    }
  };
  stream.onerror = () => onError();
  return () => stream.close();
}
