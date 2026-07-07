import { useMemo } from "react";
import { Modal, SyncfusionCheckbox } from "@jadwalh-field/ui";
import type { AddServiceProductModalProps } from "./types";
import { useAddServiceProductModal } from "./useAddServiceProductModal";
import { CatalogComboField } from "./CatalogComboField";
import { DescriptionField } from "./DescriptionField";
import { PricingSection } from "./PricingSection";
import { AttachmentsField } from "./AttachmentsField";

export function AddServiceProductModal(props: AddServiceProductModalProps) {
  const m = useAddServiceProductModal(props);
  const isEditMode = Boolean(props.initialData);

  const footerButtons = useMemo(
    () => [
      {
        click: m.onClose,
        buttonModel: {
          content: m.formatMessage({
            id: "addRequest.addServiceProduct.cancel",
          }),
        },
      },
      {
        click: m.submitSave,
        buttonModel: {
          isPrimary: true,
          content: m.formatMessage({
            id: "addRequest.addServiceProduct.save",
          }),
        },
      },
    ],
    [m.onClose, m.submitSave, m.formatMessage],
  );

  return (
    <Modal
      isOpen={m.isOpen}
      onClose={m.onClose}
      title={m.formatMessage({
        id: isEditMode
          ? "addRequest.addServiceProduct.modalTitleEdit"
          : "addRequest.addServiceProduct.modalTitle",
      })}
      maxWidth="564px"
      className="add-service-product-modal"
      contentClassName="bg-white"
      closeButtonLabel={m.formatMessage({
        id: "addRequest.addServiceProduct.close",
      })}
      buttons={footerButtons}
    >
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => e.preventDefault()}
      >
        <CatalogComboField
          formatMessage={m.formatMessage}
          control={m.control}
          errors={m.errors}
          comboRows={m.comboRows}
          catalogBlocked={m.catalogBlocked}
          catalogListRef={m.catalogListRef}
          initialData={m.initialData}
          comboKey={m.comboKey}
          selectedNameValue={m.selectedNameValue}
          setSelectedNameValue={m.setSelectedNameValue}
          typedCatalogName={m.typedCatalogName}
          setTypedCatalogName={m.setTypedCatalogName}
          handleCatalogComboFiltering={m.handleCatalogComboFiltering}
          createNewProductRowId={m.createNewProductRowId}
          onCreateNewProductRequest={m.onCreateNewProductRequest}
          modalClosingRef={m.modalClosingRef}
          lineHydratedCatalogIdRef={m.lineHydratedCatalogIdRef}
          selectedNameValueRef={m.selectedNameValueRef}
          descriptionUserTouchedRef={m.descriptionUserTouchedRef}
          qtyUserTouchedRef={m.qtyUserTouchedRef}
          lastAppliedCatalogItemIdRef={m.lastAppliedCatalogItemIdRef}
          applyCatalogItemToForm={m.applyCatalogItemToForm}
          clearErrors={m.clearErrors}
          setProductFiles={m.setProductFiles}
          onAfterCatalogComboPopupClose={m.onAfterCatalogComboPopupClose}
          showCatalogImage={props.showCatalogImage ?? true}
        />
        <DescriptionField
          formatMessage={m.formatMessage}
          control={m.control}
          errors={m.errors}
          descriptionFieldId={m.descriptionFieldId}
          descriptionTextareaRevision={m.descriptionTextareaRevision}
          descriptionDefaultValueRef={m.descriptionDefaultValueRef}
          descriptionTextareaRef={m.descriptionTextareaRef}
        />
        <PricingSection
          isModalOpen={m.isOpen}
          formatMessage={m.formatMessage}
          control={m.control}
          errors={m.errors}
          showCosts={props.showCosts ?? true}
          unitPrice={m.unitPrice}
          clearErrors={m.clearErrors}
          trigger={m.trigger}
          qtyUserTouchedRef={m.qtyUserTouchedRef}
          applyLineTotalEdit={m.applyLineTotalEdit}
          markPricingFieldEdited={m.markPricingFieldEdited}
          integerQty={props.integerQty ?? true}
        />
        {(props.showAttachments ?? true) ? (
          <AttachmentsField
            formatMessage={m.formatMessage}
            control={m.control}
            errors={m.errors}
            productFiles={m.productFiles}
            onFilesChange={(files) => {
              m.setProductFiles(files);
              m.clearErrors("attachments");
            }}
          />
        ) : null}
        {props.showQuoteOptionalControls ? (
          <div className="flex flex-col gap-3 border-t border-[#E5E7EB] pt-4">
            <SyncfusionCheckbox
              checked={m.watch("is_optional") === true}
              change={(checked) => {
                m.setValue("is_optional", checked);
                if (!checked) {
                  m.setValue("is_selected", false);
                }
              }}
              label={m.formatMessage({ id: "quotes.form.markAsOptional" })}
            />
            {m.watch("is_optional") === true ? (
              <SyncfusionCheckbox
                checked={m.watch("is_selected") === true}
                change={(checked) => m.setValue("is_selected", checked)}
                label={m.formatMessage({ id: "quotes.form.selectedByDefault" })}
              />
            ) : null}
          </div>
        ) : null}
      </form>
    </Modal>
  );
}
