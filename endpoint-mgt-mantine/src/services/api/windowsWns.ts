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
import { getMetadata, parseMetadata } from "./metadata";
export const loadWnsConfiguration = async (signal?: AbortSignal) =>
  parseMetadata<Record<string, unknown>>(
    await getMetadata("WNS_CONFIG", signal),
    {},
  );
export const saveWnsConfiguration = (values: Record<string, unknown>) =>
  invoke("/device-mgt/v1.0/metadata/", {
    method: "PUT",
    data: {
      dataType: "STRING",
      metaKey: "WNS_CONFIG",
      metaValue: JSON.stringify(values),
    },
  });
