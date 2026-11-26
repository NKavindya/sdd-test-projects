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
import { useRef, useState } from "react";
import {
  Button,
  Group,
  Select,
  Stack,
  TagsInput,
  Textarea,
  TextInput,
} from "@mantine/core";
import { useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  emptyGeoMail,
  geoMailError,
  geoMailPayload,
  type GeoMail,
} from "../../../services/platform/geoAlerts";
import type { ConfigurationEntry } from "../../../services/platform/configuration";
export default function GeoAlertConfiguration({
  entries,
  busy,
  save,
}: {
  entries: ConfigurationEntry[];
  busy: boolean;
  save: (v: Record<string, unknown>) => Promise<boolean>;
}) {
  const { t } = useTranslation();
  const [params] = useSearchParams();
  const lookup = useRef(
    Object.fromEntries(entries.map((e) => [e.name, e.value])),
  );
  const hydrate = (policy: string): GeoMail => {
    try {
      return lookup.current[policy]
        ? { ...emptyGeoMail, ...JSON.parse(String(lookup.current[policy])) }
        : emptyGeoMail;
    } catch {
      return emptyGeoMail;
    }
  };
  const [policy, setPolicy] = useState(
    params.get("actionType")?.toUpperCase() ?? "",
  );
  const [values, setValues] = useState(() => hydrate(policy));
  const [invalid, setInvalid] = useState(false);
  const errors = geoMailError(values);
  const change = <K extends keyof GeoMail>(name: K, value: GeoMail[K]) =>
    setValues((v) => ({ ...v, [name]: value }));
  return (
    <form
      noValidate
      className="directory-form"
      onSubmit={(e) => {
        e.preventDefault();
        if (!policy) return;
        setInvalid(true);
        if (!Object.values(errors).some(Boolean))
          void save(geoMailPayload(policy, values));
      }}
    >
      <Stack maw={760} mx="auto">
        <Select
          w={200}
          mx="auto"
          aria-label={t("gaSelectPolicy")}
          placeholder={t("gaSelectPolicy")}
          searchable
          data={[
            { value: "GEO_FENCE_IN", label: "GEO FENCE IN" },
            { value: "GEO_FENCE_OUT", label: "GEO FENCE Out" },
          ]}
          value={policy || null}
          onChange={(value) => {
            const next = value ?? "";
            setPolicy(next);
            setValues(hydrate(next));
            setInvalid(false);
          }}
        />
        <TagsInput
          label={t("gaReceivers")}
          aria-label={t("gaReceivers")}
          splitChars={[","]}
          value={values.mailReceivers}
          onChange={(v) => change("mailReceivers", v)}
          disabled={!policy}
          error={
            invalid && errors.mailReceivers
              ? t(errors.mailReceivers)
              : undefined
          }
        />
        <TextInput
          label={t("gaSubject")}
          aria-label={t("gaSubject")}
          placeholder={t("gaSubjectPlaceholder")}
          value={values.mailSubject}
          onChange={(e) => change("mailSubject", e.currentTarget.value)}
          disabled={!policy}
          error={
            invalid && errors.mailSubject ? t(errors.mailSubject) : undefined
          }
        />
        <Textarea
          label={t("gaBody")}
          aria-label={t("gaBody")}
          rows={4}
          value={values.mailBody}
          onChange={(e) => change("mailBody", e.currentTarget.value)}
          disabled={!policy}
          error={invalid && errors.mailBody ? t(errors.mailBody) : undefined}
        />
        <Group justify="end">
          <Button type="submit" loading={busy}>
            {t("save")}
          </Button>
        </Group>
      </Stack>
    </form>
  );
}
