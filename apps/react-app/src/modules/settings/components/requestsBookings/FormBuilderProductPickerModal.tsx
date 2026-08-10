import { useEffect, useMemo, useState } from "react";
import { useIntl } from "react-intl";
import { FiCheck, FiPlus } from "react-icons/fi";
import { Modal, SyncfusionButton, SyncfusionInput } from "@jadwalh-field/ui";
import { AddProductServiceModal } from "@/modules/settings/components/productsServices/AddProductServiceModal";
import { durationToMinutes } from "@/modules/settings/components/productsServices/mappers";
import {
  serviceDurationLabelAr,
  serviceDurationLabelEn,
} from "@/modules/settings/components/productsServices/serviceDurationOptions";
import {
  getProductServiceItemFromMutationResponse,
  useGetProductServices,
  useCreateProductService,
} from "@/services/product-service";
import type { ProductServiceItemMapped } from "@/modules/settings/components/productsServices/mappers";
import type { ProfileCurrencyValue } from "@/services/types";
import { formatAmountWithProfileCurrency } from "@/utils/profile-currency";

interface FormBuilderProductPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedIds: number[];
  showFree: boolean;
  currency?: ProfileCurrencyValue;
  onConfirm: (selectedIds: number[]) => void;
}

function pickerDurationLabel(
  locale: string,
  item: ProductServiceItemMapped,
): string | null {
  if (item.item_type !== "service") return null;
  const rawDuration = item.service_duration;
  if (rawDuration == null || String(rawDuration).trim() === "") return null;
  const minutes = durationToMinutes(String(rawDuration));
  return locale.toLowerCase().startsWith("ar")
    ? serviceDurationLabelAr(minutes)
    : serviceDurationLabelEn(minutes);
}

