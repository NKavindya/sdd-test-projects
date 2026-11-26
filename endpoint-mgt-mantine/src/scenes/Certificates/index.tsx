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
import { Button, Paper } from "@mantine/core";
import { useTranslation } from "react-i18next";
import { useSession } from "../../contexts/SessionContext";
import { Permission } from "../../components/feedback";
import EmptyRecords from "../../components/feedback/EmptyRecords";
import PageHeader from "../../components/PageHeader";
import CriterionFilter from "../../components/Directory/CriterionFilter";
import { useCertificates } from "./hooks/useCertificates";
import AddCertificate from "./components/AddCertificate";
import CertificatesTable from "./components/CertificatesTable";
export default function Certificates() {
  return useSession().can(["cm:cert:view"]) ? (
    <CertificatesContent />
  ) : (
    <Permission />
  );
}
function CertificatesContent() {
  const { t } = useTranslation();
  const flow = useCertificates();
  if (flow.resource.forbidden) return <Permission />;
  return (
    <>
      <PageHeader
        title={t("certificates")}
        breadcrumbs={[
          { label: t("configurations") },
          { label: t("certificates") },
        ]}
      />
      <Paper p="xl">
        <CriterionFilter
          title="searchCertificates"
          criteria={[
            {
              key: "serialNumber",
              label: "serialNumber",
              placeholder: "serialNumber",
            },
            {
              key: "deviceIdentifier",
              label: "deviceIdentifier",
              placeholder: "deviceIdentifier",
            },
            {
              key: "username",
              label: "username",
              placeholder: "inputUsername",
            },
          ]}
          loading={flow.resource.loading}
          onSearch={flow.search}
        />
        {flow.resource.value?.count === 0 ? (
          <Paper withBorder>
            <EmptyRecords
              title={t("certificatesEmpty")}
              hint={
                flow.session.can(["cm:cert:add"])
                  ? t("certificatesEmptyHint")
                  : undefined
              }
            >
              {flow.session.can(["cm:cert:add"]) && (
                <Button onClick={flow.create}>{t("createCertificate")}</Button>
              )}
            </EmptyRecords>
          </Paper>
        ) : (flow.resource.value?.count ?? 0) > 0 ? (
          <CertificatesTable flow={flow} />
        ) : null}
      </Paper>
      {flow.add && (
        <AddCertificate
          key={flow.location.key}
          onClose={flow.closeAdd}
          onSaved={() => {
            flow.closeAdd();
            flow.reload();
          }}
        />
      )}
    </>
  );
}
