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
export type ThemeImageName = "favicon" | "logo" | "logoIcon";
export interface ThemeImage {
  source: "URL" | "BASE64";
  url: string;
  content: string;
  preview: string;
  name: string;
}
export interface ThemeForm {
  appTitle: string;
  footerText: string;
  favicon: ThemeImage;
  logo: ThemeImage;
  logoIcon: ThemeImage;
}
export interface ThemeResponse {
  appTitle?: string;
  footerText?: string;
  faviconImage?: StoredImage;
  logoImage?: StoredImage;
  logoIconImage?: StoredImage;
}
interface StoredImage {
  imageLocationType?: string;
  imageType?: string;
  imageLocation: string;
}
export const imageNames: ThemeImageName[] = ["favicon", "logo", "logoIcon"];
export const emptyImage = (): ThemeImage => ({
  source: "BASE64",
  url: "",
  content: "",
  preview: "",
  name: "",
});
export function urlError(value: string) {
  try {
    const url = new URL(value);
    return ["http:", "https:"].includes(url.protocol)
      ? null
      : "pcImageProtocolInvalid";
  } catch {
    return "pcImageUrlInvalid";
  }
}
export function themePayload(form: ThemeForm) {
  return {
    appTitle: form.appTitle,
    footerText: form.footerText,
    ...Object.fromEntries(
      imageNames.map((name) => [
        name,
        {
          imageType: form[name].source,
          image:
            form[name].source === "URL" ? form[name].url : form[name].content,
        },
      ]),
    ),
  };
}
export const fileData = (file: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
export function visibleText(html: string) {
  return (
    new DOMParser()
      .parseFromString(html, "text/html")
      .body.textContent?.replace(/\u00a0/g, " ")
      .trim() ?? ""
  );
}
export function editorHtml(html: string, full = false) {
  const doc = new DOMParser().parseFromString(html, "text/html");
  const clean = (node: Node): Node => {
    if (node.nodeType === Node.TEXT_NODE)
      return document.createTextNode(node.textContent ?? "");
    if (!(node instanceof Element)) return document.createTextNode("");
    const tag = node.tagName.toLowerCase();
    if (
      ["script", "style", "iframe", "object", "svg"].includes(tag) ||
      (tag === "img" && !full)
    )
      return document.createTextNode("");
    const result = document.createElement(
      [
        "p",
        "br",
        "b",
        "strong",
        "i",
        "em",
        "u",
        "s",
        "strike",
        "a",
        ...(full
          ? ["h1", "h2", "blockquote", "pre", "ol", "ul", "li", "img"]
          : []),
      ].includes(tag)
        ? tag
        : "span",
    );
    if (tag === "img" && full) {
      const src = node.getAttribute("src") ?? "";
      if (!urlError(src)) result.setAttribute("src", src);
      result.setAttribute("alt", node.getAttribute("alt") ?? "");
    }
    if (tag === "a") {
      const href = node.getAttribute("href") ?? "";
      if (!urlError(href)) result.setAttribute("href", href);
    }
    node.childNodes.forEach((child) => result.appendChild(clean(child)));
    return result;
  };
  const container = document.createElement("div");
  doc.body.childNodes.forEach((node) => container.appendChild(clean(node)));
  return container.innerHTML;
}
