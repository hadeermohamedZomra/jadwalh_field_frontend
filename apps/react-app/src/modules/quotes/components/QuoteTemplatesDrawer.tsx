import { useCallback } from "react";
import { SidebarComponent } from "@syncfusion/ej2-react-navigations";
import { useIntl } from "react-intl";
import { useNavigate } from "react-router-dom";
import { useMediaQuery } from "usehooks-ts";
import { HiXMark } from "react-icons/hi2";
import { toast } from "react-toastify";
import { ListPagePrimaryActionButton } from "@jadwalh-field/ui";
import {
  QUOTE_TEMPLATES_MAX_COUNT,
  useCreateQuoteTemplateMutation,
  useQuoteTemplates,
} from "@/services/quote-service";
import { getBackendErrorMessage } from "@/utils/form-errors";
import { QuoteTemplatesDrawerSkeleton } from "./skeletons/QuoteTemplatesDrawerSkeleton";

export interface QuoteTemplatesDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export function QuoteTemplatesDrawer({
  isOpen,
  onClose,
}: QuoteTemplatesDrawerProps) {
  const intl = useIntl();
  const isRTL = intl.locale.startsWith("ar");
  const isSmallScreen = useMediaQuery("(max-width: 640px)");
  const navigate = useNavigate();

  const { data, isPending, isError, refetch } = useQuoteTemplates({
    enabled: isOpen,
  });
  const createMutation = useCreateQuoteTemplateMutation();

  const templates = data?.data ?? [];
  const totalCount = data?.meta?.total ?? templates.length;
  const atMaxTemplates = totalCount >= QUOTE_TEMPLATES_MAX_COUNT;


  const handleCreateTemplate = useCallback(() => {
    if (atMaxTemplates || createMutation.isPending) return;
    createMutation.mutate(undefined, {
      onSuccess: (template) => {
        toast.success(
          intl.formatMessage({ id: "quotes.templates.createSuccess" }),
        );
        onClose();
        navigate(`/quotes/templates/${template.id}`);
      },
      onError: (err: unknown) => {
        const msg = getBackendErrorMessage(err);
        if (msg) toast.error(msg);
      },
    });
  }, [atMaxTemplates, createMutation, intl, navigate, onClose]);

  const handleTemplateClick = useCallback(
    (templateId: number) => {
      if (!Number.isFinite(templateId) || templateId <= 0) return;
      onClose();
      navigate(`/quotes/templates/${templateId}`);
    },
    [navigate, onClose],
  );

  return (
    <SidebarComponent
      id="quote-templates-drawer"
      className="quote-templates-drawer"
      isOpen={isOpen}
      type="Over"
      position={isRTL ? "Left" : "Right"}
      width={isSmallScreen ? "100%" : "400px"}
      showBackdrop
      closeOnDocumentClick
      enableGestures
      zIndex={1100}
      close={onClose}
    >
      <div className="quote-templates-drawer-panel flex h-full min-h-0 flex-col bg-white">
        <header className="quote-templates-drawer-header flex shrink-0 items-center justify-between gap-3 border-b border-[#E5E7EB] bg-white px-5 py-4">
          <h2 className="m-0 text-lg font-semibold text-[#111827]">
            {intl.formatMessage({ id: "quotes.templates" })}
          </h2>
          <button
            type="button"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border-none bg-transparent text-[#6B7280] transition-colors hover:bg-[#F3F4F6] hover:text-[#111827]"
            aria-label={intl.formatMessage({ id: "quotes.templates.close" })}
            onMouseDown={(event) => event.preventDefault()}
            onClick={onClose}
          >
            <HiXMark className="h-5 w-5" aria-hidden />
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
          <p className="m-0 text-sm leading-relaxed text-[#6B7280]">
            {intl.formatMessage({ id: "quotes.templates.helperText" })}
          </p>

          {isPending ? (
            <>
              <div
                className="mt-3 h-4 w-28 animate-pulse rounded bg-gray-200"
                aria-hidden
              />
              <QuoteTemplatesDrawerSkeleton />
            </>
          ) : (
            <p className="mt-3 text-sm font-medium text-[#374151]">
              {intl.formatMessage(
                { id: "quotes.templates.usageCounter" },
                {
                  count: totalCount,
                  max: QUOTE_TEMPLATES_MAX_COUNT,
                },
              )}
            </p>
          )}

          {isError ? (
            <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              <p className="m-0">
                {intl.formatMessage({ id: "quotes.templates.loadError" })}
              </p>
              <button
                type="button"
                className="mt-2 border-none bg-transparent p-0 text-sm font-medium text-red-800 underline"
                onClick={() => void refetch()}
              >
                {intl.formatMessage({ id: "quotes.templates.retry" })}
              </button>
            </div>
          ) : null}

          {!isPending && !isError ? (
            <ul className="m-0 mt-4 list-none space-y-3 p-0">
              {templates.length === 0 ? (
                <li className="rounded-lg border border-dashed border-[#D1D5DB] px-4 py-6 text-center text-sm text-[#6B7280]">
                  {intl.formatMessage({ id: "quotes.templates.emptyList" })}
                </li>
              ) : (
                templates.map((template) => (
                  <li key={template.id}>
                    <button
                      type="button"
                      className="w-full rounded-lg border border-[#E5E7EB] bg-white px-4 py-3 text-start transition-shadow hover:shadow-[0_2px_8px_rgba(15,23,42,0.08)]"
                      onClick={() => handleTemplateClick(template.id)}
                    >
                      <span className="block text-sm font-semibold text-[#111827]">
                        {template.name}
                      </span>
                      <span className="mt-1 block text-xs text-[#9CA3AF]">
                        {intl.formatMessage(
                          { id: "quotes.templates.lastChanged" },
                          {
                            date: template.updatedAt,
                          },
                        )}
                      </span>
                    </button>
                  </li>
                ))
              )}
            </ul>
          ) : null}
        </div>

        <div className="shrink-0 border-t border-[#E5E7EB] px-5 py-4">
          <ListPagePrimaryActionButton
            label={intl.formatMessage({ id: "quotes.templates.create" })}
            disabled={atMaxTemplates || createMutation.isPending}
            className="w-full"
            onClick={handleCreateTemplate}
          />
          {atMaxTemplates ? (
            <p className="mt-2 text-center text-xs text-[#9CA3AF]">
              {intl.formatMessage(
                { id: "quotes.templates.maxReached" },
                { max: QUOTE_TEMPLATES_MAX_COUNT },
              )}
            </p>
          ) : null}
        </div>
      </div>
    </SidebarComponent>
  );
}
