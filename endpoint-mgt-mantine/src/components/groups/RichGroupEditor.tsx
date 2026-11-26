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
import { useEffect, useRef, useState } from "react";
import {
  ActionIcon,
  Button,
  Group,
  Modal,
  Paper,
  Stack,
  TextInput,
  Tooltip,
} from "@mantine/core";
import {
  IconBold,
  IconItalic,
  IconUnderline,
  IconStrikethrough,
  IconBlockquote,
  IconListNumbers,
  IconList,
  IconLink,
} from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
export default function RichGroupEditor({
  value,
  label,
  onChange,
}: {
  value: string;
  label: string;
  onChange: (html: string) => void;
}) {
  const { t } = useTranslation();
  const editor = useRef<HTMLDivElement>(null);
  const initial = useRef(value);
  const range = useRef<Range | undefined>(undefined);
  const [link, setLink] = useState(false);
  const [url, setUrl] = useState("");
  useEffect(() => {
    if (editor.current) editor.current.textContent = initial.current;
  }, []);
  function command(name: string, value?: string) {
    editor.current?.focus();
    document.execCommand(name, false, value);
    onChange(editor.current?.innerHTML ?? "");
  }
  const actions = [
    ["bold", "bold", <IconBold key="b" size={16} />],
    ["italic", "italic", <IconItalic key="i" size={16} />],
    ["underline", "underline", <IconUnderline key="u" size={16} />],
    ["strikeThrough", "strikeThrough", <IconStrikethrough key="s" size={16} />],
    ["formatBlock", "blockQuote", <IconBlockquote key="q" size={16} />],
    [
      "insertOrderedList",
      "numberedList",
      <IconListNumbers key="ol" size={16} />,
    ],
    ["insertUnorderedList", "bulletedList", <IconList key="ul" size={16} />],
  ] as const;
  return (
    <Paper withBorder p="xs" w="100%" maw={500}>
      <Stack gap="xs">
        <Group gap={3} role="toolbar" aria-label={t("groupFormattingToolbar")}>
          {actions.map(([name, label, icon]) => (
            <Tooltip key={name} label={t(label)}>
              <ActionIcon
                variant="subtle"
                aria-label={t(label)}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() =>
                  command(
                    name,
                    name === "formatBlock" ? "blockquote" : undefined,
                  )
                }
              >
                {icon}
              </ActionIcon>
            </Tooltip>
          ))}
          <Tooltip label={t("link")}>
            <ActionIcon
              variant="subtle"
              aria-label={t("link")}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                const selection = window.getSelection();
                if (selection?.rangeCount)
                  range.current = selection.getRangeAt(0).cloneRange();
                setLink(true);
              }}
            >
              <IconLink size={16} />
            </ActionIcon>
          </Tooltip>
        </Group>
        <div
          ref={editor}
          contentEditable
          suppressContentEditableWarning
          role="textbox"
          aria-label={label}
          aria-multiline="true"
          style={{
            minHeight: 80,
            padding: 8,
            border: "1px solid var(--mantine-color-gray-3)",
            borderRadius: 4,
          }}
          onInput={() => onChange(editor.current?.innerHTML ?? "")}
        />
      </Stack>
      <Modal
        opened={link}
        onClose={() => setLink(false)}
        closeButtonProps={{ "aria-label": t("close") }}
        title={t("link")}
      >
        <Stack>
          <TextInput
            label="URL"
            value={url}
            onChange={(e) => setUrl(e.currentTarget.value)}
          />
          <Group justify="end">
            <Button variant="default" onClick={() => setLink(false)}>
              {t("cancel")}
            </Button>
            <Button
              disabled={!/^(https?:\/\/|mailto:)/i.test(url)}
              onClick={() => {
                setLink(false);
                editor.current?.focus();
                const selection = window.getSelection();
                if (selection && range.current) {
                  selection.removeAllRanges();
                  selection.addRange(range.current);
                }
                command("createLink", url);
                setUrl("");
              }}
            >
              {t("add")}
            </Button>
          </Group>
        </Stack>
      </Modal>
    </Paper>
  );
}
