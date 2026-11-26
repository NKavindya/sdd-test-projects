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
import { useEffect, useState, useRef } from "react";
import { loadPlatform, savePlatform } from "../../../services/api/platform";
import {
  mergeConfiguration,
  type ConfigurationEntry,
  type PlatformGroup,
} from "../../../services/platform/configuration";
import {
  directoryFailure,
  directorySuccess,
} from "../../../components/Directory/feedback";
export function usePlatformConfiguration(
  group: PlatformGroup,
  enabled: boolean,
) {
  const cache = useRef<Partial<Record<PlatformGroup, ConfigurationEntry[]>>>(
    {},
  );
  const [entries, setEntries] = useState<ConfigurationEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [failure, setFailure] = useState<unknown>();
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!enabled) {
      setLoading(false);
      return;
    }
    if (cache.current[group]) {
      setEntries(cache.current[group]!);
      setLoading(false);
      setFailure(undefined);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    setFailure(undefined);
    loadPlatform(group, controller.signal)
      .then((value) => {
        if (controller.signal.aborted) return;
        cache.current[group] = value.configuration;
        setEntries(value.configuration);
        setLoading(false);
      })
      .catch((e) => {
        if (controller.signal.aborted) return;
        setFailure(e);
        setLoading(false);
        directoryFailure(e, "pcLoad" + group);
      });
    return () => controller.abort();
  }, [group, enabled]);
  const save = async (values: Record<string, unknown>) => {
    if (!enabled) return false;
    setBusy(true);
    const merged = mergeConfiguration(cache.current[group] ?? entries, values);
    try {
      await savePlatform(group, merged);
      cache.current[group] = merged;
      setEntries(merged);
      directorySuccess("pcSaved" + group);
      return true;
    } catch (e) {
      directoryFailure(e, "pcSaveError" + group);
      return false;
    } finally {
      setBusy(false);
    }
  };
  const saveFull = async (
    configuration: ConfigurationEntry[],
    successKey: string,
    errorKey: string,
  ) => {
    setBusy(true);
    try {
      await savePlatform(group, configuration);
      cache.current[group] = configuration;
      setEntries(configuration);
      directorySuccess(successKey);
      return true;
    } catch (e) {
      directoryFailure(e, errorKey);
      return false;
    } finally {
      setBusy(false);
    }
  };
  return { entries, loading, failure, busy, save, saveFull };
}
