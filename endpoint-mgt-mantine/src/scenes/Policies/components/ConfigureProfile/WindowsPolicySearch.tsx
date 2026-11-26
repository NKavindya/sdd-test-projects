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
import { useEffect, useRef, useState } from "react";
import { useDebouncedValue } from "@mantine/hooks";
import { Alert, Stack, TagsInput } from "@mantine/core";
import { useTranslation } from "react-i18next";
import { getPolicySchema } from "../../../../services/api/policies";
import { mergeSchema } from "../../../../services/policies/engine";
import type { PolicySchema } from "../../../../services/policies/types";
type Selections = NonNullable<PolicySchema["keywordSelections"]>;
export default function WindowsPolicySearch({
  initial = {},
  update,
  selectPanel,
}: {
  initial?: Selections;
  update: (updater: (previous: PolicySchema) => PolicySchema) => void;
  selectPanel: (key: string) => void;
}) {
  const { t } = useTranslation();
  const [search, setSearch] = useState("");
  const [keywords, setKeywords] = useState<string[]>(Object.keys(initial));
  const [keyword] = useDebouncedValue(search, 500);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [commitLoading, setCommitLoading] = useState(false);
  const [found, setFound] = useState<PolicySchema>();
  const [error, setError] = useState(false);
  const selections = useRef<Selections>({ ...initial });
  const selectedKeywords = useRef<string[]>(Object.keys(initial));
  const requests = useRef(new Set<AbortController>());
  useEffect(() => {
    const active = requests.current;
    return () => active.forEach((controller) => controller.abort());
  }, []);
  useEffect(() => {
    if (!keyword) {
      setPreviewLoading(false);
      return;
    }
    const controller = new AbortController();
    setPreviewLoading(true);
    getPolicySchema("windows", keyword, controller.signal)
      .then((value) => {
        if (!controller.signal.aborted) setFound(value);
      })
      .catch(() => {
        if (!controller.signal.aborted) setError(true);
      })
      .finally(() => {
        if (!controller.signal.aborted) setPreviewLoading(false);
      });
    return () => controller.abort();
  }, [keyword]);
  function select(values: string[]) {
    const added = values.filter((value) => !keywords.includes(value));
    const removed = keywords.filter((value) => !values.includes(value));
    selectedKeywords.current = values;
    setKeywords(values);
    const keepGeneral = new Set(
      values.flatMap((value) => selections.current[value]?.general ?? []),
    );
    const keepAdmx = new Set(
      values.flatMap((value) => selections.current[value]?.admx ?? []),
    );
    const removeGeneral = new Set(
      removed.flatMap((value) => selections.current[value]?.general ?? []),
    );
    const removeAdmx = new Set(
      removed.flatMap((value) => selections.current[value]?.admx ?? []),
    );
    update((previous) => ({
      ...previous,
      keywordSelections: Object.fromEntries(
        Object.entries(previous.keywordSelections ?? {}).filter(([key]) =>
          values.includes(key),
        ),
      ),
      policies: previous.policies.filter(
        (panel) => !removeGeneral.has(panel.key) || keepGeneral.has(panel.key),
      ),
      admxPolicies: previous.admxPolicies?.filter(
        (namespace) =>
          !removeAdmx.has(namespace.policyArea) ||
          keepAdmx.has(namespace.policyArea),
      ),
    }));
    for (const word of added) {
      const controller = new AbortController();
      requests.current.add(controller);
      setCommitLoading(true);
      setError(false);
      getPolicySchema("windows", word, controller.signal)
        .then((raw) => {
          if (
            controller.signal.aborted ||
            !selectedKeywords.current.includes(word)
          )
            return;
          const result = mergeSchema(raw);
          const general = new Set(result.policies.map((panel) => panel.key));
          const admx = new Set(
            result.admxPolicies?.map((namespace) => namespace.policyArea),
          );
          const keys = { general: [...general], admx: [...admx] };
          selections.current[word] = keys;
          update((previous) => ({
            ...previous,
            keywordSelections: { ...previous.keywordSelections, [word]: keys },
            policies: [
              ...previous.policies.map((panel) =>
                general.has(panel.key)
                  ? { ...panel, isActivePolicy: true }
                  : panel,
              ),
              ...result.policies
                .filter(
                  (panel) =>
                    !previous.policies.some((old) => old.key === panel.key),
                )
                .map((panel) => ({ ...panel, isActivePolicy: true })),
            ],
            admxPolicies: [
              ...(previous.admxPolicies ?? []),
              ...(result.admxPolicies ?? []).filter(
                (namespace) =>
                  !previous.admxPolicies?.some(
                    (old) => old.policyArea === namespace.policyArea,
                  ),
              ),
            ],
          }));
          if (result.policies[0]) selectPanel(result.policies[0].key);
        })
        .catch(() => {
          if (!controller.signal.aborted) setError(true);
        })
        .finally(() => {
          requests.current.delete(controller);
          setCommitLoading(requests.current.size > 0);
        });
    }
  }
  return (
    <Stack gap="sm">
      <TagsInput
        label={t("searchPolicyKeyword")}
        value={keywords}
        data={Array.from(
          new Set([
            ...(found?.policies ?? []).map((panel) => panel.key),
            ...(found?.admxPolicies ?? []).map(
              (namespace) =>
                namespace.label ?? namespace.namespace ?? namespace.policyArea,
            ),
          ]),
        )}
        searchValue={search}
        onSearchChange={setSearch}
        disabled={previewLoading || commitLoading}
        onChange={select}
      />
      {error && <Alert color="red">{t("policySchemaLoadError")}</Alert>}
    </Stack>
  );
}
