import type { UploadedFile } from "@/components/shared";
import {
  buildInitialCustomFieldFormValues,
  type CustomFieldRenderDefinition,
} from "@/modules/customFields/form/customFieldFormValues";
import type { AddQuoteFormData } from "@/modules/quotes/components/addQuote/constants";
import type { QuoteProductServiceItem } from "@/modules/quotes/components/addQuote/types";
import type { DepositPaymentConfig } from "@/modules/quotes/deposit-payment-schedule/types";
import type { InvoiceSelectSnapshot } from "@/modules/invoices/invoice-show-snapshots";
import type { RequestNote } from "@/modules/requests/components/note/types";
import { buildQuoteEditHydrateState } from "@/modules/quotes/quote-edit-hydrate";

export interface QuoteSimilarCreateHydrateState {
  formValues: AddQuoteFormData;
  showIntroduction: boolean;
  introductionImage: UploadedFile[];
  attachmentFiles: UploadedFile[];
  imageFiles: UploadedFile[];
  attachmentsExpanded: boolean;
  imagesExpanded: boolean;
  isTaxSectionOpen: boolean;
  staleTaxSnapshot: InvoiceSelectSnapshot | null;
  serviceItems: QuoteProductServiceItem[];
  notes: RequestNote[];
  selectedClientName: string | null;
  selectedPropertyText: string | null;
  depositPaymentConfig: DepositPaymentConfig | null;
}

function stripPersistedLineItemIds(
  items: QuoteProductServiceItem[],
): QuoteProductServiceItem[] {
  const stamp = Date.now();
  return items.map((item, index) => ({
    ...item,
    id: `similar-prod-${index}-${stamp}`,
  }));
}

/** Maps `GET …/quotes/:id` into a new-quote form state for create-similar. */
export function buildQuoteSimilarCreateHydrateState(
  raw: Record<string, unknown>,
  quoteCustomFieldDefinitions: CustomFieldRenderDefinition[],
): QuoteSimilarCreateHydrateState {
  const hydrated = buildQuoteEditHydrateState(raw);
  const customFields = buildInitialCustomFieldFormValues(
    quoteCustomFieldDefinitions,
    raw.custom_fields,
  );

  return {
    formValues: {
      ...hydrated.formValues,
      quote_number: "",
      user_id: "",
      opportunity_rating: 0,
      custom_fields: customFields,
    },
    showIntroduction: hydrated.showIntroduction,
    introductionImage: hydrated.introductionImage,
    attachmentFiles: hydrated.attachmentFiles,
    imageFiles: hydrated.imageFiles,
    attachmentsExpanded: hydrated.attachmentsExpanded,
    imagesExpanded: hydrated.imagesExpanded,
    isTaxSectionOpen: hydrated.isTaxSectionOpen,
    staleTaxSnapshot: hydrated.staleTaxSnapshot,
    serviceItems: stripPersistedLineItemIds(hydrated.serviceItems),
    notes: [],
    selectedClientName: hydrated.selectedClientName,
    selectedPropertyText: hydrated.selectedPropertyText,
    depositPaymentConfig: hydrated.depositPaymentConfig,
  };
}
