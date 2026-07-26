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
  | "print_or_save_pdf"
  | "collect_signature";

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
const COLLECT_SIGNATURE = action(
  "collect_signature",
  "quotes.detail.collectSignature",
);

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
      COLLECT_SIGNATURE,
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
      COLLECT_SIGNATURE,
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
      COLLECT_SIGNATURE,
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

export interface QuoteDetailActionGroupOptions {
  canCreateSimilar?: boolean;
}

const PRIMARY_ACTION_IDS = new Set<QuoteDetailPrimaryActionId>([
  "send_email",
  "convert_to_job",
  "create_similar",
  "unarchive",
]);

function isPrimaryActionId(
  id: QuoteDetailPrimaryActionId | QuoteDetailMoreActionId,
): id is QuoteDetailPrimaryActionId {
  return PRIMARY_ACTION_IDS.has(id as QuoteDetailPrimaryActionId);
}

/** Filters `create_similar` when the user cannot create quotes. */
export function resolveQuoteDetailActionGroup(
  statusKey: number,
  options: QuoteDetailActionGroupOptions = {},
): QuoteDetailActionGroup | null {
  const group = getQuoteDetailActionGroup(statusKey);
  if (group == null) return null;
  if (options.canCreateSimilar !== false) return group;

  const moreActions = group.moreActions.filter(
    (action) => action.id !== "create_similar",
  );

  if (group.primaryAction.id !== "create_similar") {
    return {
      primaryAction: group.primaryAction,
      moreActions,
    };
  }

  const fallbackPrimaryIndex = moreActions.findIndex((action) =>
    isPrimaryActionId(action.id),
  );
  if (fallbackPrimaryIndex < 0) {
    return moreActions.length > 0 ? { primaryAction: SEND_AS_PRIMARY, moreActions } : null;
  }

  const fallbackPrimary = moreActions[fallbackPrimaryIndex];
  const remainingMore = [
    ...moreActions.slice(0, fallbackPrimaryIndex),
    ...moreActions.slice(fallbackPrimaryIndex + 1),
  ];

  return {
    primaryAction: {
      id: fallbackPrimary.id as QuoteDetailPrimaryActionId,
      labelKey: fallbackPrimary.labelKey,
    },
    moreActions: remainingMore,
  };
}
