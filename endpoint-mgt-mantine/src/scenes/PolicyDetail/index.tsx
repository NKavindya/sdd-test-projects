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
import { useCallback } from "react";
import {
  Alert,
  Badge,
  Group,
  Loader,
  Paper,
  Stack,
  Tabs,
  Text,
  Title,
} from "@mantine/core";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useSession } from "../../contexts/SessionContext";
import { useAsyncResource } from "../../hooks/useAsyncResource";
import { getPolicy } from "../../services/api/policies";
import { timestamp } from "../../services/utils/dates";
import { record } from "../../services/policies/engine";
import { Permission } from "../../components/feedback";
import PageHeader from "../../components/PageHeader";
import PlatformIcon from "../../components/devices/PlatformIcon";
import ConfigureProfile from "../Policies/components/ConfigureProfile";
import AssignmentsSummary from "../Policies/components/AssignmentsSummary";
export default function PolicyDetail() {
  const { t, i18n } = useTranslation();
  const { can } = useSession();
  const { policyId = "", tab } = useParams();
  const navigate = useNavigate();
  const allowed = can(["pm:policies:details:view"]);
  const result = useAsyncResource(
    useCallback(
      (signal: AbortSignal) =>
        allowed ? getPolicy(policyId, signal) : Promise.resolve(null),
      [allowed, policyId],
    ),
  );
  if (!allowed || result.forbidden) return <Permission />;
  if (result.loading) return <Loader />;
  if (result.error || !result.value)
    return <Alert color="red">{t("policyLoadError")}</Alert>;
  if (!tab)
    return (
      <Navigate
        to={"/policy/view/" + policyId + "/policy-information"}
        replace
      />
    );
  const policy = result.value;
  const tabs = [
    "policy-information",
    ...(policy.policyType === "GENERAL" ? ["corrective-information"] : []),
    "group-information",
  ];
  if (!tabs.includes(tab)) return null;
  const created = timestamp(policy.created ?? policy.createdTimeStamp);
  return (
    <>
      <PageHeader
        title={policy.policyName}
        breadcrumbs={[
          { label: t("policies"), to: "/policies" },
          { label: policy.policyName },
        ]}
        description={policy.description}
      />
      <Paper p="lg">
        <Stack>
          <Group>
            <PlatformIcon type={policy.profile.deviceType} />
            <Title order={4}>{policy.policyName}</Title>
          </Group>
          <Group gap="xl">
            <Text size="sm">
              {t("platform")}: {t(policy.profile.deviceType)}
            </Text>
            <Group gap={4}>
              <Text size="sm">{t("status")}:</Text>
              <Badge color={policy.active ? "green" : "gray"}>
                {t(policy.active ? "active" : "inactive")}
              </Badge>
              {policy.updated && <Badge>{t("updated")}</Badge>}
            </Group>
            <Text size="sm">
              {t("compliance")}: {t(policy.compliance)}
            </Text>
            <Text size="sm">
              {t("policyType")}: {t(policy.policyType)}
            </Text>
            <Text size="sm">
              {t("dateCreated")}:{" "}
              {created
                ? new Date(created).toLocaleString(i18n.language.slice(0, 2))
                : "—"}
            </Text>
          </Group>
          <Tabs
            value={tab}
            onChange={(value) =>
              navigate("/policy/view/" + policyId + "/" + value)
            }
          >
            <Tabs.List>
              {tabs.map((value) => (
                <Tabs.Tab key={value} value={value}>
                  {t(value)}
                </Tabs.Tab>
              ))}
            </Tabs.List>
          </Tabs>
          {tab === "policy-information" ? (
            <ConfigureProfile
              key={policyId}
              deviceType={policy.profile.deviceType}
              stored={policy.profile.profileFeaturesList}
              viewOnly
            />
          ) : tab === "group-information" ? (
            <AssignmentsSummary policy={policy} />
          ) : (
            <Stack>
              {policy.profile.profileFeaturesList
                .filter((feature) => feature.correctiveActions?.length)
                .map((feature) => (
                  <Paper withBorder p="md" key={feature.featureCode}>
                    <Text fw={500}>{feature.featureCode}</Text>
                    {feature.correctiveActions?.map((action, index) => (
                      <Text key={index} size="sm">
                        {String(
                          record(action).policyName ??
                            record(action).policyId ??
                            "",
                        )}
                      </Text>
                    ))}
                  </Paper>
                ))}
            </Stack>
          )}
        </Stack>
      </Paper>
    </>
  );
}
