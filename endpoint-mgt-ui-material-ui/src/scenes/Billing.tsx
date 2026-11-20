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
import dayjs from "dayjs";
import { useSession } from "../contexts/Session";
import { items, record, text } from "../services/model";
import { Failure, Loading, Permission } from "../components/Feedback";
import { DataTable, Page } from "../components/Page";
export default function Billing() {
  const { can } = useSession();
  const { t } = useTranslation();
  const { year } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const [from, setFrom] = useState(
    dayjs().subtract(1, "month").subtract(1, "day").format("YYYY-MM-DD"),
  );
  const [to, setTo] = useState(dayjs().subtract(1, "day").format("YYYY-MM-DD"));
  // The billing endpoint inventory does not publish its query or response schema.
  // Leave the surface unloaded until that contract is supplied; no inferred query is sent.
  const resource: { loading: boolean; error: unknown; data: unknown } = {
    loading: false,
    error: undefined,
    data: undefined,
  };
  if (!can("dm:admin:devices:usage:view")) return <Permission />;
  if (year)
    return (
      <Page title="Device Usage">
        <Button onClick={() => navigate("/billing")}>{t("Back")}</Button>
        <DataTable
          rows={items(record(location.state).devices)}
          columns={[
            { key: "deviceIdentifier", label: "Device Identification" },
            { key: "name", label: "Name" },
            { key: "status", label: "Status" },
            { key: "daysUsed", label: "Days Used" },
          ]}
        />
      </Page>
    );
  return (
    <Page title="Usage">
      <Stack direction="row" sx={[{ mb: 3 }, { gap: 2 }]}>
        <TextField
          type="date"
          label={t("Start date :")}
          value={from}
          onChange={(e) => setFrom(e.target.value)}
        />
        <TextField
          type="date"
          label={t("End date :")}
          value={to}
          onChange={(e) => setTo(e.target.value)}
        />
        <Button disabled>{t("View Usage")}</Button>
      </Stack>
      {resource.loading ? (
        <Loading />
      ) : resource.error ? (
        <Failure error={resource.error} />
      ) : (
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill,minmax(250px,1fr))",
            gap: 2,
          }}
        >
          {Object.entries(record(resource.data)).map(([key, value]) => (
            <Card key={key}>
              <CardActionArea
                onClick={() =>
                  navigate("/billing/" + encodeURIComponent(key), {
                    state: value,
                  })
                }
              >
                <CardContent>
                  <Typography>
                    {key === "all" ? t("Full Bill Period") : key}
                  </Typography>
                  <Typography>
                    {t("Device Count")}: {text(record(value).deviceCount, "0")}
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
