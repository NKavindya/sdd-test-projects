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
import { useReportingConfiguration } from "../hooks/useReportingConfiguration";
import ReportPermissions from "./ReportPermissions";
import ReportCategories from "./ReportCategories";
import ReportTemplates from "./ReportTemplates";
import ReportingMail from "./ReportingMail";
export default function ReportingLeaf({ leaf }: { leaf: string }) {
  const flow = useReportingConfiguration();
  if (flow.loading || flow.error) return null;
  if (leaf === "report-permission") return <ReportPermissions />;
  if (leaf === "report-category") return <ReportCategories />;
  if (leaf === "report-templates") return <ReportTemplates />;
  return leaf === "mail-alerts" ? <ReportingMail flow={flow} /> : null;
}
