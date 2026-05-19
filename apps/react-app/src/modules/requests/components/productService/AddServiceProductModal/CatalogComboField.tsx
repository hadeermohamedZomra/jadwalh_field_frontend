import { Controller } from "react-hook-form";
import type { Control, FieldErrors } from "react-hook-form";
import type { ChangeEventArgs, FilteringEventArgs } from "@syncfusion/ej2-dropdowns";
import {
  SyncfusionComboBox,
  FieldErrorMessage,
} from "@jadwalh-field/ui";
import { ErrorMessage } from "@hookform/error-message";
import type { MutableRefObject } from "react";
import type { ProductServiceFormValues } from "../../types";
import type { ProductServiceItemMapped } from "@/modules/settings/components/productsServices/mappers";
import type { AddServiceProductInitialData } from "./types";
import { catalogImageToUploadedFile } from "./utils";

export function CatalogComboField({
  formatMessage,
  control,
  errors,
  comboRows,
  catalogBlocked,
  catalogListRef,
  comboKey,
  selectedNameValue,
  setSelectedNameValue,
  typedCatalogName,
  setTypedCatalogName,
  handleCatalogComboFiltering,
  createNewProductRowId,
  onCreateNewProductRequest,
  modalClosingRef,
  lineHydratedCatalogIdRef,
  selectedNameValueRef,
  descriptionUserTouchedRef,
  qtyUserTouchedRef,
  lastAppliedCatalogItemIdRef,
  applyCatalogItemToForm,
  clearErrors,
  setProductFiles,
  onAfterCatalogComboPopupClose,
  showCatalogImage = true,
}: {
  formatMessage: (descriptor: { id: string }) => string;
  control: Control<ProductServiceFormValues>;
  errors: FieldErrors<ProductServiceFormValues>;
  comboRows: { id: string; name: string; description?: string }[];
  catalogBlocked: boolean;
  catalogListRef: MutableRefObject<ProductServiceItemMapped[]>;
  initialData?: AddServiceProductInitialData | null;
  comboKey: string;
  selectedNameValue: string;
  setSelectedNameValue: (v: string) => void;
  typedCatalogName: string;
  setTypedCatalogName: (v: string) => void;
  handleCatalogComboFiltering: (args: FilteringEventArgs) => void;
  createNewProductRowId: string;
  onCreateNewProductRequest: () => void;
  modalClosingRef: MutableRefObject<boolean>;
  lineHydratedCatalogIdRef: MutableRefObject<string | null>;
  selectedNameValueRef: MutableRefObject<string>;
  descriptionUserTouchedRef: MutableRefObject<boolean>;
  qtyUserTouchedRef: MutableRefObject<boolean>;
  lastAppliedCatalogItemIdRef: MutableRefObject<string | null>;
  applyCatalogItemToForm: (
    item: ProductServiceItemMapped,
    options?: { force?: boolean },
  ) => void;
  clearErrors: (name?: keyof ProductServiceFormValues | (keyof ProductServiceFormValues)[]) => void;
  setProductFiles: (files: import("@/components/shared").UploadedFile[]) => void;
  onAfterCatalogComboPopupClose: () => void;
  showCatalogImage?: boolean;
}) {
  const hasSelectedCatalogRow =
    selectedNameValue.trim() !== "" &&
    comboRows.some((row) => String(row.id) === selectedNameValue);

  return (
    <div className="flex flex-col gap-0">
      <Controller
        name="productId"
        control={control}
        rules={{
          validate: () => {
            if (modalClosingRef.current) return true;
            const sel = selectedNameValueRef.current.trim();
            if (sel === "") {
              const typed = typedCatalogName.trim();
              if (typed.length > 0) return true;
            }
            const pid = Number.parseInt(sel, 10);
            if (!Number.isFinite(pid) || pid <= 0) {
              return formatMessage({
                id: "addRequest.addServiceProduct.selectFromCatalog",
              });
            }
            const list = catalogListRef.current;
            const row =
              list.find((p) => String(p.id) === sel) ??
              list.find(
                (p) =>
                  Number.isFinite(Number(p.id)) && Number(p.id) === pid,
              );
            if (!row) {
              return formatMessage({
                id: "addRequest.addServiceProduct.selectFromCatalog",
              });
            }
            return true;
          },
        }}
        render={({ field }) => (
          <SyncfusionComboBox
            key={comboKey}
            id="add-service-name"
            cssClass="add-service-catalog-combo"
            popupLayerFixSkipRefresh
            repositionPopupOnOpen
            expandPopupToContentWidth={false}
            onAfterPopupClose={onAfterCatalogComboPopupClose}
            label={formatMessage({
              id: "addRequest.addServiceProduct.name",
            })}
            placeholder={formatMessage({
              id: "addRequest.addServiceProduct.namePlaceholder",
            })}
            dataSource={comboRows}
            fields={{ value: "id", text: "name" }}
            value={
              hasSelectedCatalogRow
                ? selectedNameValue
                : typedCatalogName || null
            }
            error={!!errors.productId}
            disabled={catalogBlocked}
            allowFiltering
            allowCustom
            filtering={handleCatalogComboFiltering}
            itemTemplate={(data: {
              name: string;
              description?: string;
              isCreateAction?: boolean;
            }) => (
              <div className="min-w-0 max-w-full py-1 text-start">
                <div
                  className={`break-words text-[14px] leading-5 ${
                    data.isCreateAction
                      ? "font-medium text-primary"
                      : "font-normal text-foreground"
                  }`}
                >
                  {data.name}
                </div>
                {data.description ? (
                  <div className="mt-0.5 line-clamp-2 break-words text-[12px] font-normal leading-4 text-label">
                    {data.description}
                  </div>
                ) : null}
              </div>
            )}
            change={(e: ChangeEventArgs) => {
              if (modalClosingRef.current) return;
              const v = e.value;
              const isUserEvent = (e as { isInteracted?: boolean })
                .isInteracted;
              if (String(v ?? "") === createNewProductRowId) {
                onCreateNewProductRequest();
                return;
              }
              if (v == null || v === "") {
                const hadSelection =
                  lineHydratedCatalogIdRef.current != null &&
                  selectedNameValueRef.current.trim() !== "";
                if (isUserEvent === false && hadSelection) {
                  return;
                }
                setSelectedNameValue("");
                setTypedCatalogName("");
                lineHydratedCatalogIdRef.current = null;
                lastAppliedCatalogItemIdRef.current = null;
                descriptionUserTouchedRef.current = false;
                qtyUserTouchedRef.current = false;
                field.onChange("");
                setProductFiles([]);
                clearErrors("attachments");
                return;
              }
              const list = catalogListRef.current;
              const item =
                list.find((p) => String(p.id) === String(v)) ??
                list.find(
                  (p) =>
                    Number.isFinite(Number(p.id)) &&
                    Number(p.id) === Number(v),
                ) ??
                list.find((p) => p.name === String(v));
              if (!item) {
                const hadSelection =
                  lineHydratedCatalogIdRef.current != null &&
                  selectedNameValueRef.current.trim() !== "";
                if (isUserEvent === false && hadSelection) {
                  return;
                }
                setSelectedNameValue("");
                setTypedCatalogName(String(v));
                lineHydratedCatalogIdRef.current = null;
                lastAppliedCatalogItemIdRef.current = null;
                field.onChange(String(v));
                clearErrors("productId");
                return;
              }
              const resolvedId = String(item.id);
              setSelectedNameValue(resolvedId);
              setTypedCatalogName(item.name);
              field.onChange(item.name);

              // Keep ignoring programmatic repeats from the ComboBox, but let an
              // actual user selection of the same catalog item reapply catalog
              // defaults for a fresh line.
              if (
                lineHydratedCatalogIdRef.current === resolvedId &&
                !isUserEvent
              ) {
                return;
              }

              if (!isUserEvent) {
                lineHydratedCatalogIdRef.current = resolvedId;
                return;
              }

              lineHydratedCatalogIdRef.current = resolvedId;
              applyCatalogItemToForm(item, { force: isUserEvent === true });
              if (showCatalogImage) {
                const uploaded = catalogImageToUploadedFile(item);
                setProductFiles(uploaded ? [uploaded] : []);
                clearErrors("attachments");
              }
            }}
          />
        )}
      />
      <ErrorMessage
        errors={errors}
        name="productId"
        render={({ message }) => (
          <FieldErrorMessage message={message} className="mt-1" />
        )}
      />
    </div>
  );
}
