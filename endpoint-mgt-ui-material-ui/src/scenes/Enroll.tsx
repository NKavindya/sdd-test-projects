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
import {
  Box,
  Button,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  MenuItem,
  LinearProgress,
  Alert,
  Stack,
  Step,
  StepLabel,
  Stepper,
  Tab,
  Tabs,
  TextField,
  Typography,
} from "@mui/material";
import { QRCodeSVG } from "qrcode.react";
import { useTranslation } from "react-i18next";
import { useSession } from "../contexts/Session";
import { dm } from "../services/api";
import { Failure, Permission, useNotice } from "../components/Feedback";
import { Page } from "../components/Page";
import windowsInstructions from "../services/windows-instructions.json";
export default function Enroll() {
  const { t } = useTranslation();
  const [platform, setPlatform] = useState("android");
  const [flow, setFlow] = useState("");
  const [guide, setGuide] = useState(false);
  const { can } = useSession();
  return (
    <Page title="Enroll Device">
      <Tabs
        data-tour="Platform tabs"
        value={platform}
        onChange={(_, value) => {
          setPlatform(value);
          setFlow("");
        }}
      >
        {["android", "ios", "windows"].map((platform) => (
          <Tab key={platform} value={platform} label={t(platform)} />
        ))}
      </Tabs>
      <Box sx={{ py: 3 }}>
        {platform === "windows" ? (
          <WindowsEnrollment />
        ) : platform === "ios" ? (
          <ProvisionQR platform="ios" />
        ) : flow === "qr" ? (
          <ProvisionQR platform="android" back={() => setFlow("")} />
        ) : flow === "idp" ? (
          <ExternalInvite back={() => setFlow("")} />
        ) : (
          <Stack sx={{ gap: 3 }}>
            <Typography data-tour="Enrollment instructions" variant="h5">
              {t("Android Enrollment")}
            </Typography>
            {can("dm:devices:enrollment-guide:view") && (
              <Button
                data-tour="Enrollment Guide"
                onClick={() => setGuide(true)}
              >
                {t("Self Enrollment Guide")}
              </Button>
            )}
            <Stack direction="row" sx={{ gap: 2, flexWrap: "wrap" }}>
              {[
                ["Enroll Using QR", "qr"],
                ["Enroll via External IDP", "idp"],
                ["Manual Enrollment", "manual"],
                ["Zero Touch Enrollment", "zero-touch"],
              ].map(([label, value]) => (
                <Button
                  variant="outlined"
                  sx={{ minHeight: 100, flex: 1 }}
                  key={value}
                  onClick={() => setFlow(value)}
                >
                  {t(label)}
                </Button>
              ))}
            </Stack>
            {flow === "manual" && (
              <Typography>{t("Download Agent")}</Typography>
            )}
            {flow === "zero-touch" && (
              <Button href="/endpoint-mgt/configurations/platform-configuration/android/zero-touch">
                {t("Configure")}
              </Button>
            )}
          </Stack>
        )}
      </Box>
      {guide && <EnrollmentGuide close={() => setGuide(false)} />}
    </Page>
  );
}
function ProvisionQR({
  platform,
  back,
}: {
  platform: "android" | "ios";
  back?: () => void;
}) {
  const { username, can } = useSession();
  const { t } = useTranslation();
  const notice = useNotice();
  const [self, setSelf] = useState(false);
  const [user, setUser] = useState("");
  const [ownership, setOwnership] = useState("");
  const payload = "";
  const [expires, setExpires] = useState(0);
  const qr = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!expires) return;
    const timer = setInterval(
      () => setExpires((n) => Math.max(0, n - 1)),
      1000,
    );
    return () => clearInterval(timer);
  }, [expires]);
  // GAP-2: QR response/enrollment-mode wire schemas are not published.
  return (
    <Stack direction={{ xs: "column", md: "row" }} sx={{ gap: 5 }}>
      <Stack sx={{ gap: 3, flex: 1 }}>
        <Typography variant="h5">
          {t(
            platform === "android"
              ? "Generate QR code for QR-Based Provisioning."
              : "Enroll iOS Device",
          )}
        </Typography>
        <FormControlLabel
          label={t("Enroll under logged in user")}
          control={
            <Checkbox
              checked={self}
              onChange={(_, checked) => setSelf(checked)}
            />
          }
        />
        <TextField
          label={t("Username")}
          value={self ? username.split("@")[0] : user}
          disabled={self}
          onChange={(event) => setUser(event.target.value)}
        />
        <TextField
          select
          label={t(
            platform === "android" ? "Enrollment Type" : "Enrollment Mode",
          )}
          value={ownership}
          onChange={(event) => setOwnership(event.target.value)}
        >
          {(platform === "android"
            ? ["BYOD", "COPE", "COSU", "GOOGLE_WORK_PROFILE", "Fully Managed"]
            : [
                "BYOD enrollment with agent",
                "BYOD enrollment without agent",
                "Corporate enrollment with agent",
                "Corporate enrollment without agent",
              ]
          ).map((value) => (
            <MenuItem key={value} value={value}>
              {t(value)}
            </MenuItem>
          ))}
        </TextField>
        <Button variant="contained" disabled>
          {t(platform === "android" ? "Generate QR" : "Generate Enroll QR")}
        </Button>
        {back && <Button onClick={back}>{t("Back")}</Button>}
      </Stack>
      <Box
        sx={{
          width: 320,
          p: 2,
          textAlign: "center",
          border: "1px solid #e7edf1",
          borderRadius: 2,
        }}
      >
        <Box ref={qr}>
          {payload && expires > 0 ? (
            <QRCodeSVG value={payload} size={280} />
          ) : (
            <Box
              sx={{
                height: 280,
                bgcolor: "#edf4f9",
                display: "grid",
                placeItems: "center",
              }}
            >
              <Typography color="primary">QR</Typography>
            </Box>
          )}
        </Box>
        {payload && expires > 0 && (
          <>
            <Typography>
              {t("QR code will expire in ")}
              {Math.floor(expires / 60)}:{String(expires % 60).padStart(2, "0")}
            </Typography>
            <Button
              onClick={() => {
                const svg = qr.current?.querySelector("svg");
                if (!svg) return;
                const url = URL.createObjectURL(
                  new Blob([new XMLSerializer().serializeToString(svg)], {
                    type: "image/svg+xml",
                  }),
                );
                const link = document.createElement("a");
                link.href = url;
                link.download = "enrollment.svg";
                link.click();
                URL.revokeObjectURL(url);
              }}
            >
              {t("Download QR")}
            </Button>
            {platform === "android" && can("and:conf:zero-touch-sync") && (
              <Button
                onClick={() => {
                  void navigator.clipboard
                    .writeText(payload)
                    .then(() =>
                      notice(
                        t("QR Payload copied to clipboard for Android ZT!"),
                      ),
                    )
                    .catch(() =>
                      notice(
                        t("Failed to copy QR payload to clipboard."),
                        "error",
                      ),
                    );
                }}
              >
                {t("Copy")}
              </Button>
            )}
          </>
        )}
      </Box>
    </Stack>
  );
}
function ExternalInvite({ back }: { back: () => void }) {
  const { can } = useSession();
  const { t } = useTranslation();
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [ownership, setOwnership] = useState("BYOD");
  if (!can("dm:metadata:view", "um:users:invite")) return <Permission />;
  return (
    <Stack
      component="form"
      spacing={3}
      onSubmit={(event) => event.preventDefault()}
    >
      <Typography variant="h5">
        {t("Enroll via External Identity Provider(IDP)")}
      </Typography>
      <TextField
        label={t("Username")}
        value={username}
        onChange={(e) => setUsername(e.target.value)}
        required
      />
      <TextField
        label={t("Email Address")}
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        required
      />
      <TextField
        select
        label={t("Ownership Type")}
        value={ownership}
        onChange={(e) => setOwnership(e.target.value)}
      >
        {["BYOD", "COPE", "COSU", "GOOGLE_WORK_PROFILE", "Fully Managed"].map(
          (value) => (
            <MenuItem value={value} key={value}>
              {t(value)}
            </MenuItem>
          ),
        )}
      </TextField>
      <Stack direction="row">
        <Button onClick={back}>{t("Back")}</Button>
        <Button type="submit" disabled>
          {t("Invite Users")}
        </Button>
      </Stack>
    </Stack>
  );
}
function WindowsEnrollment() {
  const { t } = useTranslation();
  const [step, setStep] = useState(0);
  const [method, setMethod] = useState("Traditional Enrollment");
  const [subtype, setSubtype] = useState("");
  const methods = [
    "Traditional Enrollment",
    "Azure Enrollment",
    "Windows Bulk Enrollment",
    "Windows Autopilot",
  ];
  const choices =
    method === "Azure Enrollment"
      ? ["Azure AD Registered(BYOD)", "Azure AD Joined (COPE)"]
      : [
          "Bulk enrolling directly to UEM server (BYOD)",
          "Bulk enrolling with Azure AD integration (COPE)",
        ];
  return (
    <Stack spacing={3}>
      <Stepper activeStep={step}>
        {[
          "Windows Enrollment Instruction",
          "Required Steps:",
          "End Of Enrollment Process",
        ].map((label) => (
          <Step key={label}>
            <StepLabel>{t(label)}</StepLabel>
          </Step>
        ))}
      </Stepper>
      {step === 0 ? (
        <>
          <TextField
            select
            label={t("Select Preferred Enrollment Type")}
            value={method}
            onChange={(e) => {
              setMethod(e.target.value);
              setSubtype("");
            }}
          >
            {methods.map((value) => (
              <MenuItem value={value} key={value}>
                {t(value)}
              </MenuItem>
            ))}
          </TextField>
          {["Azure Enrollment", "Windows Bulk Enrollment"].includes(method) && (
            <TextField
              select
              label={t("Select enrollment type")}
              value={subtype}
              onChange={(e) => setSubtype(e.target.value)}
            >
              {choices.map((value) => (
                <MenuItem value={value} key={value}>
                  {t(value)}
                </MenuItem>
              ))}
            </TextField>
          )}
        </>
      ) : step === 1 ? (
        <Box sx={{ maxHeight: 550, overflow: "auto" }}>
          {(method === "Traditional Enrollment"
            ? windowsInstructions.slice(0, 3)
            : method === "Windows Autopilot"
              ? windowsInstructions.slice(10, 12)
              : method === "Azure Enrollment"
                ? subtype.includes("Registered")
                  ? windowsInstructions.slice(3, 5)
                  : windowsInstructions.slice(5, 6)
                : subtype.includes("BYOD")
                  ? windowsInstructions.slice(6, 8)
                  : windowsInstructions.slice(8, 10)
          ).map((line, index) => (
            <Typography key={index} sx={{ mb: 2, whiteSpace: "pre-wrap" }}>
              {t(line)}
            </Typography>
          ))}
        </Box>
      ) : (
        <Typography>
          {t(
            "If you have successfully enrolled a device please navigate to our All Devices page to view your enrolled device.",
          )}
        </Typography>
      )}
      <Stack direction="row" sx={{ gap: 2 }}>
        <Button disabled={step === 0} onClick={() => setStep(step - 1)}>
          {t("Previous")}
        </Button>
        {step < 2 && (
          <Button
            disabled={
              step === 0 &&
              ["Azure Enrollment", "Windows Bulk Enrollment"].includes(
                method,
              ) &&
              !subtype
            }
            onClick={() => setStep(step + 1)}
          >
            {t("Next")}
          </Button>
        )}
      </Stack>
    </Stack>
  );
}
type GuidePage = { title: string; progress: number; choices?: string[] };
const guidePages: Record<string, GuidePage> = {
  owner: {
    title: "Who owns the device?",
    progress: 0,
    choices: ["Employee", "Employer"],
  },
  employee: {
    title: "Do you need DLP or work/personal data separation?",
    progress: 40,
    choices: ["Yes", "No"],
  },
  employer: {
    title: "Do you need to keep work and personal data separate on the device?",
    progress: 20,
    choices: ["Yes", "No"],
  },
  deployed: {
    title: "Do you already have devices deployed in the field?",
    progress: 50,
    choices: ["Yes", "No"],
  },
  gmail: {
    title: "Do your users use a Gmail-based inbox for work email?",
    progress: 40,
    choices: ["Yes", "No"],
  },
  reset: {
    title: "Can these devices be factory reset?",
    progress: 60,
    choices: ["Yes", "No"],
  },
  os: {
    title: "Is the Android OS version 6 or above?",
    progress: 70,
    choices: ["Yes", "No"],
  },
  version: {
    title: "What is the Android OS version?",
    progress: 80,
    choices: ["5 or above", "7 and above"],
  },
  alternative: { title: "Suggested alternative enrollment mode", progress: 85 },
  manual: {
    title:
      "Recommended: Download the Agent app manually on each device and complete provisioning.",
    progress: 80,
  },
  automatic: {
    title:
      "Recommended: Factory-reset the device so a work profile can be created automatically during setup.",
    progress: 80,
  },
  work: {
    title:
      "Recommended: On the device, go to Settings and add the work Google account. Android will create a work profile automatically.",
    progress: 80,
  },
  agent: { title: "Download Agent", progress: 80 },
  feedback: { title: "Preferred future enhancements", progress: 90 },
};
function nextGuidePage(page: string, answer: string) {
  switch (page) {
    case "owner":
      return answer === "Employee" ? "employee" : "employer";
    case "employee":
      return answer === "Yes" ? "work" : "agent";
    case "employer":
      return answer === "Yes" ? "deployed" : "gmail";
    case "deployed":
      return answer === "Yes" ? "manual" : "automatic";
    case "gmail":
      return "reset";
    case "reset":
      return answer === "Yes" ? "version" : "os";
    case "os":
      return answer === "Yes" ? "alternative" : "version";
    case "version":
      return "alternative";
    default:
      return "feedback";
  }
}
function EnrollmentGuide({ close }: { close: () => void }) {
  const { api, can } = useSession();
  const { t } = useTranslation();
  const notice = useNotice();
  const [history, setHistory] = useState<string[]>(["owner"]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [enhancements, setEnhancements] = useState("");
  const [feedback, setFeedback] = useState("");
  const [busy, setBusy] = useState(false);
  const [invalid, setInvalid] = useState(false);
  const [error, setError] = useState<unknown>();
  const key = history.at(-1)!;
  const page = guidePages[key];
  const escape = (value: string) =>
    value.replace(
      /[&<>"']/g,
      (char) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[char]!,
    );
  const advance = () => {
    if (page.choices && !answers[key]) {
      setInvalid(true);
      return;
    }
    setInvalid(false);
    setHistory([...history, nextGuidePage(key, answers[key])]);
  };
  const submit = () => {
    setBusy(true);
    const transcript =
      history
        .filter((key) => key !== "feedback")
        .map(
          (key) =>
            "<p><strong>" +
            escape(guidePages[key].title) +
            "</strong><br>" +
            escape(answers[key] ?? "") +
            "</p>",
        )
        .join("") +
      "<p><strong>Preferred future enhancements</strong><br>" +
      escape(enhancements) +
      "</p><p><strong>Please provide your feedback</strong><br>" +
      escape(feedback) +
      "</p>";
    void api
      .send("POST", dm + "/devices/enrollment/guide", transcript)
      .then(() => {
        notice(t("Successfully submitted enrollment guide.."));
        close();
      })
      .catch((error) => {
        setError(error);
        notice(
          t("Error occurred while sending Enrollment Guide details."),
          "error",
        );
      })
      .finally(() => setBusy(false));
  };
  return (
    <Dialog open onClose={busy ? undefined : close} fullWidth>
      <DialogTitle>{t("Enrollment Guide")}</DialogTitle>
      <DialogContent>
        <Typography variant="h6">{t(page.title)}</Typography>
        {page.choices && (
          <Stack direction="row" sx={{ mt: 3, gap: 2 }}>
            {page.choices.map((answer) => (
              <Button
                key={answer}
                variant={answers[key] === answer ? "contained" : "outlined"}
                onClick={() => {
                  setAnswers({ ...answers, [key]: answer });
                  setInvalid(false);
                }}
              >
                {t(answer)}
              </Button>
            ))}
          </Stack>
        )}
        {key === "feedback" && (
          <Stack sx={{ gap: 3, mt: 3 }}>
            <TextField
              multiline
              label={t("Preferred future enhancements")}
              value={enhancements}
              onChange={(e) => setEnhancements(e.target.value)}
            />
            <TextField
              multiline
              label={t("Please provide your feedback")}
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
            />
          </Stack>
        )}
        {invalid && (
          <Alert severity="error" sx={{ mt: 2 }}>
            {t("This field is required.")}
          </Alert>
        )}
        {!!error && <Failure error={error} />}
      </DialogContent>
      <DialogActions>
        <Button
          disabled={busy || history.length === 1}
          onClick={() => {
            setHistory(history.slice(0, -1));
            setInvalid(false);
          }}
        >
          {t("Back")}
        </Button>
        <Button
          disabled={busy || !can("dm:devices:enrollment-guide:view")}
          onClick={key === "feedback" ? submit : advance}
        >
          {t(key === "feedback" ? "Submit" : "Next")}
        </Button>
      </DialogActions>
      <Stack direction="row" sx={{ p: 2, gap: 2, alignItems: "center" }}>
        <LinearProgress
          variant="determinate"
          value={page.progress}
          sx={{ flex: 1 }}
        />
        <Typography>{page.progress}%</Typography>
      </Stack>
    </Dialog>
  );
}
