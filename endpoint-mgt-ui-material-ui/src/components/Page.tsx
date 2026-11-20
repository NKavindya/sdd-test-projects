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
  Box,
  Breadcrumbs,
  Button,
  Checkbox,
  Link,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  Typography,
} from "@mui/material";
import { Link as RouterLink } from "react-router-dom";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import type { RecordData } from "../services/model";
export function Page({
  title,
  description,
  icon,
  actions,
  children,
}: {
  title: string;
  description?: string;
  icon?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  return (
    <Box>
      <Paper elevation={0} sx={{ p: 3, mb: 2, borderRadius: 2 }}>
        <Breadcrumbs sx={{ mb: 2, fontSize: 13 }}>
          <Link component={RouterLink} to="/" underline="hover">
            {t("Home")}
          </Link>
          <Typography sx={{ fontSize: 13 }}>{t(title)}</Typography>
        </Breadcrumbs>
        <Box
          sx={{
            display: "flex",
            justifyContent: "space-between",
            gap: 2,
            alignItems: "center",
          }}
        >
          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            {icon}
            <Typography variant="h4" sx={{ fontSize: 36, fontWeight: 400 }}>
              {t(title)}
            </Typography>
          </Box>
          {actions}
        </Box>
        {description && (
          <Typography color="text.secondary" sx={{ mt: 2, fontSize: 14 }}>
            {t(description)}
          </Typography>
        )}
      </Paper>
      <Paper elevation={0} sx={{ p: 3, borderRadius: 2 }}>
        {children}
      </Paper>
    </Box>
  );
}
export interface Column {
  key: string;
  label: string;
  render?: (row: RecordData) => ReactNode;
}
export function DataTable({
  rows,
  columns,
  id = "id",
  page = 0,
  size = 10,
  total,
  onPage,
  onSize,
  selected,
  onSelect,
}: {
  rows: RecordData[];
  columns: Column[];
  id?: string;
  page?: number;
  size?: number;
  total?: number;
  onPage?: (page: number) => void;
  onSize?: (size: number) => void;
  selected?: string[];
  onSelect?: (ids: string[]) => void;
}) {
  const { t } = useTranslation();
  const key = (row: RecordData) => String(row[id]);
  return (
    <>
      <TableContainer>
        <Table
          size="small"
          aria-label={columns.map((c) => t(c.label)).join(", ")}
        >
          <TableHead>
            <TableRow>
              {onSelect && (
                <TableCell padding="checkbox">
                  <Checkbox
                    slotProps={{ input: { "aria-label": t("Select all") } }}
                    checked={
                      rows.length > 0 &&
                      rows.every((row) => selected?.includes(key(row)))
                    }
                    indeterminate={
                      rows.some((row) => selected?.includes(key(row))) &&
                      !rows.every((row) => selected?.includes(key(row)))
                    }
                    onChange={(_, checked) =>
                      onSelect(checked ? rows.map(key) : [])
                    }
                  />
                </TableCell>
              )}
              {columns.map((c) => (
                <TableCell
                  key={c.key}
                  sx={{ fontWeight: 500, whiteSpace: "nowrap", py: 2 }}
                >
                  {t(c.label)}
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map((row, index) => (
              <TableRow
                key={key(row) === "undefined" ? index : key(row)}
                hover
                selected={selected?.includes(key(row))}
              >
                {onSelect && (
                  <TableCell padding="checkbox">
                    <Checkbox
                      slotProps={{
                        input: { "aria-label": `${t("Select")} ${key(row)}` },
                      }}
                      checked={selected?.includes(key(row)) ?? false}
                      onChange={(_, checked) =>
                        onSelect(
                          checked
                            ? [...(selected ?? []), key(row)]
                            : (selected ?? []).filter((k) => k !== key(row)),
                        )
                      }
                    />
                  </TableCell>
                )}
                {columns.map((c) => (
                  <TableCell key={c.key} sx={{ py: 1.7 }}>
                    {c.render ? c.render(row) : String(row[c.key] ?? "-")}
                  </TableCell>
                ))}
              </TableRow>
            ))}
            {!rows.length && (
              <TableRow>
                <TableCell
                  colSpan={columns.length + 1}
                  align="center"
                  sx={{ py: 8, color: "text.secondary" }}
                >
                  {t("No data available")}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>
      {onPage && (
        <TablePagination
          component="div"
          count={total ?? rows.length}
          page={page}
          rowsPerPage={size}
          onPageChange={(_, page) => onPage(page)}
          rowsPerPageOptions={onSize ? [5, 10, 20, 50, 100] : [size]}
          onRowsPerPageChange={(e) => onSize?.(Number(e.target.value))}
          labelRowsPerPage={t("Rows per page:")}
        />
      )}
    </>
  );
}
export function Empty({
  title,
  subtitle,
  action,
  onClick,
}: {
  title: string;
  subtitle?: string;
  action?: string;
  onClick?: () => void;
}) {
  const { t } = useTranslation();
  return (
    <Box sx={{ textAlign: "center", py: 8 }}>
      <Box sx={{ fontSize: 60, color: "#a9c7dc", mb: 2 }} aria-hidden>
        ◇
      </Box>
      <Typography variant="h6">{t(title)}</Typography>
      {subtitle && (
        <Typography color="text.secondary" sx={{ mb: 2 }}>
          {t(subtitle)}
        </Typography>
      )}
      {action && (
        <Button variant="contained" onClick={onClick}>
          {t(action)}
        </Button>
      )}
    </Box>
  );
}
