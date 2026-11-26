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
  Group,
  Modal,
  Progress,
  Radio,
  Stack,
  Text,
  Textarea,
  Title,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { useTranslation } from "react-i18next";
import {
  sendEnrollmentGuide,
  escapeHtml,
} from "../../../services/api/enrollment";
import { actionFailure } from "../../../services/utils/errors";
type Node =
  | "owner"
  | "employer"
  | "deployed"
  | "gmail"
  | "reset"
  | "os"
  | "version"
  | "alternative"
  | "employee"
  | "recommendManual"
  | "recommendReset"
  | "recommendWork"
  | "recommendAgent"
  | "recommendIdentifier"
  | "feedback";
const progress: Record<Node, number> = {
  owner: 0,
  employer: 20,
  deployed: 50,
  gmail: 40,
  reset: 60,
  os: 70,
  version: 80,
  alternative: 85,
  employee: 40,
  recommendManual: 80,
  recommendReset: 80,
  recommendWork: 80,
  recommendAgent: 80,
  recommendIdentifier: 80,
  feedback: 90,
};
export default function EnrollmentGuide({ close }: { close: () => void }) {
  const { t } = useTranslation();
  const [path, setPath] = useState<Node[]>(["owner"]);
  const node = path[path.length - 1];
  const [answers, setAnswers] = useState<Partial<Record<Node, string>>>({});
  const [invalid, setInvalid] = useState(false);
  const [enhancements, setEnhancements] = useState("");
  const [feedback, setFeedback] = useState("");
  const [busy, setBusy] = useState(false);
  const isRecommendation =
    node.startsWith("recommend") || node === "alternative";
  const answer = answers[node] ?? "";
  const options =
    node === "owner"
      ? ["employee", "employer"]
      : node === "version"
        ? ["osFive", "osSeven"]
        : ["yes", "no"];
  function next() {
    if (!isRecommendation && !answer) {
      setInvalid(true);
      return;
    }
    let target: Node = "feedback";
    switch (node) {
      case "owner":
        target = answer === "employee" ? "employee" : "employer";
        break;
      case "employee":
        target = answer === "yes" ? "recommendWork" : "recommendAgent";
        break;
      case "employer":
        target = answer === "yes" ? "deployed" : "gmail";
        break;
      case "deployed":
        target = answer === "yes" ? "recommendManual" : "recommendReset";
        break;
      case "gmail":
        target = "reset";
        break;
      case "reset":
        target = answer === "yes" ? "version" : "os";
        break;
      case "os":
        target = answer === "yes" ? "recommendIdentifier" : "version";
        break;
      case "version":
        target = "alternative";
        break;
    }
    setInvalid(false);
    setPath([...path, target]);
  }
  async function submit() {
    setBusy(true);
    try {
      const transcript =
        path
          .filter((n) => n !== "feedback")
          .map(
            (n) =>
              `<p><strong>${escapeHtml(t("guide_" + n))}</strong>${answers[n] ? ": " + escapeHtml(t(answers[n]!)) : ""}</p>`,
          )
          .join("") +
        `<p>${escapeHtml(t("preferredEnhancements"))}: ${escapeHtml(enhancements)}</p><p>${escapeHtml(t("provideFeedback"))}: ${escapeHtml(feedback)}</p>`;
      await sendEnrollmentGuide(transcript);
      notifications.show({ title: t("success"), message: t("guideSuccess") });
      close();
    } catch (error) {
      notifications.show({
        title: t("error"),
        ...actionFailure(error, t("guideFailure")),
      });
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal
      opened
      onClose={close}
      title={t("enrollmentGuide")}
      closeOnClickOutside={!busy}
      closeOnEscape={!busy}
      withCloseButton={!busy}
    >
      <Stack>
        <Title order={4}>{t("guide_" + node)}</Title>
        {node === "feedback" ? (
          <>
            <Textarea
              label={t("preferredEnhancements")}
              value={enhancements}
              onChange={(e) => setEnhancements(e.target.value)}
            />
            <Textarea
              label={t("provideFeedback")}
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
            />
          </>
        ) : !isRecommendation ? (
          <Radio.Group
            value={answer}
            onChange={(value) => {
              setAnswers({ ...answers, [node]: value });
              setInvalid(false);
            }}
            error={invalid ? t("fieldRequired") : undefined}
          >
            <Group>
              {options.map((o) => (
                <Radio value={o} label={t(o)} key={o} />
              ))}
            </Group>
          </Radio.Group>
        ) : null}
        {node === "alternative" && (
          <Text>
            {t(
              answers.version === "osSeven"
                ? "guideAlternativeQr"
                : "guideAlternativeNfc",
            )}
          </Text>
        )}
        <Group justify="end">
          <Button
            variant="default"
            disabled={path.length === 1 || busy}
            onClick={() => {
              setPath(path.slice(0, -1));
              setInvalid(false);
            }}
          >
            {t("back")}
          </Button>
          {node === "feedback" ? (
            <Button loading={busy} onClick={() => void submit()}>
              {t("submit")}
            </Button>
          ) : (
            <Button onClick={next}>{t("next")}</Button>
          )}
        </Group>
        <Group gap="xs">
          <Progress value={progress[node]} style={{ flex: 1 }} />
          <Text size="sm">{progress[node]}%</Text>
        </Group>
      </Stack>
    </Modal>
  );
}
