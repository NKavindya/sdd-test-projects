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
  Badge,
  Button,
  Divider,
  Group,
  Popover,
  Stack,
  Text,
} from "@mantine/core";
import { useTranslation } from "react-i18next";
import {
  hydrateCea,
  type CeaServer,
  type CeaPolicy,
  type CeaValues,
} from "../../../services/platform/cea";
import CeaWidget from "./CeaWidget";
import { useSession } from "../../../contexts/SessionContext";
export default function CeaDynamicForm({
  server,
  policy,
  busy,
  save,
  sync,
  remove,
}: {
  server: CeaServer;
  policy: CeaPolicy | null;
  busy: boolean;
  save: (values: CeaValues) => Promise<void>;
  sync: () => Promise<void>;
  remove: () => Promise<void>;
}) {
  const { t } = useTranslation();
  const session = useSession();
  const [values, setValues] = useState(() => hydrateCea(server, policy));
  const [confirm, setConfirm] = useState(false);
  const headings: Record<string, string> = {
    activeSyncServerEntries: "pcCeaActiveServer",
    conditionalAccessPolicyEntries: "pcCeaPolicyConfigurations",
    gracePeriodEntries: "pcCeaGraceConfigurations",
  };
  return (
    <form
      className="directory-form"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        void save(values);
      }}
    >
      <Stack>
        {Object.keys(server.policyEntries)
          .sort()
          .map((group) => (
            <Stack key={group}>
              <Divider
                label={t(headings[group] ?? group)}
                labelPosition="center"
              />
              {server.policyEntries[group].map((entry) => (
                <CeaWidget
                  key={entry.code}
                  entry={entry}
                  value={values[entry.code]}
                  onChange={(value) =>
                    setValues((old) => ({ ...old, [entry.code]: value }))
                  }
                />
              ))}
            </Stack>
          ))}
        <Group justify="end">
          {policy ? (
            <>
              <Badge
                color={(policy.isSynced ?? policy.synced) ? "blue" : "gray"}
              >
                {t(
                  (policy.isSynced ?? policy.synced)
                    ? "pcCeaSyncing"
                    : "pcCeaNotSyncing",
                )}
              </Badge>
              <Button
                disabled={!session.can(["dm:admin:cea:sync"]) || busy}
                onClick={() => void sync()}
              >
                {t("pcCeaSyncNow")}
              </Button>
              <Button
                type="submit"
                disabled={!session.can(["dm:admin:cea:update"])}
                loading={busy}
              >
                {t("update")}
              </Button>
              <Popover opened={confirm} onChange={setConfirm} withArrow>
                <Popover.Target>
                  <Button
                    color="red"
                    disabled={!session.can(["dm:admin:cea:delete"]) || busy}
                    onClick={() => setConfirm((v) => !v)}
                  >
                    {t("delete")}
                  </Button>
                </Popover.Target>
                <Popover.Dropdown>
                  <Stack>
                    <Text size="sm">{t("pcCeaDeleteConfirm")}</Text>
                    <Group justify="end">
                      <Button
                        variant="default"
                        onClick={() => setConfirm(false)}
                      >
                        {t("no")}
                      </Button>
                      <Button
                        onClick={() => {
                          setConfirm(false);
                          void remove();
                        }}
                      >
                        {t("yes")}
                      </Button>
                    </Group>
                  </Stack>
                </Popover.Dropdown>
              </Popover>
            </>
          ) : (
            <Button
              type="submit"
              disabled={!session.can(["dm:admin:cea:create"])}
              loading={busy}
            >
              {t("pcCeaSaveSync")}
            </Button>
          )}
        </Group>
      </Stack>
    </form>
  );
}
