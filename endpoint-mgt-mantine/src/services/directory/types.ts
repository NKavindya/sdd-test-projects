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
export interface User {
  username: string;
  firstname?: string;
  lastname?: string;
  emailAddress?: string;
  isRemovable?: boolean;
}
export interface UserProfile {
  firstname: string;
  lastname: string;
  emailAddress: string;
  roles: string[];
}
export interface Role {
  roleName: string;
  users?: string[];
}
export interface PermissionNode {
  resourcePath: string;
  displayName: string;
  isSelected?: boolean;
  nodeList?: PermissionNode[];
}
export interface Tag {
  id: number;
  name: string;
  description?: string;
}
export function splitStore(value: string) {
  const slash = value.indexOf("/");
  return slash < 0
    ? { domain: "PRIMARY", username: value }
    : { domain: value.slice(0, slash), username: value.slice(slash + 1) };
}
export const directoryOffset = (page: number) => 10 * (page - 1);
