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
import { Suspense, useCallback, useEffect, useState } from "react";
import { ActionIcon, Affix, AppShell } from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import { IconArrowUp } from "@tabler/icons-react";
import { Outlet } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Loading } from "../../components/feedback";
import Sider from "../../components/shell/Sider";
import Header from "../../components/shell/Header";
import Footer from "../../components/shell/Footer";
import UiTour from "./components/UiTour";
import "./styles.css";
export default function Home() {
  const { t } = useTranslation();
  const narrow = useMediaQuery("(max-width: 900px)");
  const [collapsed, setCollapsed] = useState(false);
  const [tour, setTour] = useState(false);
  useEffect(() => setCollapsed(!!narrow), [narrow]);
  useEffect(() => {
    if (!localStorage.getItem("endpoint-mgt-tour")) {
      localStorage.setItem("endpoint-mgt-tour", "queued");
      setTour(true);
    }
  }, []);
  const closeTour = useCallback(() => setTour(false), []);
  return (
    <AppShell
      layout="alt"
      header={{ height: 64 }}
      navbar={{ width: collapsed ? 80 : 260, breakpoint: 0 }}
      footer={{ height: 40 }}
      padding="lg"
    >
      <AppShell.Navbar withBorder={false}>
        <Sider
          collapsed={collapsed}
          onToggle={() => setCollapsed((value) => !value)}
        />
      </AppShell.Navbar>
      <AppShell.Header>
        <Header onTour={() => setTour(true)} />
      </AppShell.Header>
      <AppShell.Main className="shell-main">
        <Suspense fallback={<Loading />}>
          <Outlet />
        </Suspense>
      </AppShell.Main>
      <AppShell.Footer withBorder={false} p="xs">
        <Footer />
      </AppShell.Footer>
      <Affix position={{ bottom: 50, right: 20 }}>
        <ActionIcon
          aria-label={t("scrollTop")}
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
        >
          <IconArrowUp />
        </ActionIcon>
      </Affix>
      {tour && <UiTour opened onClose={closeTour} />}
    </AppShell>
  );
}
