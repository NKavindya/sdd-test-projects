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
export interface InboxNotification {
  notificationId: number;
  description: string;
  actionType: "READ" | "UNREAD";
  createdTimestamp: string;
  type?: string;
}
export type NotificationAction = "read" | "unread" | "archive" | "delete";
export const unreadNotification = (item: InboxNotification) =>
  item.actionType !== "READ";
export const newNotification = (item: InboxNotification, now = Date.now()) =>
  unreadNotification(item) &&
  now - new Date(item.createdTimestamp).getTime() < 600000 &&
  now >= new Date(item.createdTimestamp).getTime();
