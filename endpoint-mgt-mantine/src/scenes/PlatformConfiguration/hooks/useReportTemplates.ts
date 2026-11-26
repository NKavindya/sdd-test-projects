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
import { useState } from "react";
import { notifications } from "@mantine/notifications";
import { useTranslation } from "react-i18next";
import { useReportCatalogue } from "./useReportCatalogue";
import {
  createReportTemplate,
  deleteReportTemplate,
} from "../../../services/api/reporting";
import {
  upsertReport,
  removeReport,
  type ReportDefinition,
} from "../../../services/platform/reportCatalogue";
import { directoryFailure } from "../../../components/Directory/feedback";
export function useReportTemplates() {
  const catalogue = useReportCatalogue("rtLoadError");
  const { t } = useTranslation();
  const [opened, setOpened] = useState(false);
  const [configuration, setConfiguration] = useState<ReportDefinition>();
  const [busy, setBusy] = useState(false);
  const [dialog, setDialog] = useState<{ title: string; message: string }>();
  const create = async (
    source: "upload" | "url",
    file: File | undefined,
    url: string,
    name: string,
    description: string,
    category: string,
  ) => {
    setBusy(true);
    try {
      const response = await createReportTemplate(source, file, url);
      if (response.status === 208) {
        notifications.show({
          title: t("rtAlreadyTitle"),
          message: t("rtAlready"),
          color: "yellow",
        });
        return false;
      }
      if (![200, 201].includes(response.status))
        throw new Error("Template create failed");
      const report: ReportDefinition = {
        report_name: name,
        report_url: source === "url" ? url : null,
        report_description: description,
        sourceType: source,
      };
      if (!(await catalogue.mutate((c) => upsertReport(c, category, report))))
        return false;
      notifications.show({
        title: t("success"),
        message: t(source === "upload" ? "rtUploaded" : "rtCreated"),
        color: "green",
      });
      setOpened(false);
      setConfiguration(report);
      return true;
    } catch (e) {
      directoryFailure(e, "rtSaveError");
      return false;
    } finally {
      setBusy(false);
    }
  };
  const remove = async (name: string, discard = false) => {
    setBusy(true);
    try {
      await deleteReportTemplate(name);
      if (await catalogue.mutate((c) => removeReport(c, name))) {
        notifications.show({
          title: t(discard ? "rtDiscardTitle" : "rtDeletedTitle"),
          message: t(discard ? "rtDiscarded" : "rtDeleted"),
          color: discard ? "blue" : "green",
        });
        setConfiguration(undefined);
        return true;
      }
      return false;
    } catch (e) {
      directoryFailure(e, "rtSaveError");
      return false;
    } finally {
      setBusy(false);
    }
  };
  return {
    ...catalogue,
    opened,
    setOpened,
    configuration,
    setConfiguration,
    busy: busy || catalogue.busy,
    dialog,
    setDialog,
    create,
    remove,
  };
}
