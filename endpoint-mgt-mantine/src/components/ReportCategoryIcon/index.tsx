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
import { type ReactNode, useEffect, useState } from "react";
import { Image } from "@mantine/core";
import { reportCategoryIcon } from "../../services/api/reporting";
import { safeReportUrl } from "../../services/platform/reportCatalogue";
import { directoryFailure } from "../Directory/feedback";
export default function ReportCategoryIcon({
  value,
  name,
  quiet = false,
  fallback = null,
}: {
  value: string | null;
  name: string;
  quiet?: boolean;
  fallback?: ReactNode;
}) {
  const [source, setSource] = useState("");
  useEffect(() => {
    setSource("");
    if (!value) return;
    try {
      if (!safeReportUrl(new URL(value, location.origin).href)) return;
    } catch {
      return;
    }
    const controller = new AbortController();
    let objectUrl = "";
    void reportCategoryIcon(value, controller.signal)
      .then((blob) => {
        if (!controller.signal.aborted) {
          objectUrl = URL.createObjectURL(blob);
          setSource(objectUrl);
        }
      })
      .catch((e) => {
        if (!controller.signal.aborted && !quiet)
          directoryFailure(e, "rcIconError");
      });
    return () => {
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [value, quiet]);
  return source ? (
    <Image src={source} alt={name} h={80} fit="contain" />
  ) : (
    fallback
  );
}
