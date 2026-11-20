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
  IconButton,
  Link,
  Stack,
  Step,
  StepLabel,
  Stepper,
  Typography,
  Chip,
} from "@mui/material";
import {
  ContentCopy,
  Delete,
  Edit,
  Publish,
  Unpublished,
  ArrowUpward,
  ArrowDownward,
} from "@mui/icons-material";
import { useNavigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { DndContext, closestCenter, type DragEndEvent } from "@dnd-kit/core";
import {
  SortableContext,
  useSortable,
  arrayMove,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useSession } from "../contexts/Session";
import { dm } from "../services/api";
import { count, items, record, text, type RecordData } from "../services/model";
import { useResource } from "../hooks/useResource";
import {
  Confirm,
  Failure,
  Loading,
  Permission,
  useNotice,
} from "../components/Feedback";
import { DataTable, Empty, Page } from "../components/Page";
import { SearchFilter } from "../components/SearchFilter";
export default function Policies() {
  const { api, can } = useSession();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const notice = useNotice();
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [selected, setSelected] = useState<string[]>([]);
  const [action, setAction] = useState("");
  const resource = useResource(
    (signal) =>
      can("dm:policies:view")
        ? api.get(
            dm + "/policies/list",
            { ...filters, offset: page * size, limit: size },
            signal,
          )
        : Promise.resolve(undefined),
    [page, size, JSON.stringify(filters)],
  );
  const rows = items(resource.data);
  const active = rows
    .filter((row) => selected.includes(text(row.id)))
    .some((row) => row.active === true);
  if (!can("dm:policies:view")) return <Permission />;
  return (
    <Page
      title="Policies"
      actions={
        can("pm:policies:change") ? (
          <Stack direction="row" sx={{ gap: 2 }}>
            <Button onClick={() => navigate("/policy/priority")}>
              {t("Policy Priority")}
            </Button>
            <Button
              variant="contained"
              onClick={() => setAction("apply-changes")}
            >
              {t("Apply Changes to Devices")}
            </Button>
          </Stack>
        ) : undefined
      }
    >
      <SearchFilter
        title="Search Policies"
        criteria={[
          { key: "name", label: "Name" },
          {
            key: "type",
            label: "Policy Type",
            options: ["GENERAL", "CORRECTIVE"].map((value) => ({
              value,
              label: value,
            })),
          },
          {
            key: "status",
            label: "Status",
            options: ["ACTIVE", "INACTIVE"].map((value) => ({
              value,
              label: value,
            })),
          },
        ]}
        onSearch={(values) => {
          setFilters(values);
          setPage(0);
          setSelected([]);
        }}
      />
      <Stack direction="row" sx={{ gap: 1 }}>
        {[
          ["remove-policy", "pm:policies:remove", <Delete />],
          ["activate-policy", "pm:policies:activate", <Publish />],
          ["deactivate-policy", "pm:policies:deactivate", <Unpublished />],
        ].map(
          ([action, scope, icon]) =>
            can(String(scope)) && (
              <IconButton
                key={String(action)}
                aria-label={t(String(action))}
                disabled={
                  !selected.length ||
                  (action === "activate-policy" || action === "remove-policy"
                    ? active
                    : !active)
                }
                onClick={() => setAction(String(action))}
              >
                {icon}
              </IconButton>
            ),
        )}
      </Stack>
      {resource.loading ? (
        <Loading />
      ) : resource.error ? (
        <Failure error={resource.error} retry={resource.reload} />
      ) : !rows.length ? (
        <Empty
          title="There are no Policies to show"
          subtitle="You can add new Policy."
          action={can("pm:policies:add") ? "Add New Policy" : undefined}
          onClick={() => navigate("/policy/add")}
        />
      ) : (
        <DataTable
          rows={rows}
          selected={selected}
          onSelect={setSelected}
          page={page}
          size={size}
          total={count(resource.data)}
          onPage={(page) => {
            setPage(page);
            setSelected([]);
          }}
          onSize={(size) => {
            setSize(size);
            setPage(0);
          }}
          columns={[
            { key: "id", label: "ID" },
            {
              key: "policyName",
              label: "Name",
              render: (row) => (
                <Link
                  component="button"
                  onClick={() => navigate("/policy/view/" + row.id)}
                >
                  {text(row.policyName)}
                </Link>
              ),
            },
            {
              key: "platform",
              label: "Type",
              render: (row) => text(record(row.profile).deviceType),
            },
            {
              key: "active",
              label: "Status",
              render: (row) => (
                <Chip
                  size="small"
                  label={t(row.active ? "ACTIVE" : "INACTIVE")}
                />
              ),
            },
            { key: "priorityId", label: "Priority" },
            { key: "compliance", label: "Compliance" },
            { key: "policyType", label: "Policy Type" },
            {
              key: "actions",
              label: "Actions",
              render: (row) => (
                <>
                  {can("pm:policies:update") && (
                    <>
                      <IconButton
                        aria-label={t("Edit")}
                        onClick={() => navigate("/policy/edit/" + row.id)}
                      >
                        <Edit />
                      </IconButton>
                      <IconButton
                        aria-label={t("Duplicate")}
                        onClick={() => navigate("/policy/duplicate/" + row.id)}
                      >
                        <ContentCopy />
                      </IconButton>
                    </>
                  )}
                </>
              ),
            },
          ]}
        />
      )}{" "}
      {action && (
        <Confirm
          title={
            action === "apply-changes"
              ? "Apply Changes to Devices"
              : action === "remove-policy"
                ? "Remove"
                : action === "activate-policy"
                  ? "Publish"
                  : "Unpublish"
          }
          body={
            action === "apply-changes"
              ? "Changes done to the following policies and/or policy priority will be applied to all the enrolled devices…"
              : action === "remove-policy"
                ? "Do you really want to remove the selected policy(s)?"
                : action === "activate-policy"
                  ? "Do you really want to publish the selected policy(s)?"
                  : "Do you really want to unpublish the selected policy(s)?"
          }
          onClose={() => setAction("")}
          onConfirm={async () => {
            await api.send(
              action === "apply-changes" ? "PUT" : "POST",
              dm + "/policies/" + action,
              action === "apply-changes" ? null : selected.map(Number),
            );
            resource.reload();
            setSelected([]);
            notice(
              t(
                action === "apply-changes"
                  ? "Changes have been successfully updated."
                  : "Success",
              ),
            );
          }}
        />
      )}
    </Page>
  );
}
export function PolicyPriority() {
  const { api, can } = useSession();
  const { t } = useTranslation();
  const notice = useNotice();
  const [ordered, setOrdered] = useState<RecordData[] | null>(null);
  const resource = useResource(
    (signal) =>
      can("dm:policies:view")
        ? api.get(dm + "/policies", { offset: 0, limit: 0 }, signal)
        : Promise.resolve([]),
    [],
  );
  const rows = ordered ?? items(resource.data);
  if (!can("dm:policies:view")) return <Permission />;
  const move = (from: number, to: number) =>
    setOrdered(arrayMove(rows, from, to));
  const drag = (event: DragEndEvent) => {
    if (event.over) {
      const from = rows.findIndex(
        (row) => text(row.id) === String(event.active.id),
      );
      const to = rows.findIndex(
        (row) => text(row.id) === String(event.over?.id),
      );
      if (from >= 0 && to >= 0) move(from, to);
    }
  };
  return (
    <Page title="Policy Priority">
      {resource.loading ? (
        <Loading />
      ) : resource.error ? (
        <Failure error={resource.error} />
      ) : (
        <DndContext collisionDetection={closestCenter} onDragEnd={drag}>
          <SortableContext
            items={rows.map((row) => text(row.id))}
            strategy={verticalListSortingStrategy}
          >
            {rows.map((row, index) => (
              <SortablePolicy
                key={text(row.id)}
                row={row}
                index={index}
                length={rows.length}
                move={move}
              />
            ))}
          </SortableContext>
        </DndContext>
      )}
      <Button
        sx={{ mt: 3 }}
        variant="contained"
        disabled={!can("pm:policies:priorities:update")}
        onClick={() => {
          void api
            .send(
              "PUT",
              dm + "/policies/priorities",
              rows.map((row, i) => ({ id: row.id, priority: i + 1 })),
            )
            .then(() => notice(t("Policy Priorities successfully updated.")))
            .catch(() => notice(t("Error"), "error"));
        }}
      >
        {t("Save")}
      </Button>
    </Page>
  );
}
function SortablePolicy({
  row,
  index,
  length,
  move,
}: {
  row: RecordData;
  index: number;
  length: number;
  move: (from: number, to: number) => void;
}) {
  const { t } = useTranslation();
  const sortable = useSortable({ id: text(row.id) });
  return (
    <Stack
      ref={sortable.setNodeRef}
      direction="row"
      sx={[
        {
          p: 2,
          mb: 1,
          border: "1px solid #ddd",
          borderRadius: 1,
          transform: CSS.Transform.toString(sortable.transform),
          transition: sortable.transition,
        },
        { alignItems: "center", gap: 2 },
      ]}
    >
      <Button
        {...sortable.attributes}
        {...sortable.listeners}
        aria-label={t("Priority")}
      >
        ☷
      </Button>
      <Typography sx={{ flex: 1 }}>{text(row.policyName)}</Typography>
      <IconButton
        disabled={!index}
        aria-label={t("Move up")}
        onClick={() => move(index, index - 1)}
      >
        <ArrowUpward />
      </IconButton>
      <IconButton
        disabled={index === length - 1}
        aria-label={t("Move down")}
        onClick={() => move(index, index + 1)}
      >
        <ArrowDownward />
      </IconButton>
    </Stack>
  );
}
export function PolicyEditor({
  mode,
}: {
  mode: "add" | "edit" | "duplicate" | "view";
}) {
  const { api, can } = useSession();
  const { t } = useTranslation();
  const { policyId } = useParams();
  const [step, setStep] = useState(0);
  const [platform, setPlatform] = useState("");
  const resource = useResource(
    (signal) =>
      policyId
        ? api.get(
            dm + "/policies/" + encodeURIComponent(policyId),
            undefined,
            signal,
          )
        : Promise.resolve(undefined),
    [policyId],
  );
  const scope =
    mode === "add"
      ? "pm:policies:add"
      : mode === "view"
        ? "pm:policies:details:view"
        : "pm:policies:update";
  if (!can(scope)) return <Permission />;
  const policy = record(resource.data);
  return (
    <Page
      title={
        mode === "add"
          ? "Add New Policy"
          : mode === "view"
            ? text(policy.policyName, "Policy")
            : mode === "edit"
              ? "Edit Policy"
              : "Duplicate Policy"
      }
    >
      {policyId && resource.loading ? (
        <Loading />
      ) : resource.error ? (
        <Failure error={resource.error} />
      ) : (
        <>
          <Stepper activeStep={step} sx={{ mb: 4 }}>
            {[
              "Select a Platform",
              "Configure profile",
              "Select policy type",
              "Assign to groups",
              "Publish to devices",
              "Finish",
            ].map((label) => (
              <Step key={label}>
                <StepLabel>{t(label)}</StepLabel>
              </Step>
            ))}
          </Stepper>
          {step === 0 ? (
            <Stack direction="row" sx={{ gap: 3 }}>
              {["android", "ios", "windows"].map((p) => (
                <Button
                  variant={platform === p ? "contained" : "outlined"}
                  key={p}
                  onClick={() => setPlatform(p)}
                  sx={{ minHeight: 150, flex: 1 }}
                >
                  {t(p)}
                </Button>
              ))}
            </Stack>
          ) : (
            <Box>
              <Typography variant="h6">{t("Configure profile")}</Typography>
              {items(record(policy.profile).profileFeaturesList).map(
                (feature) => (
                  <Box key={text(feature.featureCode)} sx={{ p: 2 }}>
                    <Typography>{text(feature.featureCode)}</Typography>
                    <Typography>{text(feature.content)}</Typography>
                  </Box>
                ),
              )}
            </Box>
          )}
          <Stack
            direction="row"
            sx={[{ mt: 4 }, { justifyContent: "flex-end" }]}
          >
            <Button disabled={step === 0} onClick={() => setStep(step - 1)}>
              {t("Back")}
            </Button>
            <Button
              disabled={!platform || step === 1}
              onClick={() => setStep(step + 1)}
            >
              {t("Continue")}
            </Button>
          </Stack>
        </>
      )}
    </Page>
  );
}
