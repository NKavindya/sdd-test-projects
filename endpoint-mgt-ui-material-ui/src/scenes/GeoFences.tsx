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
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Stack,
  TextField,
} from "@mui/material";
import { Delete, Edit } from "@mui/icons-material";
import { MapContainer, TileLayer, Circle, useMapEvents } from "react-leaflet";
import { useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useSession } from "../contexts/Session";
import { dm } from "../services/api";
import { count, items, text, type RecordData } from "../services/model";
import { useResource } from "../hooks/useResource";
import { Confirm, Failure, Loading, Permission } from "../components/Feedback";
import { DataTable, Empty, Page } from "../components/Page";
export default function GeoFences() {
  const { api, can } = useSession();
  const { t } = useTranslation();
  const [query, setQuery] = useSearchParams();
  const [page, setPage] = useState(0);
  const [name, setName] = useState("");
  const [filter, setFilter] = useState("");
  const [edit, setEdit] = useState<RecordData>();
  const [remove, setRemove] = useState<RecordData>();
  const resource = useResource(
    (signal) =>
      can("dm:geo:geo-fence:manage")
        ? api.get(
            dm + "/geo-services/geo-fence",
            {
              offset: page * 10,
              limit: 10,
              requireEventData: true,
              name: filter,
            },
            signal,
          )
        : Promise.resolve(undefined),
    [page, filter],
  );
  if (!can("dm:geo:geo-fence:manage")) return <Permission />;
  return (
    <Page
      title="Geo Fences"
      actions={
        <Button onClick={() => setQuery({ "add-new-geo-fence": "true" })}>
          {t("Create New Geo Fence")}
        </Button>
      }
    >
      <Stack direction="row" sx={{ mb: 3 }}>
        <TextField
          size="small"
          label={t("Name")}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <Button
          onClick={() => {
            setFilter(name);
            setPage(0);
          }}
        >
          {t("Search")}
        </Button>
      </Stack>
      {resource.loading ? (
        <Loading />
      ) : resource.error ? (
        <Failure error={resource.error} />
      ) : !items(resource.data).length ? (
        <Empty
          title="There are no geo fences to show"
          subtitle="You can create a new geo fence."
          action="Create New Geo Fence"
          onClick={() => setQuery({ "add-new-geo-fence": "true" })}
        />
      ) : (
        <DataTable
          rows={items(resource.data)}
          id="id"
          total={count(resource.data)}
          page={page}
          onPage={setPage}
          columns={[
            { key: "fenceName", label: "Name" },
            { key: "description", label: "Description" },
            { key: "fenceShape", label: "Shape" },
            {
              key: "actions",
              label: "Actions",
              render: (row) => (
                <>
                  <IconButton
                    aria-label={t("Edit")}
                    onClick={() => setEdit(row)}
                  >
                    <Edit />
                  </IconButton>
                  <IconButton
                    aria-label={t("Delete")}
                    onClick={() => setRemove(row)}
                  >
                    <Delete />
                  </IconButton>
                </>
              ),
            },
          ]}
        />
      )}{" "}
      {(query.has("add-new-geo-fence") || edit) && (
        <FenceForm
          initial={edit}
          close={() => {
            setEdit(undefined);
            setQuery({});
          }}
          save={async (body) => {
            await api.send(
              edit ? "PUT" : "POST",
              dm + "/geo-services/geo-fence" + (edit ? "/" + edit.id : ""),
              body,
            );
            resource.reload();
          }}
        />
      )}
      {remove && (
        <Confirm
          title="Delete"
          body="Sure to Delete?"
          onClose={() => setRemove(undefined)}
          onConfirm={async () => {
            await api.send(
              "DELETE",
              dm + "/geo-services/geo-fence/" + remove.id,
            );
            resource.reload();
          }}
        />
      )}
    </Page>
  );
}
function FenceForm({
  initial,
  close,
  save,
}: {
  initial?: RecordData;
  close: () => void;
  save: (body: RecordData) => Promise<void>;
}) {
  const { config, can } = useSession();
  const { t } = useTranslation();
  const [name, setName] = useState(text(initial?.fenceName));
  const [description, setDescription] = useState(text(initial?.description));
  const [groups, setGroups] = useState("");
  const [lat, setLat] = useState(
    Number(initial?.latitude ?? config.geoMap.geofences.defaultCenter[0]),
  );
  const [lng, setLng] = useState(
    Number(initial?.longitude ?? config.geoMap.geofences.defaultCenter[1]),
  );
  const [radius, setRadius] = useState(Number(initial?.radius ?? 500));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>();
  return (
    <Dialog open onClose={busy ? undefined : close} fullWidth maxWidth="md">
      <DialogTitle>
        {t(initial ? "EDIT GEO FENCE" : "ADD NEW GEO FENCE")}
      </DialogTitle>
      <DialogContent>
        <Stack sx={[{ pt: 1 }, { gap: 2 }]}>
          <TextField
            label={t("Geo Fence Name")}
            value={name}
            required
            onChange={(e) => setName(e.target.value)}
          />
          <TextField
            label={t("Description")}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
          <TextField
            label={t("Device Group(s)")}
            value={groups}
            onChange={(e) => setGroups(e.target.value)}
          />
          <Stack direction="row" sx={{ gap: 2 }}>
            {[
              ["Latitude", lat, setLat],
              ["Longitude", lng, setLng],
              ["Radius", radius, setRadius],
            ].map(([label, value, setter]) => (
              <TextField
                key={String(label)}
                type="number"
                label={t(String(label))}
                value={Number(value)}
                onChange={(e) =>
                  (setter as (value: number) => void)(Number(e.target.value))
                }
              />
            ))}
          </Stack>
          <Box sx={{ height: 300 }}>
            <MapContainer
              center={[lat, lng]}
              zoom={config.geoMap.geofences.defaultZoomLevel}
              style={{ height: "100%" }}
            >
              <TileLayer
                url={config.geoMap.url}
                attribution={config.geoMap.attribution}
              />
              <Circle center={[lat, lng]} radius={radius} />
              <Picker
                select={(lat, lng) => {
                  setLat(lat);
                  setLng(lng);
                }}
              />
            </MapContainer>
          </Box>
          {!!error && <Failure error={error} />}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={close}>{t("Cancel")}</Button>
        <Button
          disabled={
            busy ||
            !name ||
            !groups ||
            !can("dm:conf:view") ||
            !Array.isArray(initial?.eventConfig) ||
            !initial.eventConfig.length
          }
          onClick={() => {
            setBusy(true);
            void save({
              fenceName: name,
              description,
              fenceShape: "circle",
              latitude: lat,
              longitude: lng,
              radius,
              groupIds: groups.split(",").map(Number),
              eventConfig: initial?.eventConfig ?? [],
            })
              .then(close)
              .catch(setError)
              .finally(() => setBusy(false));
          }}
        >
          {t(initial ? "Update" : "Create")}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
function Picker({ select }: { select: (lat: number, lng: number) => void }) {
  useMapEvents({
    click: (event) => select(event.latlng.lat, event.latlng.lng),
  });
  return null;
}
