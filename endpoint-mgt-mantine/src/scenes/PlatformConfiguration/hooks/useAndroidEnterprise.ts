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
import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useSession } from "../../../contexts/SessionContext";
import {
  enterpriseValues,
  workSignupBody,
  safeEnterpriseUrl,
  type Esa,
} from "../../../services/platform/androidEnterprise";
import {
  enterpriseUpgrade,
  beginEnterpriseSignup,
  completeEnterpriseSignup,
  createEnterpriseEsa,
  unenrollEnterprise,
} from "../../../services/api/androidEnterprise";
import type { ConfigurationEntry } from "../../../services/platform/configuration";
import {
  directoryFailure,
  directorySuccess,
} from "../../../components/Directory/feedback";
export function useAndroidEnterprise(
  entries: ConfigurationEntry[],
  save: (values: Record<string, unknown>) => Promise<boolean>,
) {
  const session = useSession();
  const initial = useRef(enterpriseValues(entries));
  const [esa, setEsa] = useState<Esa>(initial.current.esa);
  const [enterpriseId, setEnterpriseId] = useState(
    initial.current.enterpriseId,
  );
  const [accountType, setAccountType] = useState(initial.current.accountType);
  const [adminEmail, setAdminEmail] = useState("");
  const [domains, setDomains] = useState<string[]>([]);
  const [upgradeUrl, setUpgradeUrl] = useState("");
  const [dismissed, setDismissed] = useState(false);
  const [checking, setChecking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [completing, setCompleting] = useState(false);
  const [params, setParams] = useSearchParams();
  const started = useRef(false);
  const persist = useRef(save);
  persist.current = save;
  const configured = Object.keys(esa).length > 0;
  useEffect(() => {
    if (!configured || !enterpriseId) return;
    let active = true;
    setChecking(true);
    enterpriseUpgrade()
      .then((value) => {
        if (!active) return;
        const type =
          value.enterpriseType === "managedGoogleDomain"
            ? "work"
            : value.enterpriseType === "managedGooglePlayAccountsEnterprise"
              ? "play"
              : initial.current.accountType;
        setAccountType(type);
        setUpgradeUrl(
          type === "play"
            ? (safeEnterpriseUrl(value.upgradeUrl ?? "") ?? "")
            : "",
        );
      })
      .catch(() => {})
      .finally(() => {
        if (active) setChecking(false);
      });
    return () => {
      active = false;
    };
  }, [configured, enterpriseId]);
  const enterpriseToken = params.get("enterpriseToken");
  useEffect(() => {
    const completionToken = sessionStorage.getItem("completionToken");
    if (!enterpriseToken || !completionToken || started.current) return;
    started.current = true;
    setCompleting(true);
    void (async () => {
      try {
        const enterprise = await completeEnterpriseSignup(
          completionToken,
          enterpriseToken,
        );
        const esa = await createEnterpriseEsa(enterprise.id);
        const accountType =
          sessionStorage.getItem("androidEnterpriseAccountType") ?? "play";
        if (
          await persist.current({
            esa,
            enterpriseId: enterprise.id,
            androidEnterpriseAccountType: accountType,
          })
        ) {
          setEsa(esa);
          setEnterpriseId(enterprise.id);
          setAccountType(accountType);
          sessionStorage.removeItem("completionToken");
          sessionStorage.removeItem("androidEnterpriseAccountType");
          setParams(
            (previous) => {
              const next = new URLSearchParams(previous);
              next.delete("enterpriseToken");
              return next;
            },
            { replace: true },
          );
        }
      } catch (e) {
        directoryFailure(e, "pcLoadandroid");
      } finally {
        setCompleting(false);
      }
    })();
  }, [enterpriseToken, setParams]);
  const begin = async () => {
    setBusy(true);
    sessionStorage.setItem("androidEnterpriseAccountType", accountType);
    try {
      const callbackURL =
        location.origin +
        "/" +
        session.config.appName.replace(/^\/+|\/+$/g, "") +
        "/configurations/platform-configuration/android/android-for-work";
      const result = await beginEnterpriseSignup(
        workSignupBody(callbackURL, accountType, adminEmail, domains),
      );
      sessionStorage.setItem("completionToken", result.completionToken);
      const target = safeEnterpriseUrl(result.signupURL);
      if (!target) throw new Error("Invalid signup URL");
      location.assign(target);
    } catch (e) {
      directoryFailure(e, "pcLoadandroid");
      setBusy(false);
    }
  };
  const manualSave = async () => {
    setBusy(true);
    try {
      await persist.current({
        esa: configured ? esa : null,
        enterpriseId,
        androidEnterpriseAccountType: accountType,
      });
    } catch (e) {
      directoryFailure(e, "afwSaveError");
    } finally {
      setBusy(false);
    }
  };
  const unenroll = async () => {
    if (!enterpriseId) {
      directoryFailure(undefined, "afwNotConfigured");
      return;
    }
    setBusy(true);
    try {
      await unenrollEnterprise(enterpriseId);
      directorySuccess("afwUnenrolled");
      setEsa({});
      setEnterpriseId("");
      setUpgradeUrl("");
      await persist.current({
        esa: null,
        enterpriseId: "",
        androidEnterpriseAccountType: null,
      });
    } catch (e) {
      directoryFailure(e, "afwUnenrollError");
    } finally {
      setBusy(false);
    }
  };
  return {
    esa,
    enterpriseId,
    setEnterpriseId,
    accountType,
    setAccountType,
    adminEmail,
    setAdminEmail,
    domains,
    setDomains,
    upgradeUrl,
    dismissed,
    setDismissed,
    checking,
    busy,
    completing,
    configured,
    begin,
    manualSave,
    unenroll,
  };
}
