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
import { useState, type FormEvent } from "react";
import {
  Alert,
  Box,
  Button,
  Paper,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { Navigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useSession } from "../contexts/Session";
import { ApiError } from "../services/api";
import { Failure } from "../components/Feedback";
export default function Login() {
  const { t } = useTranslation();
  const session = useSession();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>();
  if (session.username) return <Navigate to="/" replace />;
  const submit = (event: FormEvent) => {
    event.preventDefault();
    setSubmitted(true);
    if (!username || !password) return;
    setBusy(true);
    setError(undefined);
    void session
      .login(username, password)
      .catch(setError)
      .finally(() => setBusy(false));
  };
  return (
    <Box
      sx={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        bgcolor: "#f4f5f7",
      }}
    >
      <Paper sx={{ p: 5, maxWidth: 470, m: 3 }}>
        <Typography variant="h3" color="primary" align="center" sx={{ mb: 4 }}>
          Entgra
        </Typography>
        <Alert severity="info" sx={{ mb: 3 }}>
          {t(
            "Entgra EMM portal uses cookies. By logging on to the EMM portal, you are agreeing on the usage of cookies. For more information, refer to our cookie policy and privacy policy.",
          )}
        </Alert>
        <Stack component="form" onSubmit={submit} spacing={3}>
          <TextField
            autoFocus
            label={t("Username")}
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoComplete="username"
            error={submitted && !username}
            helperText={
              submitted && !username
                ? t("Please input your username!")
                : undefined
            }
          />
          <TextField
            type="password"
            label={t("Password")}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            error={submitted && !password}
            helperText={
              submitted && !password
                ? t("Please input your Password!")
                : undefined
            }
          />
          {!!error &&
            (error instanceof ApiError && error.status === 401 ? (
              <Alert severity="error">{t("Invalid Login Details")}</Alert>
            ) : (
              <Failure error={error} />
            ))}
          <Button type="submit" variant="contained" disabled={busy}>
            {t(busy ? "Loading.." : "Log in")}
          </Button>
        </Stack>
      </Paper>
    </Box>
  );
}
