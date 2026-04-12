import { Controller } from "react-hook-form";
import type { Control, FieldErrors } from "react-hook-form";
import { FormLabel, FieldErrorMessage } from "@jadwalh-field/ui";
import { ErrorMessage } from "@hookform/error-message";
import type { MutableRefObject } from "react";
import type { ProductServiceFormValues } from "../../types";

export function DescriptionField({
  formatMessage,
  control,
  errors,
  descriptionFieldId,
  descriptionTextareaRevision,
  descriptionDefaultValueRef,
  descriptionTextareaRef,
}: {
  formatMessage: (descriptor: { id: string }) => string;
  control: Control<ProductServiceFormValues>;
  errors: FieldErrors<ProductServiceFormValues>;
  descriptionFieldId: string;
  descriptionTextareaRevision: number;
  descriptionDefaultValueRef: MutableRefObject<string>;
  descriptionTextareaRef: MutableRefObject<HTMLTextAreaElement | null>;
}) {
  return (
    <div>
      <FormLabel htmlFor={descriptionFieldId}>
        {formatMessage({ id: "addRequest.addServiceProduct.description" })}
      </FormLabel>
      <Controller
        name="description"
        control={control}
        render={({ field }) => {
          const { ref: fieldRef, onBlur, name } = field;
          return (
            <div
              className={`box-border flex h-[80px] min-h-[80px] max-h-[80px] flex-col overflow-hidden rounded-lg border bg-[#F9FAFB] shadow-sm ${
                errors.description
                  ? "border-red-400 focus-within:border-red-500"
                  : "border-[#D1D5DB] focus-within:border-[#060606]"
              }`}
            >
              <textarea
                key={descriptionTextareaRevision}
                id={descriptionFieldId}
                name={name}
                ref={(node) => {
                  descriptionTextareaRef.current = node;
                  fieldRef(node);
                }}
                onBlur={onBlur}
                defaultValue={descriptionDefaultValueRef.current}
                rows={3}
                maxLength={500}
                aria-invalid={!!errors.description}
                className="min-h-0 w-full flex-1 resize-none overflow-y-auto border-0 bg-transparent px-3 py-3 text-sm text-(--color-text-primary) outline-none focus:ring-0 [field-sizing:fixed]"
              />
            </div>
          );
        }}
      />
      <ErrorMessage
        errors={errors}
        name="description"
        render={({ message }) => (
          <FieldErrorMessage message={message} className="mt-1" />
        )}
      />
    </div>
  );
}
