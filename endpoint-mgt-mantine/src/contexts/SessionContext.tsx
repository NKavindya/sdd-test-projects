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
import { createContext, useContext } from "react";
import type {
  RuntimeConfig,
  Branding,
  UiConfig,
  Feature,
} from "../services/api/types";
import type { ScopeRequirement } from "../services/utils/authorization";
export interface Session {
  config: RuntimeConfig;
  username: string;
  domain: string;
  scopes: string[];
  branding: Branding;
  uiConfig: UiConfig;
  features: Record<string, Feature[]>;
  can: (required: ScopeRequirement) => boolean;
  refreshBranding: () => Promise<void>;
}
export const SessionContext = createContext<Session | undefined>(undefined);
export function useSession() {
  const context = useContext(SessionContext);
  if (!context) throw new Error("Session unavailable");
  return context;
}
