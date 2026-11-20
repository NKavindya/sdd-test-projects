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
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Button,
  IconButton,
  MenuItem,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import {
  Add,
  Close,
  ExpandMore,
  Search,
  RestartAlt,
} from "@mui/icons-material";
import { useTranslation } from "react-i18next";
export interface Criterion {
  key: string;
  label: string;
  options?: { value: string; label: string }[];
}
export function SearchFilter({
  criteria,
  onSearch,
  title = "Search Devices",
}: {
  title?: string;
  criteria: Criterion[];
  onSearch: (values: Record<string, string>) => void;
}) {
  const { t } = useTranslation();
  const [tiles, setTiles] = useState<{ key: string; value: string }[]>([]);
  return (
    <Accordion
      defaultExpanded
      elevation={0}
      sx={{
        bgcolor: "#f5f6f7",
        mb: 2,
        border: "1px solid #e8e8e8",
        borderRadius: 2,
      }}
    >
      <AccordionSummary expandIcon={<ExpandMore />}>
        <Search sx={[{ mr: 1 }, { fontSize: "small" }]} />
        <Typography>{t(title)}</Typography>
      </AccordionSummary>
      <AccordionDetails>
        <Stack direction="row" sx={{ flexWrap: "wrap", gap: 1 }}>
          {tiles.map((tile, index) => {
            const criterion = criteria.find((c) => c.key === tile.key);
            return (
              <Stack
                direction="row"
                key={index}
                sx={[{ bgcolor: "white", borderRadius: 1, p: 1 }, { gap: 1 }]}
              >
                <TextField
                  select
                  label={t("Search")}
                  size="small"
                  value={tile.key}
                  sx={{ minWidth: 140 }}
                  onChange={(e) =>
                    setTiles(
                      tiles.map((v, i) =>
                        i === index ? { key: e.target.value, value: "" } : v,
                      ),
                    )
                  }
                >
                  {criteria
                    .filter(
                      (c) =>
                        c.key === tile.key ||
                        !tiles.some((v) => v.key === c.key),
                    )
                    .map((c) => (
                      <MenuItem key={c.key} value={c.key}>
                        {t(c.label)}
                      </MenuItem>
                    ))}
                </TextField>
                <TextField
                  size="small"
                  select={!!criterion?.options}
                  label={t(criterion?.label ?? "Value")}
                  value={tile.value}
                  sx={{ minWidth: 160 }}
                  onChange={(e) =>
                    setTiles(
                      tiles.map((v, i) =>
                        i === index ? { ...v, value: e.target.value } : v,
                      ),
                    )
                  }
                  onKeyDown={(e) => {
                    if (e.key === "Enter")
                      onSearch(
                        Object.fromEntries(
                          tiles
                            .filter((v) => v.value)
                            .map((v) => [v.key, v.value]),
                        ),
                      );
                  }}
                >
                  {criterion?.options?.map((option) => (
                    <MenuItem key={option.value} value={option.value}>
                      {t(option.label)}
                    </MenuItem>
                  ))}
                </TextField>
                <IconButton
                  aria-label={t("Remove")}
                  onClick={() => {
                    const next = tiles.filter((_, i) => i !== index);
                    setTiles(next);
                    if (!next.length) onSearch({});
                  }}
                >
                  <Close />
                </IconButton>
              </Stack>
            );
          })}
          <Tooltip title={t("Add")}>
            <span>
              <IconButton
                color="primary"
                aria-label={t("Add")}
                disabled={tiles.length === criteria.length}
                onClick={() => {
                  const next = criteria.find(
                    (c) => !tiles.some((v) => v.key === c.key),
                  );
                  if (next) setTiles([...tiles, { key: next.key, value: "" }]);
                }}
              >
                <Add />
              </IconButton>
            </span>
          </Tooltip>
          <Button
            disabled={!tiles.length}
            startIcon={<Search />}
            onClick={() =>
              onSearch(
                Object.fromEntries(
                  tiles.filter((v) => v.value).map((v) => [v.key, v.value]),
                ),
              )
            }
          >
            {t("Search")}
          </Button>
          <IconButton
            aria-label={t("Clear")}
            onClick={() => {
              setTiles([]);
              onSearch({});
            }}
          >
            <RestartAlt />
          </IconButton>
        </Stack>
      </AccordionDetails>
    </Accordion>
  );
}
