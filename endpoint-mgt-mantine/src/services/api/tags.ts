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
import { invoke } from "./client";
import type { Tag } from "../directory/types";
const base = "/device-mgt/v1.0/tags";
export const listTags = (signal?: AbortSignal) =>
  invoke<Tag[]>(base, { signal });
export const createTag = (data: Pick<Tag, "name" | "description">) =>
  invoke(base, {
    method: "POST",
    data: [data],
    validateStatus: (s) => s === 201,
  });
export const updateTag = (
  id: number,
  data: Pick<Tag, "name" | "description">,
) =>
  invoke(base, {
    method: "PUT",
    params: { tagId: id },
    data,
    validateStatus: (s) => s === 200,
  });
export const deleteTag = (id: number) =>
  invoke(base + "/" + id, {
    method: "DELETE",
    validateStatus: (s) => s === 204,
  });
export const mapTag = (
  remove: boolean,
  deviceIdentifiers: string[],
  deviceType: string,
  tag: string,
) =>
  invoke(base + "/mapping", {
    method: remove ? "DELETE" : "POST",
    data: { deviceIdentifiers, deviceType, tags: [tag] },
    validateStatus: (s) => s === (remove ? 204 : 201),
  });
