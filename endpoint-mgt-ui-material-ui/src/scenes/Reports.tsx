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
  Box,
  Button,
  Card,
  CardActionArea,
  CardContent,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useSession } from "../contexts/Session";
import { dm } from "../services/api";
import { items, record, text, type RecordData } from "../services/model";
import { useResource } from "../hooks/useResource";
import { Failure, Loading, Permission } from "../components/Feedback";
import { Empty, Page } from "../components/Page";
export default function Reports() {
  const { api, domain } = useSession();
  const { categoryId } = useParams();
  const navigate = useNavigate();
  const resource = useResource(
    (signal) =>
      api.get(
        dm +
          "/metadata/" +
          encodeURIComponent(domain + "_birt_report_permission"),
        undefined,
        signal,
      ),
    [domain],
  );
  let categories: RecordData[] = [];
  try {
    categories = items(JSON.parse(text(record(resource.data).metaValue)));
  } catch {
    /* Empty report metadata has a defined empty state. */
  }
  const category = categories.find(
    (category) =>
      text(category.name).trim().toLowerCase() ===
      categoryId?.trim().toLowerCase(),
  );
  const cards = categoryId
    ? items(category?.reports)
    : categories.filter((category) => items(category.reports).length > 0);
  return (
    <Page
      title={categoryId ?? "Home"}
      description="This dashboard provides a comprehensive overview of device activity through various reports, including location history."
    >
      {resource.loading ? (
        <Loading />
      ) : resource.error ? (
        <Failure error={resource.error} />
      ) : !cards.length ? (
        <Empty
          title={
            categoryId
              ? "No reports found in this category."
              : "No categories found"
          }
        />
      ) : (
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill,minmax(260px,1fr))",
            gap: 3,
          }}
        >
          {cards.map((card, index) => (
            <Card variant="outlined" key={index}>
              <CardActionArea
                onClick={() =>
                  categoryId
                    ? navigate(
                        "/reports/dynamic/" +
                          encodeURIComponent(text(card.report_name)),
                        { state: card },
                      )
                    : navigate(
                        "/reports/" + encodeURIComponent(text(card.name)),
                      )
                }
              >
                <CardContent>
                  <Typography variant="h6">
                    {text(card.name ?? card.report_name).replaceAll("_", " ")}
                  </Typography>
                  <Typography color="text.secondary">
                    {text(card.description)}
                  </Typography>
                </CardContent>
              </CardActionArea>
            </Card>
          ))}
        </Box>
      )}
    </Page>
  );
}
export function DynamicReport() {
  const { can } = useSession();
  const { t } = useTranslation();
  const location = useLocation();
  const definition = record(location.state);
  const [values, setValues] = useState<Record<string, string>>({});
  if (!can("dm:devices:details")) return <Permission />;
  if (!Object.keys(definition).length)
    return (
      <Page title="No Report Configuration">
        <Typography>
          {t(
            "No report configuration found. Please navigate from the reports list.",
          )}
        </Typography>
      </Page>
    );
  return (
    <Page title={text(definition.report_name)}>
      <Stack sx={{ gap: 2 }}>
        {Object.entries(record(definition.parameters))
          .filter(([key]) => !key.toLowerCase().includes("tenant"))
          .map(([key, definition]) => (
            <TextField
              key={key}
              label={key.replace(/([A-Z])/g, " $1")}
              type={record(definition).dataType === "date" ? "date" : "text"}
              value={values[key] ?? ""}
              onChange={(e) => setValues({ ...values, [key]: e.target.value })}
            />
          ))}
        <Button disabled>{t("Download Report")}</Button>
      </Stack>
    </Page>
  );
}
