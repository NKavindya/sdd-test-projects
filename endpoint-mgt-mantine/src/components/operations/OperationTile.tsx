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
import { useState } from "react";
import {
  Button,
  Group,
  Modal,
  Popover,
  Stack,
  Text,
  TextInput,
  Tooltip,
} from "@mantine/core";
import { IconSettings } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import type { Feature } from "../../services/api/types";
import {
  operationDefaults,
  operationParameters,
} from "../../services/api/operations";
import OperationFields from "./OperationFields";
export default function OperationTile({
  feature,
  disabled,
  run,
}: {
  feature: Feature;
  disabled: boolean;
  run: (values: Record<string, unknown>) => void;
}) {
  const { t } = useTranslation();
  const [form, setForm] = useState(false);
  const [danger, setDanger] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [typed, setTyped] = useState("");
  const [values, setValues] = useState<Record<string, unknown>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const confirmation = feature.confirmationTexts as
    Record<string, string> | undefined;
  const warning = feature.dangerZoneTooltipTexts as
    Record<string, string> | undefined;
  const parameters = operationParameters(feature);
  const name = t(feature.name ?? feature.code);
  const phrase = t(confirmation?.deleteConfirmationText ?? "");
  const fire = (parameters: Record<string, unknown>) => {
    setForm(false);
    setConfirm(false);
    setTyped("");
    run(parameters);
  };
  return (
    <Stack align="center" gap={4}>
      <Popover opened={danger} onChange={setDanger} width={300} position="top">
        <Popover.Target>
          <Tooltip
            label={t(feature.description ?? feature.name ?? feature.code)}
          >
            <Button
              aria-label={name}
              disabled={disabled}
              radius="xl"
              w={56}
              h={56}
              p={0}
              onClick={() => {
                if (confirmation) {
                  setDanger(true);
                  return;
                }
                if (!parameters.length) {
                  fire({});
                  return;
                }
                setValues(operationDefaults(feature));
                setErrors({});
                setForm(true);
              }}
            >
              <IconSettings />
            </Button>
          </Tooltip>
        </Popover.Target>
        <Popover.Dropdown>
          <Stack>
            <Text fw={600}>
              {t(warning?.toolTipTitle ?? feature.name ?? feature.code)}
            </Text>
            <Text>
              {t(
                warning?.toolTipPopConfirmText ??
                  confirmation?.deleteConfirmModalText ??
                  "",
              )}
            </Text>
            <Group justify="end">
              <Button variant="default" onClick={() => setDanger(false)}>
                {t(warning?.cancelText ?? "cancel")}
              </Button>
              <Button
                color="red"
                onClick={() => {
                  setDanger(false);
                  setTyped("");
                  setConfirm(true);
                }}
              >
                {t(warning?.confirmText ?? "continue")}
              </Button>
            </Group>
          </Stack>
        </Popover.Dropdown>
      </Popover>
      <Text ta="center" size="xs" lineClamp={2} h={35}>
        {name}
      </Text>
      <Modal
        opened={form}
        onClose={() => setForm(false)}
        title={name}
        centered
        size={
          parameters.some((parameter) =>
            ["table", "script"].includes(parameter.type ?? ""),
          )
            ? 640
            : 350
        }
        closeOnClickOutside={false}
      >
        <form
          onSubmit={(event) => {
            event.preventDefault();
            const next: Record<string, string> = {};
            for (const parameter of parameters) {
              const key =
                parameter.payloadKey ?? parameter.key ?? parameter.name;
              if (
                key &&
                (parameter.required ||
                  parameter.isRequired ||
                  parameter.optional === false) &&
                (values[key] === "" || values[key] == null)
              )
                next[key] = t("required");
            }
            setErrors(next);
            if (!Object.keys(next).length) fire(values);
          }}
          noValidate
        >
          <Stack>
            <Text>{t(feature.description ?? "")}</Text>
            <OperationFields
              parameters={parameters}
              values={values}
              errors={errors}
              change={(key, value) =>
                setValues((old) => ({ ...old, [key]: value }))
              }
            />
            <Group justify="end">
              <Button variant="default" onClick={() => setForm(false)}>
                {t("cancel")}
              </Button>
              <Button type="submit">{t("send")}</Button>
            </Group>
          </Stack>
        </form>
      </Modal>
      <Modal
        opened={confirm}
        onClose={() => {
          setConfirm(false);
          setTyped("");
        }}
        title={t(confirmation?.deleteConfirmModalTitle ?? "")}
        centered
        closeOnClickOutside={false}
      >
        <Stack>
          <Text>{t(confirmation?.deleteConfirmModalText ?? "")}</Text>
          <Text>
            {t(confirmation?.deleteConfirmationTextDescribe ?? "")}{" "}
            <Text span c="red">
              {phrase}
            </Text>
          </Text>
          <TextInput
            required
            label={t(confirmation?.inputLabel ?? "required")}
            value={typed}
            onChange={(event) => setTyped(event.currentTarget.value)}
          />
          <Group justify="end">
            <Button
              variant="default"
              onClick={() => {
                setConfirm(false);
                setTyped("");
              }}
            >
              {t(confirmation?.cancelText ?? "cancel")}
            </Button>
            <Button
              color="red"
              disabled={!phrase || typed !== phrase}
              onClick={() => fire({})}
            >
              {t(confirmation?.confirmText ?? "send")}
            </Button>
          </Group>
        </Stack>
      </Modal>
    </Stack>
  );
}
