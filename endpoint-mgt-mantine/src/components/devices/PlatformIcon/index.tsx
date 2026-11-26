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
import { Tooltip } from "@mantine/core";
import {
  IconBrandAndroid,
  IconBrandApple,
  IconBrandWindows,
  IconDeviceDesktop,
} from "@tabler/icons-react";
export default function PlatformIcon({
  type,
  size = 22,
}: {
  type: string;
  size?: number;
}) {
  const Icon =
    type === "android"
      ? IconBrandAndroid
      : type === "ios"
        ? IconBrandApple
        : type === "windows"
          ? IconBrandWindows
          : IconDeviceDesktop;
  return (
    <Tooltip label={type}>
      <Icon
        role="img"
        aria-label={type}
        size={size}
        color={
          type === "android"
            ? "#7db343"
            : type === "windows"
              ? "#008cc4"
              : "#535c68"
        }
      />
    </Tooltip>
  );
}
