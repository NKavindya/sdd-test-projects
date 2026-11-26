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
import { useState, useEffect, useCallback } from "react";
import { useSession } from "../../../contexts/SessionContext";
import {
  loadTheme,
  saveTheme,
  resetTheme,
  themeImage,
} from "../../../services/api/theme";
import {
  emptyImage,
  fileData,
  imageNames,
  urlError,
  visibleText,
  type ThemeForm,
} from "../../../services/platform/theme";
import {
  directoryFailure,
  directorySuccess,
} from "../../../components/Directory/feedback";
export function useThemeConfiguration() {
  const session = useSession();
  const [form, setForm] = useState<ThemeForm>({
    appTitle: session.branding.appTitle ?? "Entgra",
    footerText: session.branding.footerText ?? "Unified Endpoint Manager",
    favicon: emptyImage(),
    logo: emptyImage(),
    logoIcon: emptyImage(),
  });
  const [busy, setBusy] = useState(true);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [version, setVersion] = useState(0);
  const domain = session.domain;
  const reload = useCallback(async () => {
    const value = await loadTheme();
    const images = Object.fromEntries(
      await Promise.all(
        imageNames.map(async (name) => {
          const stored =
            value[
              (name + "Image") as "faviconImage" | "logoImage" | "logoIconImage"
            ];
          const image = emptyImage();
          if (
            stored?.imageLocationType === "URL" ||
            stored?.imageType === "URL"
          ) {
            image.source = "URL";
            image.url = stored.imageLocation;
          } else if (stored) {
            try {
              const data = await fileData(
                await themeImage(domain, name === "logoIcon" ? "icon" : name),
              );
              image.content = data.split(",")[1] ?? "";
              image.preview = data;
              image.name = stored.imageLocation.split("/").at(-1) ?? name;
            } catch {
              /* Unavailable assets leave an empty uploader. */
            }
          }
          return [name, image];
        }),
      ),
    );
    setForm({
      appTitle: value.appTitle ?? "Entgra",
      footerText: value.footerText ?? "Unified Endpoint Manager",
      ...images,
    } as ThemeForm);
    setErrors({});
    setVersion((v) => v + 1);
  }, [domain]);
  useEffect(() => {
    setBusy(true);
    void reload()
      .catch((e) => directoryFailure(e, "pcThemeLoadError"))
      .finally(() => setBusy(false));
  }, [reload]);
  const save = async () => {
    const next: Record<string, string> = {};
    if (!form.appTitle.trim()) next.appTitle = "pcAppTitleRequired";
    if (!visibleText(form.footerText)) next.footerText = "pcFooterRequired";
    for (const name of imageNames) {
      const img = form[name];
      if (img.source === "URL") {
        if (!img.url.trim()) next[name] = "pcImageUrlRequired" + name;
        else {
          const invalid = urlError(img.url);
          if (invalid) next[name] = invalid;
        }
      } else if (!img.content) next[name] = "pcImageRequired" + name;
    }
    setErrors(next);
    if (Object.keys(next).length) return;
    setBusy(true);
    try {
      await saveTheme(form);
      directorySuccess("pcThemeSaved");
      await session.refreshBranding();
      await reload();
    } catch (e) {
      directoryFailure(e, "pcThemeSaveError");
    } finally {
      setBusy(false);
    }
  };
  const reset = async () => {
    setBusy(true);
    try {
      await resetTheme();
      directorySuccess("pcThemeReset");
      await session.refreshBranding();
      await reload();
    } catch (e) {
      directoryFailure(e, "pcThemeResetError");
    } finally {
      setBusy(false);
    }
  };
  return { form, setForm, busy, errors, version, save, reset };
}
