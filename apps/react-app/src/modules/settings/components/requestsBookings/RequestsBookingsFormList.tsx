import { useState } from "react";
import { useIntl } from "react-intl";
import { useNavigate } from "react-router-dom";
import { FiMoreHorizontal, FiPlus } from "react-icons/fi";
import {
  DropdownMenu,
  SyncfusionButton,
  DeleteConfirmationModal,
} from "@jadwalh-field/ui";
import { toast } from "react-toastify";
import {
  useGetForms,
  useDeleteForm,
  useSetFormDefault,
  useToggleFormActive,
  type FormListItem,
} from "@/services/forms-service";
import { CreateFormWizard } from "./CreateFormWizard";
import { ShareFormOptionsModal } from "./ShareFormOptionsModal";

export default function RequestsBookingsFormList() {
  const intl = useIntl();
  const navigate = useNavigate();
  const [createStep, setCreateStep] = useState<"step1" | null>(null);
  const [deletingForm, setDeletingForm] = useState<FormListItem | null>(null);
  const [sharingForm, setSharingForm] = useState<FormListItem | null>(null);

  const { data: forms = [], isLoading } = useGetForms();
  const deleteMutation = useDeleteForm();
  const setDefaultMutation = useSetFormDefault();
  const toggleActiveMutation = useToggleFormActive();

  const openFormBuilder = (id: number, title: string) => {
    navigate(`/settings/requests-bookings/forms/${id}/edit`, { state: { title } });
  };

  const confirmDelete = () => {
    if (!deletingForm) return;
    deleteMutation.mutate(deletingForm.id, {
      onSuccess: () => setDeletingForm(null),
    });
  };

  const handleSetDefault = (form: FormListItem) => {
    setDefaultMutation.mutate(form.id);
  };

  const handleToggleActive = (form: FormListItem) => {
    toggleActiveMutation.mutate(form.id);
  };

  const handleShare = (form: FormListItem) => {
    if (!form.share_url?.trim()) {
      toast.warn(
        intl.formatMessage({
          id: "settings.requestsBookings.share.unavailable",
        }),
      );
      return;
    }
    setSharingForm(form);
  };

  const togglingFormId =
    toggleActiveMutation.isPending && toggleActiveMutation.variables != null
      ? Number(toggleActiveMutation.variables)
      : null;
  if (createStep === "step1") {
    return (
      <CreateFormWizard onBack={() => setCreateStep(null)} />
    );
  }

  return (
    <>
      <div className="w-full min-w-0 max-w-[630px]">
        <div className="min-h-[400px] bg-white rounded-lg border-[0.5px] border-[#3C3C434A] overflow-hidden flex flex-col">
          <div className="flex items-center gap-4 rounded-t-lg border-b-[0.5px] border-[#3C3C434A] bg-[var(--color-bg-input)] px-4">
            <h2 className="text-lg font-medium text-foreground py-[12px]">
              {intl.formatMessage({ id: "settings.requestsBookings.pageTitle" })}
            </h2>
          </div>

          <div className="box-border bg-[#F9FAFB] px-4 py-3">
            <p className="text-sm leading-relaxed text-[#000000]">
              {intl.formatMessage({ id: "settings.requestsBookings.pageDescription" })}
            </p>
          </div>

          <div className="flex items-center justify-end gap-3 bg-[#F9FAFB] px-4 py-3">
            <SyncfusionButton
              variant="primary"
              onClick={() => setCreateStep("step1")}
              className="rounded-lg"
              style={{ boxShadow: "none" }}
            >
              <span className="flex items-center justify-center gap-2 whitespace-nowrap">
                <FiPlus className="h-[18px] w-[18px] shrink-0 text-current" />
                <span>
                  {intl.formatMessage({ id: "settings.requestsBookings.addNewForm" })}
                </span>
              </span>
            </SyncfusionButton>
          </div>

          <div className="flex-1 min-h-0">
            {isLoading ? (
              <FormsListSkeleton />
            ) : forms.length === 0 ? (
              <div className="px-4 py-8 text-center text-sm text-[#6B7280]">
                {intl.formatMessage({ id: "settings.requestsBookings.emptyTitle" })}
              </div>
            ) : (
              <div className="divide-y divide-[#F3F4F6]">
                {forms.map((form) => (
                  <FormCard
                    key={form.id}
                    form={form}
                    onEdit={() => openFormBuilder(form.id, form.title)}
                    onShare={() => handleShare(form)}
                    onSetDefault={() => handleSetDefault(form)}
                    onDelete={() => setDeletingForm(form)}
                    onToggleActive={() => handleToggleActive(form)}
                    isTogglePending={togglingFormId === form.id}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <ShareFormOptionsModal
        isOpen={!!sharingForm}
        form={sharingForm}
        onClose={() => setSharingForm(null)}
      />

      <DeleteConfirmationModal
        isOpen={!!deletingForm}
        title={intl.formatMessage({ id: "settings.requestsBookings.deleteTitle" })}
        message={intl.formatMessage({
          id: "settings.requestsBookings.deleteConfirmMessage",
        })}
        onConfirm={confirmDelete}
        onClose={() => setDeletingForm(null)}
        cancelLabel={intl.formatMessage({ id: "cancel" })}
        confirmLabel={intl.formatMessage({ id: "delete" })}
      />
    </>
  );
}

interface FormCardProps {
  form: FormListItem;
  onEdit: () => void;
  onShare: () => void;
  onSetDefault: () => void;
  onDelete: () => void;
  onToggleActive: () => void;
  isTogglePending: boolean;
}

/** Native switch — Syncfusion SwitchComponent breaks when multiple rows update in a list. */
function FormActiveToggle({
  checked,
  disabled,
  onToggle,
  ariaLabel,
}: {
  checked: boolean;
  disabled?: boolean;
  onToggle: () => void;
  ariaLabel: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      disabled={disabled}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!disabled) onToggle();
      }}
      className={`inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent p-0.5 transition-colors duration-200 ease-in-out focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4F46E5] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${
        checked ? "justify-end bg-[#4F46E5]" : "justify-start bg-[#D1D5DB]"
      }`}
    >
      <span
        aria-hidden
        className="pointer-events-none inline-block size-4 rounded-full bg-white shadow ring-0"
      />
    </button>
  );
}

function FormsListSkeleton() {
  return (
    <div className="divide-y divide-[#F3F4F6]" aria-hidden>
      {Array.from({ length: 5 }, (_, index) => (
        <div
          key={index}
          className="flex items-center justify-between gap-3 px-4 py-3 min-h-[56px]"
        >
          <div className="min-w-0 flex-1 flex items-center gap-2">
            <div className="h-4 w-32 max-w-[70%] bg-gray-200 rounded animate-pulse" />
            {index === 0 && (
              <div className="h-4 w-14 shrink-0 bg-gray-200 rounded animate-pulse" />
            )}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <div className="h-5 w-8 bg-gray-200 rounded-full animate-pulse" />
            <div className="h-6 w-6 bg-gray-200 rounded animate-pulse" />
          </div>
        </div>
      ))}
    </div>
  );
}

function FormCard({
  form,
  onEdit,
  onShare,
  onSetDefault,
  onDelete,
  onToggleActive,
  isTogglePending,
}: FormCardProps) {
  const intl = useIntl();

  const handleRowClick = () => {
    onEdit();
  };

  return (
    <div className="flex items-center justify-between gap-3 px-4 py-3 min-h-[56px] hover:bg-[#F9FAFB] transition-colors">
      <button
        onClick={handleRowClick}
        className="min-w-0 flex-1 flex items-center gap-2 text-start bg-transparent border-0 cursor-pointer py-0 px-0"
      >
        <span className="text-sm font-medium text-[#111827] truncate hover:text-[#4F46E5] transition-colors">
          {form.title}
        </span>
        {form.is_default && (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-[#EEF2FF] text-[#4F46E5] shrink-0">
            {intl.formatMessage({ id: "settings.requestsBookings.defaultBadge" })}
          </span>
        )}
      </button>

      <div
        className="flex items-center gap-2 shrink-0"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => e.stopPropagation()}
      >
        <FormActiveToggle
          checked={form.is_active}
          disabled={isTogglePending}
          onToggle={onToggleActive}
          ariaLabel={intl.formatMessage({
            id: "settings.requestsBookings.toggleFormActive",
            defaultMessage: "Toggle form active",
          })}
        />

        <DropdownMenu
          width={190}
          trigger={
            <button
              className="hover:bg-gray-100 rounded cursor-pointer flex items-center justify-center"
              aria-label={intl.formatMessage({ id: "settings.actions" })}
              style={{
                width: "28px",
                height: "28px",
              }}
            >
              <FiMoreHorizontal size={16} className="text-gray-600" />
            </button>
          }
        >
          {(close) => (
            <div className="py-1">
              <button
                onClick={() => { close(); onEdit(); }}
                className="w-full text-start px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 cursor-pointer"
              >
                {intl.formatMessage({ id: "settings.requestsBookings.edit" })}
              </button>

              <button
                onClick={() => { close(); onShare(); }}
                className="w-full text-start px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 cursor-pointer"
              >
                {intl.formatMessage({ id: "settings.requestsBookings.share" })}
              </button>

              {!form.is_default && (
                <button
                  onClick={() => { close(); onSetDefault(); }}
                  className="w-full text-start px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 cursor-pointer"
                >
                  {form.type === "request"
                    ? intl.formatMessage({ id: "settings.requestsBookings.setAsRequestDefault" })
                    : intl.formatMessage({ id: "settings.requestsBookings.setAsBookingDefault" })}
                </button>
              )}

              {!form.is_default && (
                <button
                  onClick={() => { close(); onDelete(); }}
                  className="w-full text-start px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 cursor-pointer"
                >
                  {intl.formatMessage({ id: "settings.requestsBookings.delete" })}
                </button>
              )}
            </div>
          )}
        </DropdownMenu>
      </div>
    </div>
  );
}
