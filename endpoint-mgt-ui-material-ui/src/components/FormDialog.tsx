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
import { useState } from "react";
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  Stack,
  TextField,
} from "@mui/material";
import { useTranslation } from "react-i18next";
import { Failure } from "./Feedback";
export interface Field {
  key: string;
  label: string;
  required?: boolean;
  type?: string;
  options?: { value: string; label: string }[];
  multiline?: boolean;
  validate?: (value: string) => boolean;
}
export function FormDialog({
  title,
  fields,
  initial = {},
  save,
  close,
  submitLabel = "Save",
  submitDisabled = false,
}: {
  title: string;
  fields: Field[];
  initial?: Record<string, string>;
  save: (values: Record<string, string>) => Promise<void>;
  close: () => void;
  submitLabel?: string;
  submitDisabled?: boolean;
}) {
  const { t } = useTranslation();
  const [values, setValues] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [attempt, setAttempt] = useState(false);
  const [error, setError] = useState<unknown>();
  const invalid = (f: Field) =>
    (!!f.required && !values[f.key]?.trim()) ||
    (!!f.validate && !f.validate(values[f.key] ?? ""));
  return (
    <Dialog open onClose={busy ? undefined : close} fullWidth maxWidth="sm">
      <DialogTitle>{t(title)}</DialogTitle>
      <Stack
        component="form"
        onSubmit={(e) => {
          e.preventDefault();
          setAttempt(true);
          if (submitDisabled || fields.some(invalid)) return;
          setBusy(true);
          void save(values)
            .then(close)
            .catch(setError)
            .finally(() => setBusy(false));
        }}
      >
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            {fields.map((field) => (
              <TextField
                key={field.key}
                label={t(field.label)}
                type={field.type ?? "text"}
                required={field.required}
                multiline={field.multiline}
                minRows={field.multiline ? 3 : undefined}
                select={!!field.options}
                value={values[field.key] ?? ""}
                onChange={(e) =>
                  setValues({ ...values, [field.key]: e.target.value })
                }
                error={attempt && invalid(field)}
                helperText={
                  attempt && invalid(field)
                    ? t("This field is required.")
                    : undefined
                }
              >
                {field.options?.map((option) => (
                  <MenuItem key={option.value} value={option.value}>
                    {t(option.label)}
                  </MenuItem>
                ))}
              </TextField>
            ))}
            {!!error && <Failure error={error} />}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button disabled={busy} onClick={close}>
            {t("Cancel")}
          </Button>
          <Button type="submit" disabled={busy || submitDisabled}>
            {t(busy ? "Loading..." : submitLabel)}
          </Button>
        </DialogActions>
      </Stack>
    </Dialog>
  );
}