export function FormBuilderProductPickerModal({
  isOpen,
  onClose,
  selectedIds,
  showFree,
  currency,
  onConfirm,
}: FormBuilderProductPickerModalProps) {
  const intl = useIntl();
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [draftSelectedIds, setDraftSelectedIds] = useState<number[]>(selectedIds);
  const [createModalOpen, setCreateModalOpen] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setDraftSelectedIds(selectedIds);
  }, [isOpen, selectedIds]);

  useEffect(() => {
    const timer = window.setTimeout(
      () => setDebouncedSearch(searchQuery.trim()),
      250,
    );
    return () => window.clearTimeout(timer);
  }, [searchQuery]);

  const catalogParams = useMemo(
    () => (debouncedSearch ? { search: debouncedSearch } : undefined),
    [debouncedSearch],
  );

  /** Same `/list` catalog endpoint used by AddJobForm, AddRequestForm, AddInvoiceForm and AddQuoteForm. */
  const {
    data: items = [],
    isLoading,
    isFetching,
  } = useGetProductServices(catalogParams, { enabled: isOpen });
  const createMutation = useCreateProductService();

  const toggleSelection = (itemId: number) => {
    setDraftSelectedIds((previous) =>
      previous.includes(itemId)
        ? previous.filter((candidate) => candidate !== itemId)
        : [...previous, itemId],
    );
  };

  const footer = (
    <div className="flex items-center justify-end gap-3">
      <SyncfusionButton variant="outline" onClick={onClose}>
        {intl.formatMessage({ id: "settings.requestsBookings.cancel" })}
      </SyncfusionButton>
      <SyncfusionButton
        variant="primary"
        onClick={() => onConfirm(draftSelectedIds)}
      >
        {intl.formatMessage(
          { id: "settings.requestsBookings.productsServices.addSelected" },
          { count: draftSelectedIds.length },
        )}
      </SyncfusionButton>
    </div>
  );

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title={intl.formatMessage({
          id: "settings.requestsBookings.productsServices.pickerTitle",
        })}
        footer={footer}
        maxWidth="720px"
      >
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-1 items-center gap-3 sm:grid-cols-[minmax(0,1fr)_auto_auto]">
            <SyncfusionInput
              fullWidth
              value={searchQuery}
              change={(args: { value?: string | number }) =>
                setSearchQuery(String(args.value ?? ""))
              }
              placeholder={intl.formatMessage({
                id: "settings.requestsBookings.productsServices.searchPlaceholder",
              })}
            />
            <span className="text-center text-sm text-[#6B7280]">
              {intl.formatMessage({
                id: "settings.requestsBookings.productsServices.or",
              })}
            </span>
            <SyncfusionButton
              variant="outline"
              onClick={() => setCreateModalOpen(true)}
            >
              <span className="flex items-center gap-2">
                <FiPlus size={16} />
                {intl.formatMessage({
                  id: "settings.requestsBookings.productsServices.createNew",
                })}
              </span>
            </SyncfusionButton>
          </div>

          <div className="max-h-[420px] overflow-y-auto rounded-lg border border-[#E5E7EB]">
            {isLoading && items.length === 0 ? (
              <div className="px-4 py-8 text-center text-sm text-[#6B7280]">
                {intl.formatMessage({
                  id: "jobs.detail.productsServicesLoading",
                })}
              </div>
            ) : items.length === 0 ? (
              <div className="px-4 py-8 text-center text-sm text-[#6B7280]">
                {debouncedSearch
                  ? intl.formatMessage({
                      id: "settings.requestsBookings.productsServices.noResults",
                    })
                  : intl.formatMessage({
                      id: "settings.requestsBookings.productsServices.noProducts",
                    })}
              </div>
            ) : (
              <div className="divide-y divide-[#E5E7EB]">
                {items.map((item) => {
                  const selected = draftSelectedIds.includes(item.id);
                  const durationLabel = pickerDurationLabel(intl.locale, item);
                  const priceLabel =
                    Number(item.unit_price) === 0 && showFree
                      ? intl.formatMessage({
                          id: "settings.requestsBookings.productsServices.free",
                        })
                      : formatAmountWithProfileCurrency(
                          Number(item.unit_price) || 0,
                          intl,
                          currency,
                        );
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => toggleSelection(item.id)}
                      className={`flex w-full items-start justify-between gap-3 px-4 py-3 text-start transition-colors ${
                        selected ? "bg-[#EEF2FF]" : "bg-white hover:bg-[#F9FAFB]"
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-[#111827]">
                          {item.name}
                        </p>
                        {item.description ? (
                          <p className="mt-1 text-sm text-[#6B7280]">
                            {item.description}
                          </p>
                        ) : null}
                      </div>
                      <div className="flex shrink-0 items-center gap-3">
                        <span className="text-sm text-[#374151]">
                          {[durationLabel, priceLabel].filter(Boolean).join(" • ")}
                        </span>
                        <span
                          className={`flex h-5 w-5 items-center justify-center rounded-full border ${
                            selected
                              ? "border-[#4F46E5] bg-[#4F46E5] text-white"
                              : "border-[#CBD5E1] bg-white text-transparent"
                          }`}
                        >
                          <FiCheck size={12} />
                        </span>
                      </div>
                    </button>
                  );
                })}
                {isFetching && items.length > 0 ? (
                  <div className="px-4 py-3 text-center text-sm text-[#6B7280]">
                    {intl.formatMessage({
                      id: "jobs.detail.productsServicesLoading",
                    })}
                  </div>
                ) : null}
              </div>
            )}
          </div>
        </div>
      </Modal>

      <AddProductServiceModal
        isOpen={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        prefillData={{
          item_type: "service",
          name: searchQuery.trim(),
        }}
        onSave={(payload) => {
          createMutation.mutate(payload, {
            onSuccess: (response) => {
              const createdItem = getProductServiceItemFromMutationResponse(response);
              if (createdItem) {
                setDraftSelectedIds((previous) =>
                  previous.includes(createdItem.id)
                    ? previous
                    : [...previous, createdItem.id],
                );
              }
              setCreateModalOpen(false);
            },
          });
        }}
        savePending={createMutation.isPending}
      />
    </>
  );
}
