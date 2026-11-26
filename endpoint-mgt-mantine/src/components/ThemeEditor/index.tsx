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
  Select,
} from "@mantine/core";
import {
  IconBold,
  IconItalic,
  IconUnderline,
  IconStrikethrough,
  IconLink,
} from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { editorHtml, urlError } from "../../services/platform/theme";
export default function ThemeEditor({
  value,
  onChange,
  label,
  placeholder,
  full = false,
}: {
  value: string;
  onChange: (v: string) => void;
  label?: string;
  placeholder?: string;
  full?: boolean;
}) {
  const editor = useRef<HTMLDivElement>(null);
  const initial = useRef(value);
  const range = useRef<Range | undefined>(undefined);
  const [link, setLink] = useState(false);
  const [image, setImage] = useState(false);
  const [url, setUrl] = useState("");
  const { t } = useTranslation();
  useEffect(() => {
    if (editor.current)
      editor.current.innerHTML = editorHtml(initial.current, full);
  }, [full]);
  const command = (name: string, arg?: string) => {
    editor.current?.focus();
    document.execCommand(name, false, arg);
    onChange(editor.current?.innerHTML ?? "");
  };
  return (
    <Paper withBorder p="xs">
      <Stack gap="xs">
        <Group gap={3}>
          {full && (
            <>
              <Select
                w={110}
                aria-label={t("editorHeading")}
                defaultValue="p"
                data={[
                  { value: "h1", label: "H1" },
                  { value: "h2", label: "H2" },
                  { value: "p", label: t("editorNormal") },
                ]}
                onChange={(v) => command("formatBlock", v ?? "p")}
              />
              {[
                ["blockquote", "editorQuote"],
                ["pre", "editorCode"],
                ["insertOrderedList", "editorOrdered"],
                ["insertUnorderedList", "editorBullets"],
              ].map(([cmd, key]) => (
                <Button
                  key={cmd}
                  size="compact-xs"
                  variant="subtle"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() =>
                    command(
                      cmd === "blockquote" || cmd === "pre"
                        ? "formatBlock"
                        : cmd,
                      cmd === "blockquote" || cmd === "pre" ? cmd : undefined,
                    )
                  }
                >
                  {t(key)}
                </Button>
              ))}
              <Button
                size="compact-xs"
                variant="subtle"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  const selection = window.getSelection();
                  if (selection?.rangeCount)
                    range.current = selection.getRangeAt(0).cloneRange();
                  setImage(true);
                  setLink(true);
                }}
              >
                {t("editorImage")}
              </Button>
            </>
          )}

          {[
            ["bold", IconBold],
            ["italic", IconItalic],
            ["underline", IconUnderline],
            ["strikeThrough", IconStrikethrough],
          ].map(([name, Icon]) => {
            const Glyph = Icon as typeof IconBold;
            return (
              <ActionIcon
                key={String(name)}
                variant="subtle"
                aria-label={t(String(name))}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => command(String(name))}
              >
                <Glyph size={16} />
              </ActionIcon>
            );
          })}
          <ActionIcon
            variant="subtle"
            aria-label={t("link")}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              const selection = window.getSelection();
              if (selection?.rangeCount)
                range.current = selection.getRangeAt(0).cloneRange();
              setImage(false);
              setLink(true);
            }}
          >
            <IconLink size={16} />
          </ActionIcon>
        </Group>
        <div
          ref={editor}
          role="textbox"
          aria-label={label ?? t("pcFooterText")}
          aria-multiline
          contentEditable
          suppressContentEditableWarning
          data-placeholder={placeholder ?? t("pcCompanyName")}
          style={{ minHeight: 100, padding: 8 }}
          onInput={() => {
            const html = editor.current?.innerHTML ?? "";
            onChange(
              full &&
                !editor.current?.textContent &&
                !editor.current?.querySelector("img")
                ? "<p><br></p>"
                : html,
            );
          }}
        />
      </Stack>
      <Modal
        opened={link}
        onClose={() => setLink(false)}
        title={t(image ? "editorImage" : "link")}
      >
        <TextInput
          label="URL"
          value={url}
          onChange={(e) => setUrl(e.currentTarget.value)}
        />
        <Button
          mt="sm"
          disabled={!!urlError(url)}
          onClick={() => {
            setLink(false);
            editor.current?.focus();
            const selection = window.getSelection();
            if (selection && range.current) {
              selection.removeAllRanges();
              selection.addRange(range.current);
            }
            command(image ? "insertImage" : "createLink", url);
            setUrl("");
          }}
        >
          {t("add")}
        </Button>
      </Modal>
    </Paper>
  );
}
