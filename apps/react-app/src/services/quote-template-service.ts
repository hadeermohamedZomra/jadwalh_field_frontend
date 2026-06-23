/**
 * Quote templates — GET/POST/PUT/DELETE `…/member/quotes/templates`.
 */

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getAuthTenant, getAuthToken } from "@jadwalh-field/utils";
import instance, { getApiBase } from "../lib/axios-instance";
import type { ServiceRequestsListResponse } from "./types";
import { queryClient } from "@/lib/query-client";
import type {
  QuoteTemplateDetail,
  QuoteTemplateListItem,
  UpdateQuoteTemplatePayload,
} from "@/modules/quotes/quote-template-types";
import { QUOTE_TEMPLATES_MAX_COUNT } from "@/modules/quotes/quote-template-types";

export type {
  QuoteTemplateListItem,
  QuoteTemplateDetail,
  UpdateQuoteTemplatePayload,
} from "@/modules/quotes/quote-template-types";

export { QUOTE_TEMPLATES_MAX_COUNT } from "@/modules/quotes/quote-template-types";

const quoteTemplatesUrl = () =>
  `${getApiBase()}/${getAuthTenant()}/member/quotes/templates`;

const quoteTemplateItemUrl = (id: number | string) =>
  `${quoteTemplatesUrl()}/${encodeURIComponent(String(id))}`;

function pickString(
  raw: Record<string, unknown>,
  keys: string[],
): string | undefined {
  for (const k of keys) {
    const v = raw[k];
    if (v != null && String(v).trim() !== "") return String(v).trim();
  }
  return undefined;
}

function normalizeQuoteTemplateRow(
  raw: Record<string, unknown>,
): Record<string, unknown> {
  const attrs = raw.attributes;
  if (attrs && typeof attrs === "object" && !Array.isArray(attrs)) {
    const rest = { ...raw };
    delete rest.attributes;
    return { ...rest, ...(attrs as object) };
  }
  return raw;
}

function mapApiToQuoteTemplateListItem(raw: unknown): QuoteTemplateListItem {
  const flat = normalizeQuoteTemplateRow(
    (typeof raw === "object" && raw != null ? raw : {}) as Record<
      string,
      unknown
    >,
  );

  const id = Number(flat.id ?? flat.template_id) || 0;
  const templateNumber =
    Number(flat.template_number ?? flat.templateNumber ?? flat.number) || id;
  const name =
    pickString(flat, ["name", "title", "template_name", "templateName"]) ??
    `Template #${templateNumber}`;
  const updatedAt =
    pickString(flat, [
      "updated_at",
      "updatedAt",
      "last_changed_at",
      "lastChangedAt",
    ]) ?? "";

  return { id, name, templateNumber, updatedAt };
}

function mapApiToQuoteTemplateDetail(raw: unknown): QuoteTemplateDetail {
  const list = mapApiToQuoteTemplateListItem(raw);
  const flat = normalizeQuoteTemplateRow(
    (typeof raw === "object" && raw != null ? raw : {}) as Record<
      string,
      unknown
    >,
  );

  return {
    ...list,
    quoteTitle:
      pickString(flat, ["quote_title", "quoteTitle", "subject"]) ?? "",
    contractDisclaimer:
      pickString(flat, ["contract_disclaimer", "contractDisclaimer"]) ?? "",
  };
}

function defaultListMeta(
  total: number,
): ServiceRequestsListResponse["meta"] {
  return {
    current_page: 1,
    last_page: 1,
    limit: QUOTE_TEMPLATES_MAX_COUNT,
    total,
  };
}

