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
import { Alert, Button, Menu, Modal } from "@mantine/core";
import { IconChevronDown } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import PageHeader from "../../../../components/PageHeader";
import { useSession } from "../../../../contexts/SessionContext";
export default function DevicesPageHeader() {
  const { t } = useTranslation();
  const { config, domain } = useSession();
  const [report, setReport] = useState("");
  const links = [
    [
      "wifiReport",
      "/analytics/device-connectivity/wifi-connectivity?operator=All&panelId=2",
    ],
    [
      "mobileReport",
      "/analytics/device-connectivity/mobile-connectivity?operator=All&panelId=2",
    ],
    [
      "signalReport",
      "/analytics/device-connectivity/signal-strength?operator=All&panelId=2",
    ],
  ];
  return (
    <>
      <PageHeader
        title={t("devices")}
        description={t("devicesDescription")}
        actions={
          <Menu>
            <Menu.Target>
              <Button rightSection={<IconChevronDown size={15} />}>
                {t("advanced")}
              </Button>
            </Menu.Target>
            <Menu.Dropdown>
              {links.map(([key, path]) => (
                <Menu.Item
                  key={key}
                  onClick={() => {
                    if (config.analyticEnabledDomains.includes(domain))
                      window.open(
                        "/endpoint-mgt" + path,
                        "_blank",
                        "noopener,noreferrer",
                      );
                    else setReport(t(key));
                  }}
                >
                  {t(key)}
                </Menu.Item>
              ))}
            </Menu.Dropdown>
          </Menu>
        }
      />
      <Modal
        opened={!!report}
        onClose={() => setReport("")}
        title={t("advanced")}
        centered
      >
        <Alert color="yellow">{t("analyticsDisabled", { name: report })}</Alert>
      </Modal>
    </>
  );
}
