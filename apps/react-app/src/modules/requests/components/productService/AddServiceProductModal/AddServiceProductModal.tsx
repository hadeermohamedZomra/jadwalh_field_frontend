import { useMemo } from "react";
import { Modal } from "@jadwalh-field/ui";
import type { AddServiceProductModalProps } from "./types";
import { useAddServiceProductModal } from "./useAddServiceProductModal";
import { CatalogStatusBanner } from "./CatalogStatusBanner";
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
        <CatalogStatusBanner
          formatMessage={m.formatMessage}
          isCatalogLoading={m.isCatalogLoading}
          isCatalogError={m.isCatalogError}
          catalogEmpty={
            !m.isCatalogLoading &&
            !m.isCatalogError &&
            m.catalogList.length === 0
          }
        />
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
          formatMessage={m.formatMessage}
          control={m.control}
          errors={m.errors}
          showCosts={props.showCosts ?? true}
          unitPriceDetailsRef={m.unitPriceDetailsRef}
          unitPrice={m.unitPrice}
          clearErrors={m.clearErrors}
          trigger={m.trigger}
          qtyUserTouchedRef={m.qtyUserTouchedRef}
          applyLineTotalEdit={m.applyLineTotalEdit}
          markPricingFieldEdited={m.markPricingFieldEdited}
        />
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
      </form>
    </Modal>
  );
}
