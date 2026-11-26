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
import { ApiError } from "../../../services/api/client";
import {
  getStatusFilter,
  getAllowedStatuses,
  setStatusFilter,
  setAllowedStatuses,
  resetStatusFilters,
} from "../../../services/api/statusFilters";
import {
  directoryFailure,
  directorySuccess,
} from "../../../components/Directory/feedback";
export function useStatusFilters() {
  const [platform, setPlatform] = useState("android");
  const [enabled, setEnabled] = useState(false);
  const [statuses, setStatuses] = useState<string[]>([]);
  const saved = useRef<string[]>([]);
  const busy = useRef(false);
  const [flagBusy, setFlagBusy] = useState(false);
  const [missing, setMissing] = useState<("flag" | "statuses")[]>([]);
  const [reload, setReload] = useState({ flag: 0, statuses: 0 });
  const [resetBusy, setResetBusy] = useState(false);
  const failure = (e: unknown, kind: "flag" | "statuses") => {
    if (e instanceof ApiError && e.status === 404)
      setMissing((s) => (s.includes(kind) ? s : [...s, kind]));
    else directoryFailure(e, "pcStatusLoadError");
  };
  useEffect(() => {
    const controller = new AbortController();
    getStatusFilter(controller.signal)
      .then(setEnabled)
      .catch((e) => {
        if (!controller.signal.aborted) failure(e, "flag");
      });
    return () => controller.abort();
  }, [reload.flag]);
  useEffect(() => {
    setStatuses([]);
    saved.current = [];
    const controller = new AbortController();
    getAllowedStatuses(platform, controller.signal)
      .then((values) => {
        if (!controller.signal.aborted) {
          setStatuses(values);
          saved.current = values;
        }
      })
      .catch((e) => {
        if (!controller.signal.aborted) failure(e, "statuses");
      });
    return () => controller.abort();
  }, [platform, reload.statuses]);
  const toggle = async () => {
    if (flagBusy) return;
    setFlagBusy(true);
    try {
      await setStatusFilter(!enabled);
      setEnabled(!enabled);
      directorySuccess("pcStatusSaved");
    } catch (e) {
      directoryFailure(e, "pcStatusUpdateError");
    } finally {
      setFlagBusy(false);
    }
  };
  const change = async (values: string[]) => {
    if (
      busy.current ||
      JSON.stringify(values) === JSON.stringify(saved.current)
    )
      return;
    setStatuses(values);
    busy.current = true;
    try {
      await setAllowedStatuses(platform, values);
      saved.current = values;
      directorySuccess("pcStatusSaved");
    } catch (e) {
      directoryFailure(e, "pcStatusUpdateError");
    } finally {
      busy.current = false;
    }
  };
  const reset = async () => {
    setMissing([]);
    setResetBusy(true);
    try {
      await resetStatusFilters();
      directorySuccess("pcStatusSaved");
      setReload((v) => ({
        flag: v.flag + (missing.includes("flag") ? 1 : 0),
        statuses: v.statuses + (missing.includes("statuses") ? 1 : 0),
      }));
    } catch (e) {
      directoryFailure(e, "pcStatusUpdateError");
    } finally {
      setResetBusy(false);
    }
  };
  return {
    platform,
    setPlatform,
    enabled,
    statuses,
    flagBusy,
    missing,
    close: () => setMissing([]),
    toggle,
    change,
    reset,
    resetBusy,
  };
}
