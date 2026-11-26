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
import { Loader } from "@mantine/core";
import { useAbmConfiguration } from "../hooks/useAbmConfiguration";
import ConfigurationFields from "./ConfigurationFields";
import { iosAbmFields } from "../../../services/platform/iosAbm";
export default function IosAbm() {
  const flow = useAbmConfiguration();
  if (flow.loading) return <Loader />;
  if (flow.error) return null;
  return (
    <ConfigurationFields
      entries={Object.entries(flow.value ?? {}).map(([name, value]) => ({
        name,
        value,
      }))}
      fields={iosAbmFields}
      busy={flow.busy}
      save={flow.save}
    />
  );
}
