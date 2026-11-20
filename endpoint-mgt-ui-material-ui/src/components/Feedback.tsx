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
import {
  createContext,
  useCallback,
  useContext,
  useState,
  type ReactNode,
} from "react";
import {
  Alert,
  AlertTitle,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Snackbar,
  TextField,
  Typography,
} from "@mui/material";
import { useTranslation } from "react-i18next";
import { ApiError } from "../services/api";
const Notice = createContext<
  (
    message: string,
    severity?: "success" | "error" | "warning" | "info",
    title?: string,
  ) => void
>(() => {});
export const useNotice = () => useContext(Notice);
export function FeedbackProvider({ children }: { children: ReactNode }) {
  const [notice, setNotice] = useState<{
    message: string;
    severity: "success" | "error" | "warning" | "info";
    title?: string;
  }>();
  const notify = useCallback(
    (
      message: string,
      severity: "success" | "error" | "warning" | "info" = "success",
      title?: string,
    ) => setNotice({ message, severity, title }),
    [],
  );
  return (
    <Notice.Provider value={notify}>
      {children}
      <Snackbar
        open={!!notice}
        autoHideDuration={
          notice?.severity === "error"
            ? 10000
            : notice?.severity === "info"
              ? 5000
              : 4000
        }
        onClose={() => setNotice(undefined)}
      >
        <Alert severity={notice?.severity}>
          {notice?.title && <AlertTitle>{notice.title}</AlertTitle>}
          {notice?.message}
        </Alert>
      </Snackbar>
    </Notice.Provider>
  );
}
export function Permission() {
  const { t } = useTranslation();
  return (
    <Box sx={{ textAlign: "center", py: 10 }}>
      <Typography variant="h5">
        {t(
          "We are sorry, You do not have access to this page or resources for some reason.",
        )}
      </Typography>
      <Typography sx={{ mt: 2 }}>
        {t("Please contact system administrator.")}
      </Typography>
    </Box>
  );
}
export function Loading() {
  const { t } = useTranslation();
  return (
    <Box sx={{ textAlign: "center", p: 5 }}>
      <CircularProgress aria-label={t("Loading...")} />
    </Box>
  );
}
export function Failure({
  error,
  retry,
}: {
  error: unknown;
  retry?: () => void;
}) {
  const { t } = useTranslation();
  if (error instanceof ApiError && error.status === 403) return <Permission />;
  return (
    <Alert
      severity="error"
      action={
        retry ? (
          <Button color="inherit" onClick={retry}>
            {t("Try again")}
          </Button>
        ) : undefined
      }
    >
      {t("Error")}
      {error instanceof ApiError &&
      [400, 409].includes(error.status) &&
      error.message
        ? `: ${error.message}`
        : ""}
    </Alert>
  );
}
export function Confirm({
  title,
  body,
  phrase,
  onClose,
  onConfirm,
}: {
  title: string;
  body: string;
  phrase?: string;
  onClose: () => void;
  onConfirm: () => Promise<void>;
}) {
  const { t } = useTranslation();
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>();
  return (
    <Dialog open onClose={busy ? undefined : onClose} fullWidth maxWidth="sm">
      <DialogTitle>{t(title)}</DialogTitle>
      <DialogContent>
        <Typography>{t(body)}</Typography>
        {phrase && (
          <>
            <Typography color="error" sx={{ mt: 2 }}>
              {t("Enter your username:")} {phrase}
            </Typography>
            <TextField
              autoFocus
              fullWidth
              label={t("Enter your username:")}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              sx={{ mt: 2 }}
            />
          </>
        )}
        {!!error && <Failure error={error} />}
      </DialogContent>
      <DialogActions>
        <Button disabled={busy} onClick={onClose}>
          {t("Cancel")}
        </Button>
        <Button
          color="error"
          disabled={busy || (!!phrase && input !== phrase)}
          onClick={() => {
            setBusy(true);
            void onConfirm()
              .then(onClose)
              .catch(setError)
              .finally(() => setBusy(false));
          }}
        >
          {busy ? <CircularProgress size={20} /> : t(title)}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
