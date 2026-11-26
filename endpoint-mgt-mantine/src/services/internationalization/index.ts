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
import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import enUS from "./locales/enUS.json";
import esES from "./locales/esES.json";
import frFR from "./locales/frFR.json";
import jaJP from "./locales/jaJP.json";
void i18n.use(initReactI18next).init({
  resources: {
    enUS: { translation: enUS },
    esES: { translation: esES },
    frFR: { translation: frFR },
    jaJP: { translation: jaJP },
  },
  lng: "enUS",
  fallbackLng: "enUS",
  interpolation: { escapeValue: false },
});
export default i18n;
