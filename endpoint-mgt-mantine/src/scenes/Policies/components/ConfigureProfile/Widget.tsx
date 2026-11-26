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
import { useEffect, useId, useRef, useState } from "react";
import {
  Checkbox,
  Radio,
  Select,
  Stack,
  Text,
  TextInput,
  Textarea,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { useTranslation } from "react-i18next";
import {
  atPath,
  record,
  validateRules,
} from "../../../../services/policies/engine";
import {
  widgetType,
  type PolicyItem,
} from "../../../../services/policies/types";
import {
  invokeWidget,
  UnmappedWidgetEndpoint,
} from "../../../../services/policies/runtimeTransport";
import WidgetChrome from "./WidgetChrome";
import PolicySelect from "./PolicySelect";
import PolicyTable from "./PolicyTable";
import InputList from "./InputList";
import FileWidget from "./FileWidget";
import ApiTable from "./ApiTable";
export interface WidgetProps {
  item: PolicyItem;
  disabled: boolean;
  deviceType: string;
  error?: string;
  onChange: (value: unknown, error?: string, fileName?: string) => void;
}
export default function Widget(props: WidgetProps) {
  const { item, disabled, error, onChange } = props;
  const { t } = useTranslation();
  const errorId = useId();
  const [draft, setDraft] = useState(String(item.value ?? ""));
  const latest = useRef(onChange);
  useEffect(() => {
    latest.current = onChange;
  }, [onChange]);
  useEffect(() => setDraft(String(item.value ?? "")), [item.value]);
  const api = item.input?.apiUrl;
  const arrayPath = item.input?.arrayPath;
  const dataKey = item.input?.dataKey;
  useEffect(() => {
    if (!api || disabled) return;
    const controller = new AbortController();
    invokeWidget<unknown>(api, { signal: controller.signal })
      .then((value) => {
        const found = atPath(value, arrayPath);
        if (!controller.signal.aborted)
          latest.current(dataKey ? record(found)[dataKey] : found);
      })
      .catch((error) => {
        if (!controller.signal.aborted)
          notifications.show({
            color: "red",
            message: t(
              error instanceof UnmappedWidgetEndpoint
                ? "unmappedWidgetEndpoint"
                : "loadError",
            ),
          });
      });
    return () => controller.abort();
  }, [api, arrayPath, dataKey, disabled, t]);
  const kind = widgetType(item);
  if (!kind || item.isHidden) return null;
  const label = t(item.label ?? item.name ?? item.key);
  const message = error ? t(error) : undefined;
  let control;
  switch (kind) {
    case "input":
    case "TextArea": {
      const blur = (
        event: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>,
      ) => {
        const failure = validateRules(draft, item.input);
        onChange(draft, failure);
        if (failure) event.currentTarget.focus();
      };
      control =
        kind === "TextArea" ? (
          <Textarea
            aria-label={label}
            value={draft}
            disabled={disabled}
            error={message}
            errorProps={{ style: { display: "none" } }}
            aria-describedby={message ? errorId : undefined}
            onChange={(e) => setDraft(e.currentTarget.value)}
            onBlur={blur}
          />
        ) : (
          <TextInput
            aria-label={label}
            type={
              item.input?.type === "int"
                ? "number"
                : (item.input?.type ?? "text")
            }
            placeholder={t(item.input?.placeholderValue ?? "")}
            value={draft}
            disabled={disabled}
            error={message}
            errorProps={{ style: { display: "none" } }}
            aria-describedby={message ? errorId : undefined}
            onChange={(e) => setDraft(e.currentTarget.value)}
            onBlur={blur}
          />
        );
      break;
    }
    case "checkbox":
      control = (
        <Checkbox
          required={item.isRequired}
          label={label}
          checked={String(item.value) === "true"}
          disabled={disabled}
          onChange={(e) => onChange(e.currentTarget.checked)}
          error={message}
        />
      );
      break;
    case "select":
    case "searchInput":
    case "packageSearchInput":
      control = <PolicySelect {...props} />;
      break;
    case "radioGroup":
      control = (
        <Radio.Group
          aria-label={label}
          value={String(item.value ?? "")}
          onChange={(v) => onChange(v)}
          error={message}
        >
          <Stack>
            {item.radioGroup?.options?.map((option) => (
              <Radio
                key={String(option.definedValue)}
                value={String(option.definedValue)}
                label={t(option.displayingValue)}
                disabled={disabled}
              />
            ))}
          </Stack>
        </Radio.Group>
      );
      break;
    case "timeSelector": {
      const cfg = item.timeSelector ?? {};
      const start = Number(cfg.startOptionValue ?? 0);
      const end = Number(cfg.lastOptionValue ?? 1440);
      const diff = Number(cfg.valueDifference ?? 30);
      const count =
        diff > 0
          ? Math.min(
              1441,
              Math.floor(
                (end < start ? end + 1440 - start : end - start) / diff,
              ) + 1,
            )
          : 0;
      const options = Array.from({ length: count }, (_, i) => {
        const minutes = (start + i * diff) % 1440;
        return {
          value: String(minutes),
          label: `${Math.floor(minutes / 60) % 12 || 12}:${String(minutes % 60).padStart(2, "0")} ${minutes < 720 ? "AM" : "PM"}`,
        };
      }).filter(
        (option, index, array) =>
          array.findIndex((o) => o.value === option.value) === index,
      );
      control = (
        <Select
          aria-label={label}
          w={120}
          data={options}
          value={String(item.value ?? "")}
          disabled={disabled}
          error={message}
          onChange={(value) => onChange(value)}
        />
      );
      break;
    }
    case "table":
      control = <PolicyTable {...props} />;
      break;
    case "upload":
      control = <FileWidget {...props} />;
      break;
    case "apiTable":
      control = <ApiTable {...props} />;
      break;
    case "inputList":
      control = <InputList {...props} />;
      break;
    case "text":
      control = (
        <Stack gap="xs">
          {item.value !== undefined && item.value !== "" && (
            <Text fw={600}>{String(item.value)}</Text>
          )}
        </Stack>
      );
      break;
  }
  return (
    <WidgetChrome item={item} text={kind === "text"}>
      {control}
      {(kind === "input" || kind === "TextArea") && (
        <Text
          id={errorId}
          size="xs"
          c="red"
          mih={18}
          lh="18px"
          aria-live="polite"
        >
          {message ?? ""}
        </Text>
      )}
    </WidgetChrome>
  );
}
