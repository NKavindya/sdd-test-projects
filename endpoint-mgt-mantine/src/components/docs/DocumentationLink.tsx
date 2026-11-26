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
import { Anchor } from "@mantine/core";
import type { ReactNode } from "react";
import { useSession } from "../../contexts/SessionContext";
import { resolveDocumentation } from "./resolveDocumentation";
export default function DocumentationLink({
  path,
  children,
}: {
  path: string;
  children: ReactNode;
}) {
  const { config, branding } = useSession();
  const href = resolveDocumentation(path, branding.docUrl, config.documents);
  return (
    <Anchor
      href={href}
      target={href ? "_blank" : undefined}
      rel="noopener noreferrer"
      role="link"
      aria-disabled={!href || undefined}
      tabIndex={0}
      onClick={(event) => {
        event.stopPropagation();
        if (!href) event.preventDefault();
      }}
      onKeyDown={(event) => event.stopPropagation()}
    >
      {children}
    </Anchor>
  );
}
