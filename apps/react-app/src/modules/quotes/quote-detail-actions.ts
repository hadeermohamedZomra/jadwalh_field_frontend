import { QUOTE_RECORD_STATUS_KEY } from "./quote-status";

export type QuoteDetailPrimaryActionId =
  | "send_email"
  | "convert_to_job"
  | "create_similar"
  | "unarchive";

export interface QuoteDetailPrimaryActionConfig {
  id: QuoteDetailPrimaryActionId;
  labelKey: string;
}

export type QuoteDetailMoreActionId =
  | "edit"
  | "delete"
  | "send_email"
  | "convert_to_job"
  | "create_similar"
  | "mark_awaiting_response"
  | "mark_approved"
  | "mark_archived"
  | "preview_as_client"
  | "print_or_save_pdf";

export interface QuoteDetailMoreActionConfig {
  id: QuoteDetailMoreActionId;
  labelKey: string;
}

export interface QuoteDetailActionGroup {
  primaryAction: QuoteDetailPrimaryActionConfig;
  moreActions: QuoteDetailMoreActionConfig[];
}

function action(
  id: QuoteDetailPrimaryActionId | QuoteDetailMoreActionId,
  labelKey: string,
): any {
  return { id, labelKey };
}

const SEND_EMAIL = action("send_email", "quotes.detail.sendEmail");
const CONVERT_TO_JOB = action("convert_to_job", "quotes.detail.convertToJob");
const CREATE_SIMILAR = action("create_similar", "quotes.detail.createSimilar");
const MARK_AWAITING = action(
  "mark_awaiting_response",
  "quotes.detail.markAwaitingResponse",
);
const MARK_APPROVED = action("mark_approved", "quotes.detail.markApproved");
const MARK_ARCHIVED = action("mark_archived", "quotes.detail.markArchived");
const UNARCHIVE = action("unarchive", "quotes.detail.unarchive");
const PREVIEW = action(
  "preview_as_client",
  "quotes.detail.previewAsClient",
);
const PRINT = action("print_or_save_pdf", "quotes.detail.printOrSavePdf");
const DELETE_ITEM = action("delete", "quotes.detail.delete");
const EDIT = action("edit", "quotes.detail.edit");

const COMMON_MORE: QuoteDetailMoreActionConfig[] = [
  PREVIEW,
  PRINT,
  DELETE_ITEM,
];

const SEND_AS_PRIMARY: QuoteDetailPrimaryActionConfig = {
  id: "send_email",
  labelKey: "quotes.detail.sendEmail",
};

const CONVERT_AS_PRIMARY: QuoteDetailPrimaryActionConfig = {
  id: "convert_to_job",
  labelKey: "quotes.detail.convertToJob",
};

const CREATE_SIMILAR_AS_PRIMARY: QuoteDetailPrimaryActionConfig = {
  id: "create_similar",
  labelKey: "quotes.detail.createSimilar",
};

const UNARCHIVE_AS_PRIMARY: QuoteDetailPrimaryActionConfig = {
  id: "unarchive",
  labelKey: "quotes.detail.unarchive",
};

const ACTION_GROUPS: Record<number, QuoteDetailActionGroup> = {
  [QUOTE_RECORD_STATUS_KEY.Draft]: {
    primaryAction: SEND_AS_PRIMARY,
    moreActions: [
      EDIT,
      CONVERT_TO_JOB,
      CREATE_SIMILAR,
      MARK_AWAITING,
      MARK_APPROVED,
      ...COMMON_MORE,
    ],
  },
  [QUOTE_RECORD_STATUS_KEY.AwaitingResponse]: {
    primaryAction: SEND_AS_PRIMARY,
    moreActions: [
      EDIT,
      CONVERT_TO_JOB,
      CREATE_SIMILAR,
      MARK_APPROVED,
      MARK_ARCHIVED,
      ...COMMON_MORE,
    ],
  },
  [QUOTE_RECORD_STATUS_KEY.ChangesRequested]: {
    primaryAction: SEND_AS_PRIMARY,
    moreActions: [
      EDIT,
      CONVERT_TO_JOB,
      CREATE_SIMILAR,
      MARK_AWAITING,
      MARK_APPROVED,
      MARK_ARCHIVED,
      ...COMMON_MORE,
    ],
  },
  [QUOTE_RECORD_STATUS_KEY.Approved]: {
    primaryAction: CONVERT_AS_PRIMARY,
    moreActions: [
      EDIT,
      SEND_EMAIL,
      CREATE_SIMILAR,
      MARK_AWAITING,
      MARK_ARCHIVED,
      ...COMMON_MORE,
    ],
  },
  [QUOTE_RECORD_STATUS_KEY.Converted]: {
    primaryAction: CREATE_SIMILAR_AS_PRIMARY,
    moreActions: [
      EDIT,
      CONVERT_TO_JOB,
      SEND_EMAIL,
      ...COMMON_MORE,
    ],
  },
  [QUOTE_RECORD_STATUS_KEY.Archived]: {
    primaryAction: UNARCHIVE_AS_PRIMARY,
    moreActions: [
      EDIT,
      CONVERT_TO_JOB,
      CREATE_SIMILAR,
      SEND_EMAIL,
      MARK_AWAITING,
      MARK_APPROVED,
      ...COMMON_MORE,
    ],
  },
};

export function getQuoteDetailActionGroup(
  statusKey: number,
): QuoteDetailActionGroup | null {
  return ACTION_GROUPS[statusKey] ?? null;
}
