import { useIntl } from "react-intl";
import { HiOutlineDocumentDuplicate } from "react-icons/hi2";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import {
  ListPagePrimaryActionButton,
  Modal,
  SyncfusionButton,
} from "@jadwalh-field/ui";
import {
  QUOTE_TEMPLATES_MAX_COUNT,
  useCreateQuoteTemplateMutation,
  useQuoteTemplates,
} from "@/services/quote-service";
import { getBackendErrorMessage } from "@/utils/form-errors";
import type { AddQuoteFormNavigationState } from "@/modules/quotes/components/addQuote/navigationPrefill";
import type { ViewRequestsListPrefill } from "@/modules/requests/types";
import { NewQuoteModalSkeleton } from "./skeletons/NewQuoteModalSkeleton";

export interface NewQuoteModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** When set, the new-quote form is prefilled with this client (e.g. client detail quotes tab). */
  clientId?: number;
  /** When set, the new-quote form is also prefilled with this property (e.g. property detail quotes tab). */
  propertyId?: number;
  /** Optional display labels passed through to the new-quote form navigation state. */
  prefill?: ViewRequestsListPrefill;
}

function OrSeparator({ label }: { label: string }) {
  return (
    <div className="relative flex items-center py-1">
      <div className="h-px flex-1 bg-[#E5E7EB]" aria-hidden />
      <span className="px-3 text-xs font-normal lowercase text-[#9CA3AF]">
        {label}
      </span>
      <div className="h-px flex-1 bg-[#E5E7EB]" aria-hidden />
    </div>
  );
}

