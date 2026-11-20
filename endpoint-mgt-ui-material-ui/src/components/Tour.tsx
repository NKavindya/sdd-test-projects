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
import { useEffect, useState } from "react";
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  LinearProgress,
  Typography,
} from "@mui/material";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
const steps = [
  [
    "Enroll Device",
    "Enroll your First Device",
    "Enroll your Android, iOS and Windows devices here.",
    "/devices/enroll",
  ],
  [
    "Platform tabs",
    "Select the device type",
    "Select the type of device you wish to enroll in. We support Android, iOs and Windows device enrollments.",
    "/devices/enroll",
  ],
  [
    "Enrollment Guide",
    "Help choosing the enrolment method",
    "Walk-through the enrollment guide to arrive at the most suited enrollment method for your device.",
    "/devices/enroll",
  ],
  [
    "Enrollment instructions",
    "Follow enrollment instructions",
    "Follow the steps given for the enrollment process.",
    "/devices/enroll",
  ],
  [
    "All Devices",
    "View your enrolled devices",
    "Access all your enrolled device information here.",
    "/devices",
  ],
  [
    "Create",
    "Create the first policy",
    "Create a policy to enforce on your devices. From here can create new users, roles, groups etc. as well.",
    "",
  ],
  [
    "Policies",
    "Manage your policies",
    "The policies applied for each of the enrolled devices are displayed here.",
    "/policies",
  ],
  [
    "Configurations",
    "Manage the Configurations",
    "Access user, role, group, certificate and platform configurations here.",
    "",
  ],
  [
    "App Store",
    "Access the Enterprise App Store",
    "Access the Entgra app store from here. You can subscribe to and select favorites from the published apps.",
    "",
  ],
  [
    "App Publisher",
    "Manage Enterprise App Publisher",
    "All published apps are displayed here. You can add new apps and/or app releases and change app configurations.",
    "",
  ],
  [
    "Profile",
    "Your User Profile",
    "Your user profile information. You can change password, view usage info, retake the ui tour and/or log out here.",
    "",
  ],
];
export function Tour({
  requested,
  close,
}: {
  requested: boolean;
  close: () => void;
}) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [active, setActive] = useState(false);
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (requested || !localStorage.getItem("eem-tour")) {
      localStorage.setItem("eem-tour", "1");
      setIndex(0);
      setActive(true);
    }
  }, [requested]);
  useEffect(() => {
    if (!active) return;
    const timer = setTimeout(() => {
      const target = document.querySelector(`[data-tour="${steps[index][0]}"]`);
      if (!target && index < steps.length - 1) setIndex((i) => i + 1);
      else target?.scrollIntoView({ block: "nearest" });
    }, 200);
    return () => clearTimeout(timer);
  }, [active, index]);
  const end = () => {
    setActive(false);
    close();
  };
  return (
    <Dialog open={active} onClose={end}>
      <DialogTitle>{t(steps[index][1])}</DialogTitle>
      <DialogContent>
        <Typography>{t(steps[index][2])}</Typography>
        <LinearProgress
          variant="determinate"
          value={((index + 1) / steps.length) * 100}
          sx={{ mt: 3 }}
        />
      </DialogContent>
      <DialogActions>
        <Button onClick={end}>{t("Skip")}</Button>
        <Button disabled={index === 0} onClick={() => setIndex((i) => i - 1)}>
          {t("Back")}
        </Button>
        <Button
          onClick={() => {
            if (index === steps.length - 1) {
              end();
              return;
            }
            if (steps[index + 1][3]) navigate(steps[index + 1][3]);
            setIndex((i) => i + 1);
          }}
        >
          {t(index === steps.length - 1 ? "Finish" : "Next")}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
