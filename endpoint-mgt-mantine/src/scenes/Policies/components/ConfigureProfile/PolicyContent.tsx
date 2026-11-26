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
import { Stack } from "@mantine/core";
import { visible } from "../../../../services/policies/engine";
import type {
  Content,
  PolicyFeature,
} from "../../../../services/policies/types";
import Widget from "./Widget";
export function PolicyContent({
  content,
  path,
  deviceType,
  disabled,
  errors,
  update,
}: {
  content: Content;
  path: string;
  deviceType: string;
  disabled: boolean;
  errors: Record<string, string>;
  update: (updater: (previous: Content) => Content) => void;
}) {
  return (
    <Stack gap="lg">
      {content.items?.map((item, index) =>
        visible(item, content.items ?? []) ? (
          <Widget
            key={item.key}
            item={item}
            deviceType={deviceType}
            disabled={disabled}
            error={
              errors[path + "/" + item.key] ??
              Object.entries(errors).find(([key]) =>
                key.startsWith(path + "/" + item.key + "/"),
              )?.[1] ??
              (typeof item.error === "string" ? item.error : undefined)
            }
            onChange={(value, error, fileName) =>
              update((previous) => ({
                ...previous,
                items: previous.items?.map((old, i) =>
                  i === index
                    ? { ...old, value, error }
                    : fileName && old.key === "fileName"
                      ? { ...old, value: fileName }
                      : old,
                ),
              }))
            }
          />
        ) : null,
      )}
      {content.subContents?.map((child, index) =>
        visible(child, content.items ?? []) ? (
          <PolicyContent
            key={child.key ?? index}
            content={child}
            path={path + "/" + child.key}
            deviceType={deviceType}
            disabled={disabled}
            errors={errors}
            update={(value) =>
              update((previous) => ({
                ...previous,
                subContents: previous.subContents?.map((old, i) =>
                  i === index ? value(old) : old,
                ),
              }))
            }
          />
        ) : null,
      )}
    </Stack>
  );
}
export function Feature({
  feature,
  ...props
}: {
  feature: PolicyFeature;
  deviceType: string;
  disabled: boolean;
  errors: Record<string, string>;
  update: (updater: (previous: PolicyFeature) => PolicyFeature) => void;
}) {
  return (
    <PolicyContent
      {...props}
      content={feature.content}
      path={feature.featureCode}
      update={(updater) =>
        props.update((previous) => ({
          ...previous,
          content: updater(previous.content),
        }))
      }
    />
  );
}