export function NewQuoteModal({
  isOpen,
  onClose,
  clientId,
  propertyId,
  prefill,
}: NewQuoteModalProps) {
  const intl = useIntl();
  const navigate = useNavigate();

  const { data, isPending, isError } = useQuoteTemplates({ enabled: isOpen });
  const createTemplateMutation = useCreateQuoteTemplateMutation();

  const templates = data?.data ?? [];
  const hasTemplates = templates.length > 0;
  const atMaxTemplates =
    (data?.meta?.total ?? templates.length) >= QUOTE_TEMPLATES_MAX_COUNT;

  const hasClientPrefill =
    clientId != null && Number.isFinite(clientId) && clientId > 0;
  const hasPropertyPrefill =
    propertyId != null && Number.isFinite(propertyId) && propertyId > 0;

  const closeAndNavigate = (
    path: string,
    state?: AddQuoteFormNavigationState,
  ) => {
    onClose();
    navigate(path, state ? { state } : undefined);
  };

  /** Appends `client_id`/`property_id` so the add-quote form is prefilled. */
  const withPrefill = (path: string): string => {
    const params = new URLSearchParams();
    if (hasClientPrefill) params.set("client_id", String(clientId));
    if (hasPropertyPrefill) params.set("property_id", String(propertyId));
    if (params.size === 0) return path;
    const [base, query] = path.split("?");
    if (query) {
      for (const [key, value] of new URLSearchParams(query)) {
        params.set(key, value);
      }
    }
    return `${base}?${params.toString()}`;
  };

  /** Navigation state mirroring the jobs/requests tab flow (client + property + display labels). */
  const buildNavigationState = (
    extra?: Pick<AddQuoteFormNavigationState, "quoteTemplateId">,
  ): AddQuoteFormNavigationState | undefined => {
    const state: AddQuoteFormNavigationState = {};
    if (hasClientPrefill) state.clientId = clientId;
    if (hasPropertyPrefill) state.propertyId = propertyId;
    if (prefill?.clientName?.trim()) state.clientName = prefill.clientName.trim();
    if (prefill?.propertyDisplayText?.trim()) {
      state.propertyDisplayText = prefill.propertyDisplayText.trim();
    }
    if (extra?.quoteTemplateId != null) state.quoteTemplateId = extra.quoteTemplateId;
    return Object.keys(state).length > 0 ? state : undefined;
  };

  const handleCreateBlankQuote = () => {
    closeAndNavigate(withPrefill("/quotes/new"), buildNavigationState());
  };

  const handleOpenTemplateForm = (templateId: number) => {
    if (!Number.isFinite(templateId) || templateId <= 0) return;
    closeAndNavigate(
      withPrefill(`/quotes/new?template_id=${templateId}`),
      buildNavigationState({ quoteTemplateId: templateId }),
    );
  };

  const handleCreateFirstTemplate = () => {
    if (atMaxTemplates || createTemplateMutation.isPending) return;
    createTemplateMutation.mutate(undefined, {
      onSuccess: (template) => {
        toast.success(
          intl.formatMessage({ id: "quotes.templates.createSuccess" }),
        );
        closeAndNavigate(`/quotes/templates/${template.id}`);
      },
      onError: (err: unknown) => {
        const msg = getBackendErrorMessage(err);
        if (msg) toast.error(msg);
      },
    });
  };

  if (!isOpen) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={intl.formatMessage({ id: "quotes.form.pageTitle" })}
      maxWidth="480px"
      className="new-quote-modal modal-scroll-layout"
      contentClassName="!p-0 flex min-h-0 flex-1 flex-col overflow-hidden"
      footer={
        !isPending ? (
          <div className="flex w-full flex-col gap-4">
            <OrSeparator
              label={intl.formatMessage({ id: "quotes.newQuoteModal.or" })}
            />
            <ListPagePrimaryActionButton
              label={intl.formatMessage({
                id: "quotes.newQuoteModal.createNewQuote",
              })}
              className="w-full"
              showIcon={false}
              onClick={handleCreateBlankQuote}
            />
          </div>
        ) : undefined
      }
    >
      <div className="modal-scroll-body flex flex-col gap-4 p-4">
        {isPending ? (
          <NewQuoteModalSkeleton />
        ) : null}

        {!isPending && isError ? (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {intl.formatMessage({ id: "quotes.templates.loadError" })}
          </div>
        ) : null}

        {!isPending && !isError && hasTemplates ? (
          <div className="overflow-hidden rounded-lg border border-[#E5E7EB]">
            <div className="border-b border-[#E5E7EB] bg-white px-4 py-3">
              <span className="text-sm font-semibold text-[#111827]">
                {intl.formatMessage({ id: "quotes.newQuoteModal.useTemplate" })}
              </span>
            </div>
            <ul className="m-0 max-h-[min(320px,calc(var(--app-viewport-height,100vh)-280px))] list-none overflow-y-auto overscroll-contain p-0">
              {templates.map((template, index) => (
                <li key={template.id}>
                  <button
                    type="button"
                    className={`w-full bg-white px-4 py-3 text-start text-sm text-[#374151] transition-colors hover:bg-[#F9FAFB] ${
                      index < templates.length - 1
                        ? "border-b border-[#E5E7EB]"
                        : ""
                    }`}
                    onClick={() => handleOpenTemplateForm(template.id)}
                  >
                    {template.name}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {!isPending && !isError && !hasTemplates ? (
          <div className="flex flex-col items-center rounded-lg border border-[#E5E7EB] px-6 py-8 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#F3F4F6]">
              <HiOutlineDocumentDuplicate
                className="h-6 w-6 text-[#374151]"
                aria-hidden
              />
            </div>
            <p className="m-0 mt-4 !text-center max-w-[280px] text-sm leading-relaxed text-[#6B7280]">
              {intl.formatMessage({ id: "quotes.newQuoteModal.templatePromo" })}
            </p>
            <SyncfusionButton
              variant="secondary"
              fullWidth
              className="mt-4 max-w-[280px]"
              disabled={atMaxTemplates || createTemplateMutation.isPending}
              onClick={handleCreateFirstTemplate}
            >
              {intl.formatMessage({
                id: "quotes.newQuoteModal.createFirstTemplate",
              })}
            </SyncfusionButton>
          </div>
        ) : null}
      </div>
    </Modal>
  );
}
