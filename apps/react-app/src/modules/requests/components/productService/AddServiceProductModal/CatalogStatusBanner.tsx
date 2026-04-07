import type { IntlFormatters } from "react-intl";

type FormatMessage = IntlFormatters["formatMessage"];

export function CatalogStatusBanner({
  formatMessage,
  isCatalogLoading,
  isCatalogError,
  catalogEmpty,
}: {
  formatMessage: FormatMessage;
  isCatalogLoading: boolean;
  isCatalogError: boolean;
  catalogEmpty: boolean;
}) {
  return (
    <>
      {isCatalogLoading && (
        <p className="text-sm text-(--color-text-secondary)">
          {formatMessage({
            id: "addRequest.addServiceProduct.catalogLoading",
          })}
        </p>
      )}
      {isCatalogError && (
        <p className="text-sm text-red-600">
          {formatMessage({ id: "addRequest.addServiceProduct.catalogError" })}
        </p>
      )}
      {!isCatalogLoading && !isCatalogError && catalogEmpty && (
        <p className="text-sm text-(--color-text-secondary)">
          {formatMessage({ id: "addRequest.addServiceProduct.catalogEmpty" })}
        </p>
      )}
    </>
  );
}
