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
  Group,
  Radio,
  Select,
  Stack,
  Tooltip,
} from "@mantine/core";
import { IconInfoCircle } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { useSession } from "../../../contexts/SessionContext";
import { useAsyncResource } from "../../../hooks/useAsyncResource";
import { allPolicies } from "../../../services/api/policies";
import { record } from "../../../services/policies/engine";
import type { ProfileFeature } from "../../../services/policies/types";
export default function SelectPolicyType({
  type,
  legacy = false,
  features,
  setType,
  setFeatures,
  back,
  next,
}: {
  type: "GENERAL" | "CORRECTIVE";
  legacy?: boolean;
  features: ProfileFeature[];
  setType: (type: "GENERAL" | "CORRECTIVE") => void;
  setFeatures: (features: ProfileFeature[]) => void;
  back: () => void;
  next: () => void;
}) {
  const { t } = useTranslation();
  const { config, can } = useSession();
  const [invalid, setInvalid] = useState(false);
  const capable = features.filter((feature) =>
    config.correctiveFeatureCodes.includes(feature.featureCode),
  );
  const result = useAsyncResource(
    useCallback(
      (signal: AbortSignal) =>
        can(["dm:policies:view"])
          ? allPolicies(signal)
          : Promise.resolve({ policies: [], count: 0 }),
      [can],
    ),
  );
  const options = (result.value?.policies ?? [])
    .filter((policy) => policy.policyType === "CORRECTIVE")
    .map((policy) => ({
      value: String(policy.profileId ?? policy.id),
      label: policy.policyName,
    }));
  return (
    <Stack>
      <Radio.Group
        value={type}
        onChange={(value) => setType(value as "GENERAL" | "CORRECTIVE")}
      >
        <Group>
          <Radio value="GENERAL" label={t("generalPolicy")} />
          <Radio value="CORRECTIVE" label={t("correctivePolicy")} />
        </Group>
      </Radio.Group>
      {!!result.error && <Alert color="red">{t("policiesLoadError")}</Alert>}

      {type === "GENERAL" &&
        capable.map((feature) => (
          <Select
            key={feature.featureCode}
            aria-label={t("selectCorrectivePolicy")}
            label={
              <Group component="span" gap={4}>
                {t("selectCorrectivePolicy")}
                <Tooltip label={t("correctivePolicyHint")}>
                  <IconInfoCircle
                    size={15}
                    tabIndex={0}
                    aria-label={t("correctivePolicyHint")}
                  />
                </Tooltip>
              </Group>
            }
            placeholder={t("label_none")}
            required
            disabled={result.loading || legacy}
            data={[{ value: "", label: t("label_none") }, ...options]}
            value={
              feature.correctiveActions?.[0]
                ? String(record(feature.correctiveActions[0]).policyId)
                : null
            }
            error={
              invalid && !feature.correctiveActions?.length
                ? t("fieldRequired")
                : undefined
            }
            onChange={(value) =>
              setFeatures(
                features.map((old) =>
                  old.featureCode === feature.featureCode
                    ? {
                        ...old,
                        correctiveActions: value
                          ? [{ actionType: "POLICY", policyId: Number(value) }]
                          : [],
                      }
                    : old,
                ),
              )
            }
          />
        ))}
      <Group justify="end">
        <Button variant="default" onClick={back}>
          {t("back")}
        </Button>
        <Button
          onClick={() => {
            if (
              type === "GENERAL" &&
              !legacy &&
              capable.some((feature) => !feature.correctiveActions?.length)
            ) {
              setInvalid(true);
              return;
            }
            next();
          }}
        >
          {t("continue")}
        </Button>
      </Group>
    </Stack>
  );
}
