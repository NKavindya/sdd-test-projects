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
import React from "react";
import { createRoot } from "react-dom/client";
import { MantineProvider, createTheme } from "@mantine/core";
import { Notifications } from "@mantine/notifications";
import "@mantine/core/styles.css";
import "@mantine/notifications/styles.css";
import "@mantine/dates/styles.css";
import "@mantine/dropzone/styles.css";
import "@fontsource/poppins/400.css";
import "@fontsource/poppins/500.css";
import "./services/internationalization";
import "./index.css";
import App from "./App";
import ErrorBoundary from "./components/feedback/ErrorBoundary";
import LocaleProvider from "./components/LocaleProvider";
const theme = createTheme({
  fontFamily: "Poppins, sans-serif",
  primaryColor: "entgra",
  colors: {
    entgra: [
      "#eff7fc",
      "#dfedf6",
      "#b8d5ea",
      "#8cbadb",
      "#67a4ce",
      "#4f94c5",
      "#4288BA",
      "#3275a3",
      "#286991",
      "#185b81",
    ],
  },
  primaryShade: 6,
  defaultRadius: "sm",
});
createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <MantineProvider theme={theme}>
      <Notifications position="top-right" />
      <LocaleProvider>
        <ErrorBoundary>
          <App />
        </ErrorBoundary>
      </LocaleProvider>
    </MantineProvider>
  </React.StrictMode>,
);
