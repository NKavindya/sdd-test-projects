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
import { useEffect, useState } from "react";
import {
  Box,
  Button,
  Group,
  Paper,
  Portal,
  Progress,
  Stack,
  Text,
  Title,
} from "@mantine/core";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
const targets = [
  "enrollDevice",
  "platform-tabs",
  "enrollment-guide",
  "enrollment-instructions",
  "allDevices",
  "create",
  "policies",
  "configurations",
  "appStore",
  "appPublisher",
  "profile",
];
export default function UiTour({
  opened,
  onClose,
}: {
  opened: boolean;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [anchor, setAnchor] = useState<DOMRect | null>(null);
  useEffect(() => {
    if (!opened) return;
    const target = document.getElementById("tour-" + targets[step]);
    if (!target) {
      if (step < 10) setStep((value) => value + 1);
      else onClose();
      return;
    }
    setAnchor(target.getBoundingClientRect());
  }, [step, opened, onClose]);
  if (!opened) return null;
  function next() {
    if (step === 10) {
      onClose();
      setStep(0);
      return;
    }
    if (step === 0) navigate("/devices/enroll");
    setStep((value) => value + 1);
  }
  return (
    <Portal>
      {anchor && (
        <>
          <Box
            style={{
              position: "fixed",
              inset: 0,
              bottom: "auto",
              height: anchor.top,
              background: "#0008",
              zIndex: 300,
            }}
          />
          <Box
            style={{
              position: "fixed",
              top: anchor.bottom,
              bottom: 0,
              left: 0,
              right: 0,
              background: "#0008",
              zIndex: 300,
            }}
          />
          <Box
            style={{
              position: "fixed",
              top: anchor.top,
              height: anchor.height,
              left: 0,
              width: anchor.left,
              background: "#0008",
              zIndex: 300,
            }}
          />
          <Box
            style={{
              position: "fixed",
              top: anchor.top,
              height: anchor.height,
              left: anchor.right,
              right: 0,
              background: "#0008",
              zIndex: 300,
            }}
          />
        </>
      )}
      <Paper
        shadow="xl"
        p="lg"
        w={360}
        maw="90vw"
        style={{
          position: "fixed",
          zIndex: 301,
          left: Math.min((anchor?.right ?? 0) + 12, window.innerWidth - 380),
          top: Math.min(anchor?.top ?? 160, window.innerHeight - 300),
        }}
      >
        <Stack>
          <Title order={4}>{t("tourTitle" + step)}</Title>
          <Text size="sm">{t("tourBody" + step)}</Text>
          <Progress value={Math.round(((step + 1) / 11) * 100)} />
          <Text size="xs">{Math.floor(((step + 1) / 11) * 100)}%</Text>
          <Group justify="space-between">
            <Button variant="subtle" onClick={onClose}>
              {t("skip")}
            </Button>
            <Group>
              <Button
                variant="default"
                disabled={step === 0}
                onClick={() => setStep((value) => value - 1)}
              >
                {t("back")}
              </Button>
              <Button onClick={next}>
                {t(step === 10 ? "finish" : "next")}
              </Button>
            </Group>
          </Group>
        </Stack>
      </Paper>
    </Portal>
  );
}
