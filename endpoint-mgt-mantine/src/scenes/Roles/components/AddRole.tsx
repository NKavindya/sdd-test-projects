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
import { Modal, Stack, Stepper } from "@mantine/core";
import { useTranslation } from "react-i18next";
import RoleForm from "./RoleForm";
import PermissionEditor from "./PermissionEditor";
export default function AddRole({
  onClose,
  onReload,
}: {
  onClose: () => void;
  onReload: () => void;
}) {
  const { t } = useTranslation();
  const [name, setName] = useState<string>();
  return (
    <Modal
      closeButtonProps={{ "aria-label": t("close") }}
      opened
      onClose={onClose}
      title={t("addRoleTitle")}
      closeOnClickOutside={false}
    >
      <Stack>
        <Stepper active={name ? 1 : 0} size="xs" allowNextStepsSelect={false}>
          <Stepper.Step label={t("createRole")} />
          <Stepper.Step label={t("assignPermissions")} />
        </Stepper>
        {name ? (
          <PermissionEditor
            name={name}
            creating
            removed={[]}
            onRemoved={() => {}}
            onSaved={() => {
              onReload();
              onClose();
            }}
            onCancel={onClose}
          />
        ) : (
          <RoleForm
            onSaved={(value) => {
              onReload();
              setName(value);
            }}
          />
        )}
      </Stack>
    </Modal>
  );
}
