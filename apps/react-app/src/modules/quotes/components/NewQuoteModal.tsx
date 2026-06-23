import { useState } from "react";
import { useIntl } from "react-intl";
import { HiOutlineDocumentDuplicate } from "react-icons/hi2";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import {
  ListPagePrimaryActionButton,
  Modal,
  SyncfusionButton,
  SyncfusionCheckbox,
} from "@jadwalh-field/ui";
import {
  QUOTE_TEMPLATES_MAX_COUNT,
  useCreateQuoteTemplateMutation,
  useQuoteTemplates,
} from "@/services/quote-template-service";
import { getBackendErrorMessage } from "@/utils/form-errors";
import { NewQuoteModalSkeleton } from "./skeletons/NewQuoteModalSkeleton";

export const QUOTE_NEW_MODAL_DISMISSED_KEY = "quotes.newQuoteModal.dismissed";

export function isQuoteNewModalDismissed(): boolean {
  if (typeof window === "undefined") return false;
  return localStorage.getItem(QUOTE_NEW_MODAL_DISMISSED_KEY) === "true";
}

export function setQuoteNewModalDismissed(dismissed: boolean): void {
  if (typeof window === "undefined") return;
  if (dismissed) {
    localStorage.setItem(QUOTE_NEW_MODAL_DISMISSED_KEY, "true");
  } else {
    localStorage.removeItem(QUOTE_NEW_MODAL_DISMISSED_KEY);
  }
}

export interface NewQuoteModalProps {
  isOpen: boolean;
  onClose: () => void;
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

export function NewQuoteModal({ isOpen, onClose }: NewQuoteModalProps) {
  const intl = useIntl();
  const navigate = useNavigate();
  const [skipModalNextTime, setSkipModalNextTime] = useState(false);

  const { data, isPending, isError } = useQuoteTemplates({ enabled: isOpen });
  const createTemplateMutation = useCreateQuoteTemplateMutation();

  const templates = data?.data ?? [];
  const hasTemplates = templates.length > 0;
  const atMaxTemplates =
    (data?.meta?.total ?? templates.length) >= QUOTE_TEMPLATES_MAX_COUNT;

  const closeAndNavigate = (path: string, dismissModal?: boolean) => {
    if (dismissModal) {
      setQuoteNewModalDismissed(true);
    }
    onClose();
    navigate(path);
  };

  const handleCreateBlankQuote = () => {
    closeAndNavigate("/quotes/new", skipModalNextTime);
  };

  const handleUseTemplate = (templateId: number) => {
    closeAndNavigate(`/quotes/new?templateId=${templateId}`);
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
      contentClassName="flex flex-col gap-4"
    >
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
          <ul className="m-0 list-none p-0">
            {templates.map((template, index) => (
              <li key={template.id}>
                <button
                  type="button"
                  className={`w-full bg-white px-4 py-3 text-start text-sm text-[#374151] transition-colors hover:bg-[#F9FAFB] ${
                    index < templates.length - 1
                      ? "border-b border-[#E5E7EB]"
                      : ""
                  }`}
                  onClick={() => handleUseTemplate(template.id)}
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
          <p className="m-0 mt-4 max-w-[280px] text-sm leading-relaxed text-[#6B7280]">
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

      {!isPending && !isError ? (
        <>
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

          {!hasTemplates ? (
            <SyncfusionCheckbox
              checked={skipModalNextTime}
              change={setSkipModalNextTime}
              preventFocusOnPointerDown
              label={intl.formatMessage({
                id: "quotes.newQuoteModal.skipSetup",
              })}
              className="mt-1"
            />
          ) : null}
        </>
      ) : null}
    </Modal>
  );
}
