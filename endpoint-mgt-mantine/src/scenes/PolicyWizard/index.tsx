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
  Alert,
  Button,
  Center,
  Loader,
  Paper,
  Stack,
  Stepper,
  Text,
  Title,
} from "@mantine/core";
import { IconCircleCheck, IconCircleX } from "@tabler/icons-react";
import { Link, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useSession } from "../../contexts/SessionContext";
import { useAsyncResource } from "../../hooks/useAsyncResource";
import {
  getPolicy,
  policyAction,
  savePolicy,
  type PolicyPayload,
} from "../../services/api/policies";
import { normalizeFeatures } from "../../services/policies/engine";
import type {
  Policy,
  PolicySchema,
  ProfileFeature,
} from "../../services/policies/types";
import { actionFailure } from "../../services/utils/errors";
import { Permission } from "../../components/feedback";
import PageHeader from "../../components/PageHeader";
import DocumentationLink from "../../components/docs/DocumentationLink";
import SelectPlatform from "./components/SelectPlatform";
import ConfigureProfile from "../Policies/components/ConfigureProfile";
import AssignGroups, { type Assignment } from "./components/AssignGroups";
import SelectPolicyType from "./components/SelectPolicyType";
import Publish from "./components/Publish";
type Mode = "add" | "edit" | "duplicate";
export default function PolicyWizard({ mode = "add" }: { mode?: Mode }) {
  const { t } = useTranslation();
  const { can } = useSession();
  const { policyId = "" } = useParams();
  const allowed = can([
    mode === "add" ? "pm:policies:add" : "pm:policies:update",
  ]);
  const result = useAsyncResource(
    useCallback(
      (signal: AbortSignal) =>
        allowed && mode !== "add"
          ? getPolicy(policyId, signal)
          : Promise.resolve(null),
      [allowed, mode, policyId],
    ),
  );
  if (!allowed || result.forbidden) return <Permission />;
  if (result.loading) return <Loader />;
  if (result.error) return <Alert color="red">{t("policiesLoadError")}</Alert>;
  return (
    <Wizard
      key={mode + policyId}
      mode={mode}
      policy={result.value ?? undefined}
      policyId={policyId}
    />
  );
}
function Wizard({
  mode,
  policy,
  policyId,
}: {
  mode: Mode;
  policy?: Policy;
  policyId: string;
}) {
  const { t } = useTranslation();
  const [step, setStep] = useState(mode === "add" ? 0 : 1);
  const [deviceType, setDeviceType] = useState(
    policy?.profile.deviceType ?? "",
  );
  const [schema, setSchema] = useState<PolicySchema>();
  const [features, setFeatures] = useState<ProfileFeature[]>(
    policy?.profile.profileFeaturesList ?? [],
  );
  const [policyType, setPolicyType] = useState<"GENERAL" | "CORRECTIVE">(
    policy?.policyType ?? "GENERAL",
  );
  const [assignment, setAssignment] = useState<Assignment>({
    mode: policy?.users?.length ? "users" : "roles",
    roles: policy?.roles ?? (mode === "add" ? ["ANY"] : []),
    users: policy?.users ?? [],
    deviceGroups: policy?.deviceGroups ?? [],
  });
  const [name, setName] = useState(policy?.policyName ?? "");
  const [description, setDescription] = useState(policy?.description ?? "");
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState<"success" | "error">();
  const [error, setError] = useState<string>();
  const labels = [
    "selectPlatform",
    "configureProfile",
    "selectPolicyType",
    "assignToGroups",
    "publishDevices",
    "finish",
  ];
  const shown =
    mode === "add"
      ? labels
      : mode === "edit"
        ? labels.slice(1)
        : labels.slice(1, 5);
  const title =
    mode === "add"
      ? t("addNewPolicy")
      : t(
          mode === "edit"
            ? "editPolicy_headerTxt"
            : "duplicatePolicy_headerTxt",
          {
            deviceType: t(deviceType),
            policyName: policy?.policyName,
          },
        );
  function updateFeatures(next: ProfileFeature[]) {
    setFeatures(next);
    setSchema((previous) =>
      previous
        ? {
            ...previous,
            policies: previous.policies.map((panel) => ({
              ...panel,
              features: panel.features.map((feature) => {
                const matched = next.find(
                  (value) => value.featureCode === feature.featureCode,
                );
                return matched
                  ? { ...feature, correctiveActions: matched.correctiveActions }
                  : feature;
              }),
            })),
          }
        : previous,
    );
  }
  async function save(active: boolean) {
    setBusy(true);
    setError(undefined);
    const data: PolicyPayload = {
      policyName: name,
      description,
      compliance: "enforce",
      ownershipType: null,
      active,
      policyType,
      profile: {
        profileName: name,
        deviceType,
        profileFeaturesList: normalizeFeatures(features),
      },
      [assignment.mode]: assignment[assignment.mode],
      ...(assignment.deviceGroups.length
        ? { deviceGroups: assignment.deviceGroups }
        : {}),
      ...((policy?.payloadVersion ?? policy?.policyPayloadVersion)
        ? {
            payloadVersion:
              policy?.payloadVersion ?? policy?.policyPayloadVersion,
          }
        : {}),
      ...(policy?.correctiveActions
        ? { correctiveActions: policy.correctiveActions }
        : {}),
    };
    try {
      await savePolicy(data, mode === "edit" ? policyId : undefined);
      if (mode === "edit")
        void policyAction(active ? "activate" : "deactivate", [
          Number(policyId),
        ]).catch(() => {
          /* Reference fire-and-forget keeps the update outcome. 401 is global. */
        });
      setOutcome("success");
      setStep(5);
    } catch (error) {
      setError(actionFailure(error, t("policySaveFailure")).message);
      setOutcome("error");
      setStep(5);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <PageHeader
        title={title}
        breadcrumbs={[
          { label: t("policies"), to: "/policies" },
          { label: mode === "add" ? t("add_policy") : title },
        ]}
        description={mode === "add" ? t("label_policyDescription") : undefined}
        help={
          mode === "add" ? (
            <Text size="sm">
              {t("label_needHelp")} {t("label_read")}{" "}
              <DocumentationLink path="policies">
                {t("label_policyDocumentation")}
              </DocumentationLink>
            </Text>
          ) : undefined
        }
      />
      <Paper p="xl">
        <Stack gap="xl">
          <Stepper
            active={step - (mode === "add" ? 0 : 1)}
            size="xs"
            allowNextStepsSelect={false}
          >
            {shown.map((label) => (
              <Stepper.Step key={label} label={t(label)} />
            ))}
          </Stepper>
          {step === 0 ? (
            <SelectPlatform
              value={deviceType}
              change={(platform) => {
                if (deviceType !== platform) {
                  setDeviceType(platform);
                  setSchema(undefined);
                  setFeatures([]);
                }
              }}
              next={() => setStep(1)}
            />
          ) : step === 1 ? (
            <ConfigureProfile
              key={deviceType}
              deviceType={deviceType}
              stored={policy?.profile.profileFeaturesList}
              schema={schema}
              onSchema={setSchema}
              back={mode === "add" ? () => setStep(0) : undefined}
              continueToNext={(value) => {
                setFeatures(value);
                setStep(2);
              }}
            />
          ) : step === 2 ? (
            <SelectPolicyType
              type={policyType}
              legacy={!!policy && !policy.policyPayloadVersion}
              features={features}
              setType={(type) => {
                setPolicyType(type);
                if (type === "CORRECTIVE")
                  updateFeatures(
                    features.map((feature) => ({
                      ...feature,
                      correctiveActions: undefined,
                    })),
                  );
              }}
              setFeatures={updateFeatures}
              back={() => setStep(1)}
              next={() => setStep(3)}
            />
          ) : step === 3 ? (
            <AssignGroups
              value={assignment}
              change={setAssignment}
              back={() => setStep(2)}
              next={() => setStep(4)}
            />
          ) : step === 4 ? (
            <Publish
              name={name}
              description={description}
              change={(name, description) => {
                setName(name);
                setDescription(description);
              }}
              busy={busy}
              back={() => setStep(3)}
              save={(active) => void save(active)}
              error={error}
            />
          ) : (
            <Center mih={300}>
              <Stack align="center">
                {outcome === "success" ? (
                  <IconCircleCheck size={72} color="#52c41a" />
                ) : (
                  <IconCircleX size={72} color="#e74c3c" />
                )}
                {outcome === "success" ? (
                  <Title order={4}>
                    {t(
                      outcome === "success"
                        ? mode === "edit"
                          ? "policyUpdatedSuccess"
                          : mode === "duplicate"
                            ? "policyDuplicatedSuccess"
                            : "policyAddedSuccess"
                        : "policySaveFailure",
                    )}
                  </Title>
                ) : (
                  <Text>{t("policySaveFailure")}</Text>
                )}
                {error && error !== t("policySaveFailure") && (
                  <Text c="red">{error}</Text>
                )}
                {outcome === "success" ? (
                  <Button component={Link} to="/policies">
                    {t("goToPolicies")}
                  </Button>
                ) : (
                  <Button
                    onClick={() => {
                      setOutcome(undefined);
                      setStep(4);
                    }}
                  >
                    {t("label_tryAgain")}
                  </Button>
                )}
              </Stack>
            </Center>
          )}
        </Stack>
      </Paper>
    </>
  );
}
