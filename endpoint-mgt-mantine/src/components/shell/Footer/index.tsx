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
import { createElement, useMemo, type ReactNode } from "react";
import { Anchor, Text } from "@mantine/core";
import { useTranslation } from "react-i18next";
import { useSession } from "../../../contexts/SessionContext";
function formattedFooter(source: string): ReactNode {
  if (typeof DOMParser === "undefined") return source;
  const doc = new DOMParser().parseFromString(source, "text/html");
  function render(node: ChildNode, key: number): ReactNode {
    if (node.nodeType === Node.TEXT_NODE) return node.textContent;
    if (!(node instanceof Element)) return null;
    const tag = node.tagName.toLowerCase();
    if (
      ["script", "style", "iframe", "object", "embed", "img", "svg"].includes(
        tag,
      )
    )
      return null;
    const children = Array.from(node.childNodes).map(render);
    if (tag === "a") {
      const href = node.getAttribute("href") ?? "";
      try {
        const url = new URL(href, location.origin);
        if (!["http:", "https:"].includes(url.protocol)) return children;
        return (
          <Anchor
            key={key}
            href={url.href}
            target={
              node.getAttribute("target") === "_blank" ? "_blank" : undefined
            }
            rel="noopener noreferrer"
            size="xs"
          >
            {children}
          </Anchor>
        );
      } catch {
        return children;
      }
    }
    if (["p", "br", "b", "strong", "i", "em", "u", "s", "span"].includes(tag)) {
      const color = node instanceof HTMLElement ? node.style.color : undefined;
      return createElement(
        tag,
        { key, ...(color ? { style: { color } } : {}) },
        ...children,
      );
    }
    return children;
  }
  return Array.from(doc.body.childNodes).map(render);
}
export default function Footer() {
  const { t } = useTranslation();
  const { branding } = useSession();
  const text = branding.footerText ?? t("footer");
  const content = useMemo(() => formattedFooter(text), [text]);
  return (
    <Text component="div" size="xs" c="dimmed" ta="center">
      {content}
    </Text>
  );
}
