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
import { Center, Loader, Stack, Text } from "@mantine/core";
import { useTranslation } from "react-i18next";
import { useAndroidEnterprise } from "../hooks/useAndroidEnterprise";
import type { ConfigurationEntry } from "../../../services/platform/configuration";
import EnterpriseSignup from "./EnterpriseSignup";
import EnterpriseActive from "./EnterpriseActive";
export default function AndroidEnterprise({
  entries,
  save,
}: {
  entries: ConfigurationEntry[];
  save: (values: Record<string, unknown>) => Promise<boolean>;
}) {
  const { t } = useTranslation();
  const flow = useAndroidEnterprise(entries, save);
  return flow.checking || flow.completing ? (
    <Center mih={250}>
      <Stack align="center">
        <Loader />
        <Text>{t(flow.completing ? "afwProgress" : "afwLoading")}</Text>
      </Stack>
    </Center>
  ) : (
    <Stack maw={780} mx="auto">
      {flow.configured ? (
        <EnterpriseActive flow={flow} />
      ) : (
        <EnterpriseSignup flow={flow} />
      )}
    </Stack>
  );
}
