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
  Anchor,
  Button,
  Group,
  LoadingOverlay,
  Modal,
  Paper,
  ScrollArea,
  Stack,
  Table,
  Text,
} from "@mantine/core";
import dayjs from "dayjs";
import { useTranslation } from "react-i18next";
import type { Certificate } from "../../../services/certificates/types";
import type { useCertificates } from "../hooks/useCertificates";
import Pager from "../../../components/Directory/Pager";
import CertificateDelete from "./CertificateDelete";
export default function CertificatesTable({
  flow,
}: {
  flow: ReturnType<typeof useCertificates>;
}) {
  const { t } = useTranslation();
  const [details, setDetails] = useState<Certificate>();
  const actions = flow.session.can(["cm:cert:delete"]);
  return (
    <Paper pos="relative" withBorder p="sm">
      <LoadingOverlay visible={flow.resource.loading} />
      <ScrollArea>
        <Table verticalSpacing="md" miw={1000}>
          <Table.Thead>
            <Table.Tr>
              {[
                "serialNumber",
                "deviceIdentifier",
                "username",
                "certificateNotBefore",
                "certificateNotAfter",
                "certificateSubject",
                "certificateIssuer",
              ].map((key) => (
                <Table.Th key={key}>{t(key)}</Table.Th>
              ))}
              {actions && <Table.Th>{t("actions")}</Table.Th>}
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {flow.resource.value?.certificates.map((cert) => (
              <Table.Tr key={cert.serialNumber}>
                <Table.Td>{cert.serialNumber}</Table.Td>
                <Table.Td>{cert.deviceIdentifier}</Table.Td>
                <Table.Td>{cert.username}</Table.Td>
                <Table.Td>
                  {cert.notBefore && dayjs(cert.notBefore).isValid()
                    ? dayjs(cert.notBefore).format("YYYY/MM/DD")
                    : ""}
                </Table.Td>
                <Table.Td>
                  {cert.notAfter && dayjs(cert.notAfter).isValid()
                    ? dayjs(cert.notAfter).format("YYYY/MM/DD")
                    : ""}
                </Table.Td>
                <Table.Td>
                  <CertificateText value={cert.subject ?? ""} />
                </Table.Td>
                <Table.Td>
                  <CertificateText value={cert.issuer ?? ""} />
                </Table.Td>
                {actions && (
                  <Table.Td>
                    <Group wrap="nowrap" gap="xs">
                      {flow.canDelete && (
                        <CertificateDelete
                          certificate={cert}
                          onReload={flow.reload}
                        />
                      )}
                      <Anchor
                        component="button"
                        size="sm"
                        onClick={() => setDetails(cert)}
                      >
                        {t("certificateMore")}
                      </Anchor>
                    </Group>
                  </Table.Td>
                )}
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      </ScrollArea>
      <Pager
        page={flow.page}
        size={flow.size}
        total={flow.resource.value?.count ?? 0}
        loading={flow.resource.loading}
        kind="certificates"
        onChange={(page, size) => {
          flow.setPage(page);
          flow.setSize(size);
        }}
      />
      <Modal
        opened={!!details}
        onClose={() => setDetails(undefined)}
        closeButtonProps={{ "aria-label": t("close") }}
        title={t("certificateDetailsTitle")}
        closeOnClickOutside={false}
      >
        <Stack>
          <Text>
            {t("version")}: {details?.certificateVersion}
          </Text>
          <Text>
            {t("certificateSerial")}: {details?.serialNumber}
          </Text>
          <Group justify="end">
            <Button onClick={() => setDetails(undefined)}>{t("close")}</Button>
          </Group>
        </Stack>
      </Modal>
    </Paper>
  );
}
function CertificateText({ value }: { value: string }) {
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState(false);
  return (
    <Stack gap={3} maw={250}>
      <Text size="sm" lineClamp={expanded ? undefined : 1}>
        {value}
      </Text>
      {!expanded && value.length > 40 && (
        <Anchor component="button" size="xs" onClick={() => setExpanded(true)}>
          {t("expand")}
        </Anchor>
      )}
    </Stack>
  );
}
