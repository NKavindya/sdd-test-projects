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
  Alert,
  Button,
  Group,
  Loader,
  Modal,
  Select,
  Stack,
  Text,
  Textarea,
  TextInput,
} from "@mantine/core";
import { useTranslation } from "react-i18next";
import { useFenceForm } from "../hooks/useFenceForm";
import FenceDrawing from "../../../components/GeoMap/FenceDrawing";
import GroupPicker from "./GroupPicker";
import { eventLogics, type FenceBody } from "../../../services/geo/types";
export default function FenceForm({
  onClose,
  onSaved,
  existing,
  fenceId,
}: {
  onClose: () => void;
  onSaved: () => void;
  existing?: FenceBody;
  fenceId?: number;
}) {
  const { t } = useTranslation();
  const flow = useFenceForm(onSaved, existing, fenceId);
  return (
    <Modal
      opened
      onClose={onClose}
      title={t(existing ? "geoEditTitle" : "geoAddTitle")}
      size={900}
      closeOnClickOutside={false}
      closeOnEscape={!flow.busy}
      withCloseButton={!flow.busy}
      closeButtonProps={{ "aria-label": t("close") }}
    >
      <form onSubmit={flow.submit} noValidate>
        <Stack>
          {!flow.groupAllowed && (
            <Alert color="yellow">{t("geoGroupsPermission")}</Alert>
          )}
          {!flow.confAllowed && (
            <Alert color="yellow">{t("geoFieldsPermission")}</Alert>
          )}
          {(flow.groups.loading || flow.configuration.loading) && (
            <Loader size="sm" />
          )}
          {!!(flow.groups.error || flow.configuration.error) && (
            <Alert color="red">{t("geoDependenciesError")}</Alert>
          )}
          <TextInput
            label={t("geoName")}
            required
            disabled={flow.disabled || flow.busy}
            {...flow.form.getInputProps("name")}
          />
          <Textarea
            label={t("description")}
            disabled={flow.disabled || flow.busy}
            {...flow.form.getInputProps("description")}
          />
          <GroupPicker
            groups={flow.groups.value?.list ?? []}
            value={flow.form.values.groups}
            onChange={(v) => flow.form.setFieldValue("groups", v)}
            disabled={!flow.groupAllowed || flow.busy}
            error={flow.form.errors.groups as string | undefined}
          />
          <Text size="sm" fw={500}>
            {t("geoEventConfiguration")}
          </Text>
          {eventLogics.map((logic) => (
            <Select
              key={logic}
              label={t("geoEvent" + logic)}
              clearable
              disabled={!flow.confAllowed || flow.busy}
              data={flow.options(logic).map((a) => ({
                label: a.actionType,
                value: JSON.stringify(a),
              }))}
              {...flow.form.getInputProps(logic)}
            />
          ))}
          <FenceDrawing
            initial={existing}
            disabled={flow.disabled || flow.busy}
            onChange={flow.setGeometry}
          />
          {flow.geometryError && (
            <Text size="xs" c="red">
              {t("geoGeometryRequired")}
            </Text>
          )}
          <Group justify="end">
            <Button type="submit" loading={flow.busy} disabled={flow.disabled}>
              {t(existing ? "update" : "create")}
            </Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  );
}
