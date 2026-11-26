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
import { useCallback, useState } from "react";
import {
  Anchor,
  Avatar,
  Badge,
  Button,
  Center,
  Divider,
  Group,
  Paper,
  Stack,
  Text,
} from "@mantine/core";
import { IconCheck, IconExclamationMark } from "@tabler/icons-react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useSession } from "../../../../contexts/SessionContext";
import { useAsyncResource } from "../../../../hooks/useAsyncResource";
import {
  getCompliance,
  getEffectivePolicy,
  type DeviceDetails,
} from "../../../../services/api/singleDevice";
import { Failure, Loading, Permission } from "../../../../components/feedback";
export default function Compliance({ device }: { device: DeviceDetails }) {
  const { t } = useTranslation();
  const session = useSession();
  const canPolicy = session.can(["dm:devices:policy:view"]);
  const [expanded, setExpanded] = useState(false);
  const load = useCallback(
    async (signal: AbortSignal) => {
      const compliance = await getCompliance(
        device.type,
        device.deviceIdentifier,
        signal,
      );
      const policy = canPolicy
        ? await getEffectivePolicy(device.type, device.deviceIdentifier, signal)
        : null;
      return { compliance, policy };
    },
    [device.type, device.deviceIdentifier, canPolicy],
  );
  const resource = useAsyncResource(load);
  if (resource.loading) return <Loading />;
  if (resource.forbidden) return <Permission />;
  if (resource.error) return <Failure message={t("deviceDetailsError")} />;
  const policy = resource.value?.policy;
  const compliance = resource.value?.compliance;
  const compliant = compliance?.status ?? compliance?.complianceData?.status;
  const features =
    compliance?.nonComplianceFeatures ??
    compliance?.complianceFeatures?.filter((feature) => !feature.compliance) ??
    [];
  const tags = [
    ...(policy?.groups ?? []).map((group) => t("group") + ": " + group.name),
    ...(policy?.users ?? []).map((user) => t("user") + ": " + user),
    ...(policy?.roles ?? []).map((role) => t("role") + ": " + role),
  ];
  return policy ? (
    <Stack>
      <Divider label={t("effectivePolicy")} />
      <Paper withBorder p="lg">
        <Group align="start">
          <Avatar color={compliant ? "green" : "red"}>
            {compliant ? <IconCheck /> : <IconExclamationMark />}
          </Avatar>
          <Stack gap="sm">
            <Text fw={500}>{policy.name ?? policy.policyName}</Text>
            <Text>
              {t("complianceType")}: {policy.compliance}
            </Text>
            <Text>
              {t("policyType")}: {policy.policyType}
            </Text>
            <Group>
              <Text>{t("ownershipType")}:</Text>
              {(expanded ? tags : tags.slice(0, 3)).map((tag) => (
                <Badge key={tag}>{tag}</Badge>
              ))}
              {tags.length > 3 && (
                <Button
                  variant="subtle"
                  onClick={() => setExpanded((value) => !value)}
                >
                  ⌄
                </Button>
              )}
            </Group>
            <Anchor
              component={Link}
              to={"/policy/view/" + (policy.profileId ?? policy.id)}
            >
              {t("viewPolicy")}
            </Anchor>
          </Stack>
        </Group>
      </Paper>
      {features.length > 0 && (
        <>
          <Divider label={t("nonComplianceFeatures")} />
          {features.map((feature) => (
            <Paper key={feature.featureCode} p="md" withBorder>
              <Group justify="space-between">
                <Text>{feature.featureCode}</Text>
                <Text c="red">{t("nonCompliant")}</Text>
              </Group>
            </Paper>
          ))}
        </>
      )}
    </Stack>
  ) : (
    <Center mih={300}>
      <Stack align="center">
        <Text size="lg">{t("noPolicies")}</Text>
        <Text c="dimmed">{t("createPolicyHint")}</Text>
        <Button component={Link} to="/policy/add">
          {t("createNewPolicy")}
        </Button>
      </Stack>
    </Center>
  );
}