function parseQuoteTemplatesList(body: unknown): {
  rows: unknown[];
  meta: ServiceRequestsListResponse["meta"];
} {
  if (body == null) {
    return { rows: [], meta: defaultListMeta(0) };
  }

  if (Array.isArray(body)) {
    const rows = body;
    return { rows, meta: defaultListMeta(rows.length) };
  }

  if (typeof body !== "object") {
    return { rows: [], meta: defaultListMeta(0) };
  }

  const o = body as Record<string, unknown>;

  for (const key of ["quote_templates", "templates", "data"]) {
    const named = o[key];
    if (Array.isArray(named)) {
      const rows = named;
      const metaRaw =
        o.meta && typeof o.meta === "object"
          ? (o.meta as Record<string, unknown>)
          : undefined;
      return {
        rows,
        meta: metaRaw
          ? {
              current_page: Number(metaRaw.current_page) || 1,
              last_page: Number(metaRaw.last_page) || 1,
              limit: Number(metaRaw.limit) || QUOTE_TEMPLATES_MAX_COUNT,
              total: Number(metaRaw.total) || rows.length,
            }
          : defaultListMeta(rows.length),
      };
    }
  }

  const nested = o.data;
  if (nested != null && typeof nested === "object" && !Array.isArray(nested)) {
    return parseQuoteTemplatesList(nested);
  }

  return { rows: [], meta: defaultListMeta(0) };
}

function extractTemplateRecord(body: unknown): unknown {
  if (body == null || typeof body !== "object") return body;
  const o = body as Record<string, unknown>;
  if (o.data != null && typeof o.data === "object" && !Array.isArray(o.data)) {
    return o.data;
  }
  if (o.quote_template != null) return o.quote_template;
  if (o.template != null) return o.template;
  return body;
}

async function getQuoteTemplates(): Promise<{
  data: QuoteTemplateListItem[];
  meta: ServiceRequestsListResponse["meta"];
}> {
  const { data: body } = await instance.get<unknown>(quoteTemplatesUrl());
  const { rows, meta } = parseQuoteTemplatesList(body);
  return {
    data: rows.map((row) => mapApiToQuoteTemplateListItem(row)),
    meta,
  };
}

async function getQuoteTemplateById(
  templateId: number,
): Promise<QuoteTemplateDetail> {
  const { data: body } = await instance.get<unknown>(
    quoteTemplateItemUrl(templateId),
  );
  return mapApiToQuoteTemplateDetail(extractTemplateRecord(body));
}

async function createQuoteTemplate(): Promise<QuoteTemplateDetail> {
  const { data: body } = await instance.post<unknown>(
    quoteTemplatesUrl(),
    {},
    { headers: { Authorization: `Bearer ${getAuthToken()}` } },
  );
  return mapApiToQuoteTemplateDetail(extractTemplateRecord(body));
}

async function updateQuoteTemplate(
  templateId: number,
  payload: UpdateQuoteTemplatePayload,
): Promise<QuoteTemplateDetail> {
  const fd = new FormData();
  if (payload.name != null) fd.append("name", payload.name);
  if (payload.quote_title != null) fd.append("quote_title", payload.quote_title);
  if (payload.contract_disclaimer != null) {
    fd.append("contract_disclaimer", payload.contract_disclaimer);
  }

  const { data: body } = await instance.put<unknown>(
    quoteTemplateItemUrl(templateId),
    fd,
    { headers: { Authorization: `Bearer ${getAuthToken()}` } },
  );
  return mapApiToQuoteTemplateDetail(extractTemplateRecord(body));
}

async function deleteQuoteTemplate(templateId: number): Promise<void> {
  await instance.delete(quoteTemplateItemUrl(templateId), {
    headers: { Authorization: `Bearer ${getAuthToken()}` },
  });
}

export function useQuoteTemplates(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: ["quote-templates"],
    queryFn: getQuoteTemplates,
    enabled: options?.enabled ?? true,
  });
}

export function useQuoteTemplate(templateId: number | undefined) {
  return useQuery({
    queryKey: ["quote-templates", templateId],
    queryFn: () => getQuoteTemplateById(templateId as number),
    enabled: templateId != null && Number.isFinite(templateId) && templateId > 0,
  });
}

export function useCreateQuoteTemplateMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: createQuoteTemplate,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["quote-templates"] });
    },
  });
}

export function useUpdateQuoteTemplateMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      templateId,
      payload,
    }: {
      templateId: number;
      payload: UpdateQuoteTemplatePayload;
    }) => updateQuoteTemplate(templateId, payload),
    onSuccess: (_data, { templateId }) => {
      void qc.invalidateQueries({ queryKey: ["quote-templates"] });
      void qc.invalidateQueries({ queryKey: ["quote-templates", templateId] });
    },
  });
}

export function useDeleteQuoteTemplateMutation() {
  return useMutation({
    mutationFn: deleteQuoteTemplate,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["quote-templates"] });
    },
  });
}
