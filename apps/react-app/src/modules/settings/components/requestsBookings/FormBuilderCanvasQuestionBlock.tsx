import type { DraggableAttributes } from "@dnd-kit/core";
import type { SyntheticListenerMap } from "@dnd-kit/core/dist/hooks/utilities";
import { useIntl } from "react-intl";
import {
  FiMoreHorizontal,
  FiTrash2,
  FiX,
  FiAlignLeft,
  FiAlignCenter,
  FiAlignRight,
  FiColumns,
  FiLayout,
} from "react-icons/fi";
import { RxDragHandleDots2 } from "react-icons/rx";
import { SyncfusionSwitch } from "@jadwalh-field/ui";
import { FormBuilderQuestionPreview } from "./FormBuilderQuestionPreview";
import {
  AreaDimensionFields,
  QuestionTitleEditor,
  QuestionTitleHeading,
} from "./FormBuilderQuestionChrome";
import type { FormQuestionCategory } from "./form-builder-catalog";
import type { FormQuestionOption } from "./form-builder-question-options";
import { isCheckboxInlineLayout } from "./form-builder-question-options";
import {
  FormQuestionType,
  normalizeFormQuestionType,
  isFixedLabelStandardizedType,
  isLockedQuestionTitleStandardizedType,
  isAlwaysRequiredQuestionType,
} from "./form-question-type-enum";
import type { ProductServiceItem } from "@/modules/requests/components/types";
import type { FormBuilderBookableUser } from "./FormBuilderActionQuestionEditor";

export interface FormBuilderCanvasQuestion {
  id: string;
  label: string;
  questionTitle: string;
  category: FormQuestionCategory;
  type: string;
  required: boolean;
  isDeletable: boolean;
  settings?: unknown;
  products: ProductServiceItem[];
  bookableUsers: FormBuilderBookableUser[];
  options: FormQuestionOption[];
  checkboxStackedOptions?: boolean;
}

export type QuestionFocusMode = "none" | "in" | "out";

interface FormBuilderCanvasQuestionBlockProps {
  question: FormBuilderCanvasQuestion;
  focusMode: QuestionFocusMode;
  required: boolean;
  onFocusIn: () => void;
  onDismiss: () => void;
  onDelete: () => void;
  onToggleRequired: (required: boolean) => void;
  onQuestionTitleChange: (title: string) => void;
  onOptionLabelChange: (optionId: string, label: string) => void;
  onRemoveOption: (optionId: string) => void;
  onAddOption: () => void;
  onProductsChange: (products: ProductServiceItem[]) => void;
  onBookableUsersChange: (users: FormBuilderBookableUser[]) => void;
  canDelete?: boolean;
  onLeadSourceOptionsChange?: (options: FormQuestionOption[]) => void;
  sortableListeners?: SyntheticListenerMap;
  sortableAttributes?: DraggableAttributes;
}

