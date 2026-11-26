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
import {
  widgetType,
  type PolicyItem,
  type Content,
  type PolicySchema,
  type ProfileFeature,
  type AdmxNamespace,
} from "./types";
export const empty = (value: unknown) =>
  value === undefined ||
  value === null ||
  value === "" ||
  (Array.isArray(value) && value.length === 0);
export const record = (value: unknown): Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
export function visible(
  node: {
    isHidden?: boolean;
    conditions?: { key: string; values: unknown[] }[];
  },
  siblings: PolicyItem[],
) {
  return (
    !node.isHidden &&
    (node.conditions ?? []).every((condition) => {
      const value = siblings.find((item) => item.key === condition.key)?.value;
      return Array.isArray(value)
        ? condition.values.some((candidate) => value.includes(candidate))
        : condition.values.some((x) => String(x) === String(value));
    })
  );
}
export function atPath(root: unknown, path: string | undefined) {
  let value: unknown = root;
  for (const part of (path ?? "").split("/").filter(Boolean)) {
    if (["__proto__", "constructor", "prototype"].includes(part))
      return undefined;
    const [key, filter] = part.split("?");
    value = record(value)[key];
    if (filter && Array.isArray(value)) {
      const [field, expected] = filter.split("=");
      value = value.find((row) => String(record(row)[field]) === expected);
    }
  }
  return value;
}
export function mergeContent(
  content: Content,
  stored: Record<string, unknown>,
): Content {
  return {
    ...content,
    items: content.items?.map((item) => {
      if (!(item.key in stored)) return item;
      let value = stored[item.key];
      if (
        ["suspendedApps", "resumeApps"].includes(item.key) &&
        Array.isArray(value)
      )
        value = value.map((packageName) => ({ packageName }));
      if (item.key === "forceAppUninstallOfCategory" && Array.isArray(value))
        value = value.map((category, key) => ({ key, category }));
      if (
        ["forceAppUninstall", "forceAppUninstallFromPlaystore"].includes(
          item.key,
        ) &&
        typeof value === "boolean"
      )
        value = String(value);
      return { ...item, value, error: undefined };
    }),
    subContents: content.subContents?.map((sub) =>
      mergeContent(sub, record(stored[sub.key ?? ""])),
    ),
  };
}
export function normalizeSchema(schema: PolicySchema): PolicySchema {
  const array = <T>(value: T[] | undefined): T[] =>
    Array.isArray(value) ? value : [];
  const content = (value: Content | undefined): Content => ({
    ...value,
    items: array(value?.items),
    subContents: array(value?.subContents).map(content),
  });
  return {
    ...schema,
    policies: array(schema?.policies).map((panel) => ({
      ...panel,
      key: panel.key ?? panel.name,
      features: array(panel.features).map((feature) => ({
        ...feature,
        content: content(feature.content),
      })),
    })),
    admxPolicies: array(schema?.admxPolicies).map((namespace) => ({
      ...namespace,
      policies: array(namespace.policies),
    })),
  };
}
export function mergeSchema(
  schema: PolicySchema,
  features: ProfileFeature[] = [],
  viewOnly = false,
): PolicySchema {
  const result = normalizeSchema(structuredClone(schema));
  result.policies = result.policies.map((panel) => ({
    ...panel,
    isActivePolicy: panel.features.some((feature) =>
      features.some((f) => f.featureCode === feature.featureCode),
    ),
    features: panel.features.map((feature) => {
      const stored = features.find(
        (f) => f.featureCode === feature.featureCode,
      );
      if (!stored) return feature;
      let content = stored.content;
      if (typeof content === "string") {
        try {
          content = JSON.parse(content);
        } catch {
          content = {};
        }
      }
      return {
        ...feature,
        content: mergeContent(feature.content, record(content)),
        correctiveActions:
          stored.correctiveActions ?? feature.correctiveActions,
      };
    }),
  }));
  result.admxPolicies = (result.admxPolicies ?? []).map((namespace) => {
    const stored = features.find((f) => f.featureCode === namespace.policyArea);
    let values = stored?.content;
    if (typeof values === "string") {
      try {
        values = JSON.parse(values);
      } catch {
        values = [];
      }
    }
    return {
      ...namespace,
      isActivePolicy: !!stored,
      policies: namespace.policies.map((policy) => {
        const value = Array.isArray(values)
          ? record(values.find((v) => record(v).name === policy.name))
          : {};
        const found = Object.keys(value).length > 0;
        const data = record(value.data);
        return {
          ...policy,
          isActivePolicy: found,
          status: found ? String(value.status) : "NOT_CONFIGURED",
          elements: policy.elements?.map((element) => {
            const raw = data[element.id ?? element.name];
            const obj = record(raw);
            return {
              ...element,
              value:
                element.type === "LIST"
                  ? String(obj.values ?? raw ?? "")
                      .split(";")
                      .filter(Boolean)
                  : (obj.value ?? raw ?? element.value),
            };
          }),
        };
      }),
    };
  });
  if (viewOnly) {
    result.policies = result.policies.filter((p) => p.isActivePolicy);
    result.admxPolicies = result.admxPolicies
      .filter((p) => p.isActivePolicy)
      .map((n) => ({
        ...n,
        policies: n.policies.filter((p) => p.isActivePolicy),
      }));
  }
  return result;
}
export interface ProfileResult {
  features: ProfileFeature[];
  errors: Record<string, string>;
}
export function validateRules(
  value: unknown,
  rules: PolicyItem["input"],
): string | undefined {
  for (const rule of rules?.rules ?? []) {
    try {
      if (!new RegExp(rule.logic).test(String(value ?? "")))
        return rule.validationMessage;
    } catch {
      return "schemaValidationUnavailable";
    }
  }
}
export function buildProfile(
  schema: PolicySchema,
  deviceType: string,
): ProfileResult {
  const errors: Record<string, string> = {};
  const features: ProfileFeature[] = [];
  function contentPayload(
    content: Content,
    path: string,
  ): Record<string, unknown> {
    const output: Record<string, unknown> = {};
    for (const item of content.items ?? []) {
      const itemPath = path + "/" + item.key;
      if (
        !visible(item, content.items ?? []) ||
        !widgetType(item) ||
        widgetType(item) === "text"
      )
        continue;
      let value = item.value;
      const kind = widgetType(item);
      if (item.error && Object.keys(item.error).length)
        errors[itemPath] =
          typeof item.error === "string" ? item.error : "allRequiredFields";
      if ((item.isRequired || item.isNoneEmptyTable) && empty(value))
        errors[itemPath] =
          kind === "table" ? "allRequiredFields" : "fieldRequired";
      if (kind === "table") {
        const rows = Array.isArray(value) ? value : [];
        const columns = item.table?.columns ?? [];
        for (const [index, row] of rows.entries()) {
          const data = record(row);
          for (const column of columns) {
            if (column.isRequired && empty(data[column.key]))
              errors[itemPath + "/" + index + "/" + column.key] =
                "allTableFields";
          }
          if (item.key === "restricted-applications" && empty(data.packageName))
            errors[itemPath + "/" + index] = "packageRequired";
          if (
            item.key === "enterpriseFactoryResetProtectionEmailInfo" &&
            (empty(data.email) || empty(data.accountId))
          )
            errors[itemPath + "/" + index] = "frpPairRequired";
        }
        value = rows.map((row, index) => {
          const data = { ...record(row) };
          for (const column of columns) {
            const kind = widgetType(column);
            let cell = data[column.key];
            if (kind === "checkbox") cell = String(cell) === "true";
            if (
              column.nullableValue !== undefined &&
              cell === column.nullableValue
            )
              cell = null;
            else if (column.input?.type === "int" && !empty(cell)) {
              cell = parseInt(String(cell), 10);
              if (!Number.isFinite(cell))
                errors[itemPath + "/" + index + "/" + column.key] =
                  "invalidNumber";
            }
            if (cell !== undefined) data[column.key] = cell;
          }
          return data;
        });
        if (
          item.isNoneEmptyTable &&
          (!rows.length ||
            (rows.length === 1 && Object.values(record(rows[0])).every(empty)))
        )
          errors[itemPath] = "allRequiredFields";
        if (item.key === "enterpriseFactoryResetProtectionEmailInfo") {
          if (!rows.length) errors[itemPath] = "frpPairRequired";
          for (const field of ["email", "accountId"]) {
            const entries = rows
              .map((r) => record(r)[field])
              .filter((v) => !empty(v));
            if (new Set(entries).size !== entries.length)
              errors[itemPath] =
                field === "email" ? "duplicateEmail" : "duplicateUserId";
          }
        }
      }
      if (kind === "checkbox") value = String(value) === "true";
      if (item.nullableValue !== undefined && value === item.nullableValue)
        value = null;
      else if (
        kind === "input" &&
        item.input?.type === "int" &&
        !empty(value)
      ) {
        value = parseInt(String(value), 10);
        if (!Number.isFinite(value)) errors[itemPath] = "invalidNumber";
      }
      if (kind === "inputList" && value === "") value = [];
      if (value !== undefined) output[item.key] = value;
    }
    for (const child of content.subContents ?? []) {
      if (child.key && visible(child, content.items ?? []))
        output[child.key] = contentPayload(child, path + "/" + child.key);
    }
    return output;
  }
  for (const panel of schema.policies) {
    if (!panel.isActivePolicy) continue;
    for (const feature of panel.features)
      features.push({
        featureCode: feature.featureCode,
        deviceType,
        content: contentPayload(feature.content, feature.featureCode),
        ...(feature.correctiveActions
          ? { correctiveActions: feature.correctiveActions }
          : {}),
      });
  }
  for (const namespace of schema.admxPolicies ?? []) {
    if (!namespace.isActivePolicy) continue;
    const content = admxPayload(namespace, errors);
    if (content.length)
      features.push({ featureCode: namespace.policyArea, deviceType, content });
  }
  return { features, errors };
}
export function admxPayload(
  namespace: AdmxNamespace,
  errors: Record<string, string>,
) {
  return namespace.policies
    .filter((p) => p.isActivePolicy && p.status !== "NOT_CONFIGURED")
    .map((policy) => {
      const data: Record<string, unknown> = {};
      for (const element of policy.elements ?? []) {
        const key = element.id ?? element.name;
        if (
          policy.status === "ENABLED" &&
          (element.required || element.isRequired) &&
          ["TEXT", "MULTI_TEXT"].includes(element.type) &&
          empty(element.value)
        )
          errors[namespace.policyArea + "/" + policy.name + "/" + key] =
            "fieldRequired";
        if (element.type === "LIST")
          data[key] = {
            values: Array.isArray(element.value)
              ? element.value.join(";")
              : String(element.value ?? ""),
          };
        else data[key] = { value: element.value };
      }
      return {
        name: policy.name,
        status: policy.status ?? "NOT_CONFIGURED",
        ...(Object.keys(data).length ? { data } : {}),
      };
    });
}
export function normalizeFeatures(
  features: ProfileFeature[],
): ProfileFeature[] {
  return features.map((feature) => {
    if (feature.featureCode !== "APP-RESTRICTION") return feature;
    const content = { ...record(feature.content) };
    for (const key of ["forceAppUninstall", "forceAppUninstallFromPlaystore"])
      if (key in content) content[key] = String(content[key]) === "true";
    for (const key of ["suspendedApps", "resumeApps"])
      if (Array.isArray(content[key]))
        content[key] = content[key].map((value) =>
          typeof value === "string" ? value : record(value).packageName,
        );
    if (Array.isArray(content.forceAppUninstallOfCategory))
      content.forceAppUninstallOfCategory =
        content.forceAppUninstallOfCategory.map((value) =>
          typeof value === "string" ? value : record(value).category,
        );
    return { ...feature, content };
  });
}
export function tableDefaults(item: PolicyItem) {
  if (item.key === "restricted-applications")
    return { appName: "", packageName: "" };
  return Object.fromEntries(
    (item.table?.columns ?? []).map((column) => [
      column.key,
      ["appsNetworkUsageData", "appsScreenUsageData"].includes(item.key)
        ? (column.value ?? "")
        : "",
    ]),
  );
}
export function editTableCell(
  item: PolicyItem,
  row: Record<string, unknown>,
  column: PolicyItem,
  value: unknown,
) {
  if (item.key === "restricted-applications" && typeof value === "object")
    return record(value);
  const result = { ...row, [column.key]: value };
  for (const key of item.key === "appsNetworkUsageData"
    ? ["allowedDataType", "periodTimeType", "networkType"]
    : item.key === "appsScreenUsageData"
      ? ["allowedTimeType", "periodTimeType"]
      : []) {
    if (empty(result[key]))
      result[key] = item.table?.columns?.find((c) => c.key === key)?.value;
  }
  return result;
}

export function hasContentErrors(content: Content): boolean {
  return (
    (content.items ?? []).some(
      (item) =>
        visible(item, content.items ?? []) &&
        !!item.error &&
        (typeof item.error === "string"
          ? !!item.error
          : Object.keys(item.error).length > 0),
    ) ||
    (content.subContents ?? []).some(
      (child) => visible(child, content.items ?? []) && hasContentErrors(child),
    )
  );
}
