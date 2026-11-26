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
import { Button, Menu, Modal, Text } from "@mantine/core";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useSession } from "../../../contexts/SessionContext";
import EmptyRecords from "../../../components/feedback/EmptyRecords";
export default function ConnectivityMenu() {
  const session = useSession();
  const { t } = useTranslation();
  const [warning, setWarning] = useState("");
  const open = (kind: string) => {
    const name = t(kind === "wifi" ? "geoWifiMap" : "geoMobileMap");
    if (session.config.analyticEnabledDomains.includes(session.domain))
      window.open(
        "/endpoint-mgt/analytics/device-connectivity/" + kind,
        "_blank",
        "noopener,noreferrer",
      );
    else setWarning(name);
  };
  return (
    <>
      <Menu>
        <Menu.Target>
          <Button>{t("geoConnectivity")}</Button>
        </Menu.Target>
        <Menu.Dropdown>
          <Menu.Item onClick={() => open("wifi")}>{t("geoWifiMap")}</Menu.Item>
          <Menu.Item onClick={() => open("mobile")}>
            {t("geoMobileMap")}
          </Menu.Item>
        </Menu.Dropdown>
      </Menu>
      <Modal
        opened={!!warning}
        onClose={() => setWarning("")}
        title={t("geoConnectivity")}
        closeButtonProps={{ "aria-label": t("close") }}
      >
        <EmptyRecords title="">
          <Text c="orange">{t("geoAnalyticsDisabled", { name: warning })}</Text>
        </EmptyRecords>
      </Modal>
    </>
  );
}
