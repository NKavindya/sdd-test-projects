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
import { Paper, Stack, Stepper } from "@mantine/core";
import { useTranslation } from "react-i18next";
import { useSession } from "../../contexts/SessionContext";
import { Permission } from "../../components/feedback";
import PageHeader from "../../components/PageHeader";
import { useAddGroup } from "./hooks/useAddGroup";
import TypeStep from "./components/TypeStep";
import DetailsStep from "./components/DetailsStep";
import RolesStep from "./components/RolesStep";
import FinishStep from "./components/FinishStep";
export default function AddGroup() {
  return useSession().can([["gm:admin:groups:add", "gm:groups:add"]]) ? (
    <AddGroupContent />
  ) : (
    <Permission />
  );
}
function AddGroupContent() {
  const { t } = useTranslation();
  const flow = useAddGroup();
  return (
    <>
      <PageHeader
        title={t("addGroup")}
        breadcrumbs={[
          { label: t("groups"), to: "/groups" },
          { label: t("addGroup") },
        ]}
      />
      <Paper p="xl" px={{ base: 16, sm: 70 }}>
        <Stack maw={1300} mx="auto">
          <Stepper active={flow.step} allowNextStepsSelect={false} mb="lg">
            {["type", "details", "roles", "finish"].map((key) => (
              <Stepper.Step key={key} label={t(key)} />
            ))}
          </Stepper>
          <Paper withBorder p="lg">
            {flow.step === 0 ? (
              <TypeStep
                type={flow.type}
                onType={flow.setType}
                parent={flow.parent}
                onParent={flow.setParent}
                groups={flow.resource.value?.list ?? []}
                loading={flow.resource.loading}
                onContinue={() => flow.setStep(1)}
              />
            ) : flow.step === 1 ? (
              <DetailsStep
                owner={flow.session.username}
                name={flow.name}
                description={flow.description}
                onName={flow.setName}
                onDescription={flow.setDescription}
                onBack={() => flow.setStep(0)}
                onContinue={() => flow.setStep(2)}
              />
            ) : flow.step === 2 ? (
              <RolesStep
                roles={flow.roles}
                options={flow.options}
                enabled={flow.canRoles}
                onChange={flow.setRoles}
                onBack={() => flow.setStep(1)}
                onContinue={() => void flow.finish()}
              />
            ) : (
              <FinishStep result={flow.result} onBack={() => flow.setStep(2)} />
            )}
          </Paper>
        </Stack>
      </Paper>
    </>
  );
}