export function FormBuilderCanvasQuestionBlock({
  question,
  focusMode,
  required,
  onFocusIn,
  onDismiss,
  onDelete,
  onToggleRequired,
  onQuestionTitleChange,
  onOptionLabelChange,
  onRemoveOption,
  onAddOption,
  onProductsChange,
  onBookableUsersChange,
  canDelete = true,
  onLeadSourceOptionsChange,
  sortableListeners,
  sortableAttributes,
}: FormBuilderCanvasQuestionBlockProps) {
  const intl = useIntl();
  const questionType = normalizeFormQuestionType(question.type);
  const isAreaQuestion =
    question.category === "custom" && questionType === FormQuestionType.Area;
  const checkboxInline = isCheckboxInlineLayout(
    questionType,
    question.checkboxStackedOptions,
    question.options.length,
  );
  const fixedFieldLabel =
    question.category === "standardized" &&
    isFixedLabelStandardizedType(question.type);
  const lockedQuestionTitle =
    question.category === "standardized" &&
    isLockedQuestionTitleStandardizedType(question.type);

  const reorderButton = (
    <button
      type="button"
      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#E5E7EB] bg-white text-[#6B7280] cursor-grab active:cursor-grabbing touch-none hover:bg-[#F9FAFB] ${
        fixedFieldLabel ? "" : "mt-6"
      }`}
      aria-label={intl.formatMessage({
        id: "settings.requestsBookings.reorderQuestion",
      })}
      {...(sortableListeners ?? {})}
      {...(sortableAttributes ?? {})}
    >
      <RxDragHandleDots2 size={18} />
    </button>
  );

  if (focusMode === "out") {
    return (
      <div className="relative py-2">
        <div
          role="button"
          tabIndex={0}
          onClick={onFocusIn}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              onFocusIn();
            }
          }}
          className="relative rounded-lg border-2 border-[#4F46E5] bg-white p-4 cursor-pointer"
        >
          <FormBuilderSelectionHandles />
          {!checkboxInline && !fixedFieldLabel ? (
            <QuestionTitleHeading title={question.questionTitle} />
          ) : null}
          <FormBuilderQuestionPreview
            questionTitle={question.questionTitle}
            category={question.category}
            type={question.type}
            displayMode="focusOut"
            required={required}
            showEmailMarketingConsent={
              normalizeFormQuestionType(question.type) ===
              FormQuestionType.Email
            }
            showPhoneSmsConsent={
              normalizeFormQuestionType(question.type) ===
              FormQuestionType.Phone
            }
            embed
            hideQuestionTitle
            options={question.options}
            settings={question.settings}
            products={question.products}
            bookableUsers={question.bookableUsers}
            checkboxStackedOptions={question.checkboxStackedOptions}
          />
        </div>
        <FormBuilderLayoutToolbar />
      </div>
    );
  }

  if (focusMode === "in") {
    return (
      <div className="py-2">
        <div className="rounded-lg border border-[#E5E7EB] bg-[#F3F4F6] p-3">
          {checkboxInline ? (
            <div className="flex items-start gap-2 mb-3">
              <span
                className="mt-8 flex h-4 w-4 shrink-0 rounded border border-[#D1D5DB] bg-[#F3F4F6]"
                aria-hidden
              />
              <div className="flex-1 min-w-0">
                <QuestionTitleEditor
                  value={question.questionTitle}
                  onChange={onQuestionTitleChange}
                />
              </div>
              <button
                type="button"
                className="mt-6 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#E5E7EB] bg-white text-[#6B7280] cursor-grab active:cursor-grabbing touch-none hover:bg-[#F9FAFB]"
                aria-label={intl.formatMessage({
                  id: "settings.requestsBookings.reorderQuestion",
                })}
                {...(sortableListeners ?? {})}
                {...(sortableAttributes ?? {})}
              >
                <RxDragHandleDots2 size={18} />
              </button>
            </div>
          ) : fixedFieldLabel ? (
            <div className="flex items-start justify-end gap-2 mb-3">
              {reorderButton}
            </div>
          ) : lockedQuestionTitle ? (
            <div className="flex items-start gap-2 mb-3">
              <div className="flex-1 min-w-0">
                <QuestionTitleHeading title={question.questionTitle} />
              </div>
              {reorderButton}
            </div>
          ) : (
            <div className="flex items-start gap-2 mb-3">
              <div className="flex-1 min-w-0">
                <QuestionTitleEditor
                  value={question.questionTitle}
                  onChange={onQuestionTitleChange}
                />
              </div>
              {reorderButton}
            </div>
          )}

          {isAreaQuestion ? (
            <div className="flex items-end gap-2">
              <div className="flex-1 grid grid-cols-1 sm:grid-cols-3 gap-3">
                <AreaDimensionFields
                  inputDisabled
                  unitPlaceholder={intl.formatMessage({
                    id: "settings.requestsBookings.preview.textPlaceholder",
                  })}
                />
              </div>
              <button
                type="button"
                onClick={onDelete}
                disabled={!canDelete}
                className={`mb-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#E5E7EB] bg-white ${
                  canDelete
                    ? "text-red-500 hover:bg-red-50 cursor-pointer"
                    : "text-[#D1D5DB] cursor-not-allowed opacity-60"
                }`}
                aria-label={intl.formatMessage({
                  id: "settings.requestsBookings.deleteQuestion",
                })}
              >
                <FiTrash2 size={16} />
              </button>
            </div>
          ) : (
            <div className="flex items-start gap-2">
              <div className="flex-1 min-w-0">
                <FormBuilderQuestionPreview
                  questionTitle={question.questionTitle}
                  category={question.category}
                  type={question.type}
                  displayMode="focusIn"
                  required={required}
                  showEmailMarketingConsent={
                    normalizeFormQuestionType(question.type) ===
                    FormQuestionType.Email
                  }
                  showPhoneSmsConsent={
                    normalizeFormQuestionType(question.type) ===
                    FormQuestionType.Phone
                  }
                  embed
                  hideQuestionTitle
                  options={question.options}
                  settings={question.settings}
                  products={question.products}
                  bookableUsers={question.bookableUsers}
                  checkboxStackedOptions={question.checkboxStackedOptions}
                  onOptionLabelChange={onOptionLabelChange}
                  onRemoveOption={onRemoveOption}
                  onAddOption={onAddOption}
                  onProductsChange={onProductsChange}
                  onBookableUsersChange={onBookableUsersChange}
                  onLeadSourceOptionsChange={onLeadSourceOptionsChange}
                />
              </div>
              {canDelete ? (
                <button
                  type="button"
                  onClick={onDelete}
                  className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#E5E7EB] bg-white text-red-500 hover:bg-red-50 cursor-pointer"
                  aria-label={intl.formatMessage({
                    id: "settings.requestsBookings.deleteQuestion",
                  })}
                >
                  <FiTrash2 size={16} />
                </button>
              ) : null}
            </div>
          )}

          <div className="mt-3 flex items-center justify-between gap-3 border-t border-[#E5E7EB] pt-3">
            {isAlwaysRequiredQuestionType(question.type) ? null : (
              <div className="flex items-center gap-2">
                <SyncfusionSwitch
                  checked={required}
                  change={() => onToggleRequired(!required)}
                />
                <span className="text-sm text-[#374151]">
                  {intl.formatMessage({
                    id: "settings.requestsBookings.fieldRequired",
                  })}
                </span>
              </div>
            )}
            <button
              type="button"
              onClick={onDismiss}
              className="flex h-7 w-7 items-center justify-center rounded-md text-[#6B7280] hover:bg-[#E5E7EB] cursor-pointer"
              aria-label={intl.formatMessage({
                id: "settings.requestsBookings.dismissField",
              })}
            >
              <FiX size={18} />
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="py-1">
      <button
        type="button"
        onClick={onFocusIn}
        className="w-full text-start rounded-lg border border-transparent hover:border-[#E5E7EB] hover:bg-[#F9FAFB] p-3 transition-colors cursor-pointer"
      >
        {!checkboxInline && !fixedFieldLabel ? (
          <QuestionTitleHeading title={question.questionTitle} />
        ) : null}
        <FormBuilderQuestionPreview
          questionTitle={question.questionTitle}
          category={question.category}
          type={question.type}
          displayMode="idle"
          required={required}
          showEmailMarketingConsent={
            normalizeFormQuestionType(question.type) === FormQuestionType.Email
          }
          showPhoneSmsConsent={
            normalizeFormQuestionType(question.type) === FormQuestionType.Phone
          }
          embed
          hideQuestionTitle
          options={question.options}
          settings={question.settings}
          products={question.products}
          bookableUsers={question.bookableUsers}
          checkboxStackedOptions={question.checkboxStackedOptions}
        />
      </button>
    </div>
  );
}

export function FormBuilderSelectionHandles() {
  const handleClass =
    "absolute h-2 w-2 rounded-sm border border-[#4F46E5] bg-white pointer-events-none";
  return (
    <>
      <span className={`${handleClass} -top-1 -left-1`} />
      <span className={`${handleClass} -top-1 left-1/2 -translate-x-1/2`} />
      <span className={`${handleClass} -top-1 -right-1`} />
      <span className={`${handleClass} top-1/2 -left-1 -translate-y-1/2`} />
      <span className={`${handleClass} top-1/2 -right-1 -translate-y-1/2`} />
      <span className={`${handleClass} -bottom-1 -left-1`} />
      <span className={`${handleClass} -bottom-1 left-1/2 -translate-x-1/2`} />
      <span className={`${handleClass} -bottom-1 -right-1`} />
    </>
  );
}

export function FormBuilderLayoutToolbar() {
  const intl = useIntl();
  const icons = [FiAlignLeft, FiAlignCenter, FiAlignRight, FiColumns, FiLayout];
  return (
    <div
      className="mt-2 inline-flex items-center gap-0.5 rounded-full border border-[#E5E7EB] bg-white px-1 py-1 shadow-sm"
      role="toolbar"
      aria-label={intl.formatMessage({
        id: "settings.requestsBookings.layoutToolbar",
      })}
    >
      {icons.map((Icon, index) => (
        <button
          key={Icon.name}
          type="button"
          className={`flex h-8 w-8 items-center justify-center rounded-full cursor-pointer ${
            index === 0
              ? "bg-[#EEF2FF] text-[#4F46E5]"
              : "text-[#6B7280] hover:bg-[#F3F4F6]"
          }`}
        >
          <Icon size={16} />
        </button>
      ))}
      <button
        type="button"
        className="flex h-8 w-8 items-center justify-center rounded-full text-[#6B7280] hover:bg-[#F3F4F6] cursor-pointer"
      >
        <FiMoreHorizontal size={16} />
      </button>
    </div>
  );
}
