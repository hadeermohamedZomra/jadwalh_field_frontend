import type { UploadedFile } from "@/components/shared";
import type { AddTemplateFormData } from "@/modules/quotes/components/addTemplate/constants";
import {
  formatQuoteTemplateDefaultName,
  type QuoteTemplateEditHydrateState,
} from "@/modules/quotes/quote-template-types";
import {
  mapApiFileToUploadedFile,
  readIntroductionFromRaw,
  readQuoteServiceItemsFromShowRaw,
} from "@/modules/quotes/quote-edit-hydrate";

function pickTemplateTitle(raw: Record<string, unknown>, templateNumber: number): string {
  const title = String(raw.title ?? raw.name ?? "").trim();
  if (title) return title;
  return formatQuoteTemplateDefaultName(templateNumber);
}

export function buildQuoteTemplateEditHydrateState(
  raw: Record<string, unknown>,
  options?: { defaultContractDisclaimer?: string },
): QuoteTemplateEditHydrateState {
  const templateNumber =
    Number(raw.template_number ?? raw.templateNumber ?? raw.id) || 0;
  const intro = readIntroductionFromRaw(raw);
  const attachmentFiles = (Array.isArray(raw.attachments) ? raw.attachments : [])
    .map(mapApiFileToUploadedFile)
    .filter((f): f is UploadedFile => f != null);
  const imageFiles = (Array.isArray(raw.images) ? raw.images : [])
    .map(mapApiFileToUploadedFile)
    .filter((f): f is UploadedFile => f != null);

  const contractFromApi = String(raw.contract_disclaimer ?? "").trim();
  const contractDisclaimer =
    contractFromApi || (options?.defaultContractDisclaimer?.trim() ?? "");

  const formValues: AddTemplateFormData = {
    name: pickTemplateTitle(raw, templateNumber),
    quote_title: String(raw.quote_title ?? raw.quoteTitle ?? "").trim(),
    client_message: String(raw.client_message ?? "").trim(),
    contract_disclaimer: contractDisclaimer,
    introduction_title: intro.title,
    introduction_description: intro.description,
  };

  return {
    formValues,
    showIntroduction: intro.hasIntroduction,
    introductionImage: intro.image ? [intro.image] : [],
    attachmentFiles,
    imageFiles,
    attachmentsExpanded: attachmentFiles.length > 0,
    imagesExpanded: imageFiles.length > 0,
    serviceItems: readQuoteServiceItemsFromShowRaw(raw),
  };
}
