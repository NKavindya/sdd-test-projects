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
  Accordion,
  Checkbox,
  NumberInput,
  Select,
  Stack,
  TagsInput,
  Text,
  TextInput,
  Textarea,
  Title,
} from "@mantine/core";
import { useTranslation } from "react-i18next";
import type { AdmxNamespace } from "../../../../services/policies/types";
export default function Admx({
  namespaces,
  disabled,
  errors,
  update,
}: {
  namespaces: AdmxNamespace[];
  disabled: boolean;
  errors: Record<string, string>;
  update: (namespaces: AdmxNamespace[]) => void;
}) {
  const { t } = useTranslation();
  return (
    <Accordion multiple>
      {[...namespaces]
        .sort((a, b) =>
          t(a.label ?? a.namespace ?? a.policyArea).localeCompare(
            t(b.label ?? b.namespace ?? b.policyArea),
          ),
        )
        .map((namespace) => (
          <Accordion.Item
            key={namespace.policyArea}
            value={namespace.policyArea}
          >
            <Accordion.Control>
              {t(
                namespace.label ?? namespace.namespace ?? namespace.policyArea,
              )}
            </Accordion.Control>
            <Accordion.Panel>
              <Stack>
                {namespace.policies.map((policy, p) => (
                  <Stack
                    key={policy.name}
                    p="md"
                    style={{ borderBottom: "1px solid #ddd" }}
                  >
                    <Title order={5}>
                      {t(policy.displayName ?? policy.name)}
                    </Title>
                    {policy.description && (
                      <Text size="sm">{t(policy.description)}</Text>
                    )}
                    {policy.supportedOn && (
                      <Text size="sm">
                        {t("supportedOn")}: {t(policy.supportedOn)}
                      </Text>
                    )}
                    <Select
                      aria-label={
                        t(policy.displayName ?? policy.name) + " " + t("status")
                      }
                      value={policy.status ?? "NOT_CONFIGURED"}
                      disabled={disabled}
                      data={["ENABLED", "DISABLED", "NOT_CONFIGURED"].map(
                        (value) => ({ value, label: t("admx_" + value) }),
                      )}
                      onChange={(value) =>
                        update(
                          namespaces.map((ns) =>
                            ns.policyArea === namespace.policyArea
                              ? {
                                  ...ns,
                                  isActivePolicy: true,
                                  policies: ns.policies.map((old, pi) =>
                                    pi === p
                                      ? {
                                          ...old,
                                          status: value ?? "NOT_CONFIGURED",
                                          isActivePolicy:
                                            value !== "NOT_CONFIGURED",
                                        }
                                      : old,
                                  ),
                                }
                              : ns,
                          ),
                        )
                      }
                    />
                    {policy.status === "ENABLED" && (
                      <>
                        <Text fw={500}>{t("options")}</Text>
                        {policy.elements?.map((element, e) => {
                          const label = t(element.label ?? element.name);
                          const error =
                            errors[
                              namespace.policyArea +
                                "/" +
                                policy.name +
                                "/" +
                                (element.id ?? element.name)
                            ];
                          const set = (value: unknown) =>
                            update(
                              namespaces.map((ns) =>
                                ns.policyArea === namespace.policyArea
                                  ? {
                                      ...ns,
                                      policies: ns.policies.map((old, pi) =>
                                        pi === p
                                          ? {
                                              ...old,
                                              elements: old.elements?.map(
                                                (prior, ei) =>
                                                  ei === e
                                                    ? { ...prior, value }
                                                    : prior,
                                              ),
                                            }
                                          : old,
                                      ),
                                    }
                                  : ns,
                              ),
                            );
                          const common = {
                            label,
                            disabled,
                            error: error ? t(error) : undefined,
                            required: element.required || element.isRequired,
                          };
                          return element.type === "BOOLEAN" ? (
                            <Checkbox
                              key={element.name}
                              label={label}
                              disabled={disabled}
                              checked={String(element.value) === "true"}
                              onChange={(event) =>
                                set(event.currentTarget.checked)
                              }
                            />
                          ) : element.type === "DECIMAL" ? (
                            <NumberInput
                              {...common}
                              key={element.name}
                              value={
                                typeof element.value === "number"
                                  ? element.value
                                  : String(element.value ?? "")
                              }
                              onChange={set}
                            />
                          ) : element.type === "MULTI_TEXT" ? (
                            <Textarea
                              {...common}
                              key={element.name}
                              value={String(element.value ?? "")}
                              onChange={(event) =>
                                set(event.currentTarget.value)
                              }
                            />
                          ) : element.type === "LIST" ? (
                            <TagsInput
                              {...common}
                              key={element.name}
                              value={
                                Array.isArray(element.value)
                                  ? element.value.map(String)
                                  : []
                              }
                              onChange={set}
                            />
                          ) : (
                            <TextInput
                              {...common}
                              key={element.name}
                              value={String(element.value ?? "")}
                              onChange={(event) =>
                                set(event.currentTarget.value)
                              }
                            />
                          );
                        })}
                      </>
                    )}
                  </Stack>
                ))}
              </Stack>
            </Accordion.Panel>
          </Accordion.Item>
        ))}
    </Accordion>
  );
}
