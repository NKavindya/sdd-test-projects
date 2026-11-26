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
import { notifications } from "@mantine/notifications";
import i18n from "../../services/internationalization";
import { actionFailure } from "../../services/utils/errors";
export const directorySuccess = (message: string) =>
  notifications.show({
    title: i18n.t("success"),
    message: i18n.t(message),
    color: "green",
    autoClose: 4000,
  });
export const directoryFailure = (
  error: unknown,
  message: string,
  persistent = false,
) =>
  notifications.show({
    title: i18n.t("error"),
    ...actionFailure(error, i18n.t(message)),
    autoClose: persistent ? false : 10000,
  });
