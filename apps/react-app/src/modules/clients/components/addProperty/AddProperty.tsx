import { Modal, SyncfusionInput } from "@jadwalh-field/ui";
import { useIntl } from "react-intl";
import { Controller, useForm } from "react-hook-form";

export interface AddPropertyModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave?: (data: AddPropertyFormValues) => void;
}

interface AddPropertyFormValues {
  title: string;
  shortAddress: string;
  street1: string;
  city: string;
  province: string;
}

export function AddProperty({ isOpen, onClose, onSave }: AddPropertyModalProps) {
  const intl = useIntl();
  const { control, handleSubmit } = useForm<AddPropertyFormValues>({
    defaultValues: {
      title: "",
      shortAddress: "",
      street1: "",
      city: "",
      province: "",
    },
  });

  const handleSave = handleSubmit((data) => onSave?.(data));

  return (
    <>
      <style>{`
        .property-save-button {
          background-color: #000 !important;
          color: #fff !important;
          border-radius: 8px !important;
          padding: 0 16px !important;
          height: 36px !important;
          font-size: 14px !important;
          text-transform: capitalize !important;
        }
      `}</style>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title={intl.formatMessage({ id: "clients.addProperty.title" })}
        maxWidth="640px"
        buttons={[
          {
            click: onClose,
            buttonModel: {
              content: intl.formatMessage({ id: "settings.cancel" }),
            },
          },
          {
            click: handleSave,
            buttonModel: {
              isPrimary: true,
              content: intl.formatMessage({ id: "clients.addProperty.save" }),
              cssClass: "property-save-button",
            },
          },
        ]}
      >
        <form className="flex flex-col gap-5" onSubmit={handleSave}>
          <Controller
            name="title"
            control={control}
            render={({ field }) => (
              <SyncfusionInput
                label={intl.formatMessage({ id: "clients.addProperty.titleLabel" })}
                placeholder={intl.formatMessage({
                  id: "clients.addProperty.titlePlaceholder",
                })}
                value={field.value}
                change={(e: { value?: string }) =>
                  field.onChange((e as { value?: string })?.value ?? "")
                }
              />
            )}
          />

          <div className="flex flex-col gap-1 text-sm text-gray-700">
            <label className="flex flex-col gap-1">
              {intl.formatMessage({ id: "clients.addProperty.shortAddress" })}
            </label>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <Controller
                name="shortAddress"
                control={control}
                render={({ field }) => (
                  <SyncfusionInput
                    placeholder={intl.formatMessage({
                      id: "clients.addProperty.shortAddressPlaceholder",
                    })}
                    value={field.value}
                    change={(e: { value?: string }) =>
                      field.onChange((e as { value?: string })?.value ?? "")
                    }
                  />
                )}
              />
              <button
                type="button"
                className="h-10 rounded-lg border border-gray-200 px-4 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                {intl.formatMessage({ id: "clients.addProperty.check" })}
              </button>
            </div>
          </div>

          <Controller
            name="street1"
            control={control}
            render={({ field }) => (
              <SyncfusionInput
                label={intl.formatMessage({ id: "clients.addProperty.street1" })}
                placeholder={intl.formatMessage({
                  id: "clients.addProperty.street1Placeholder",
                })}
                value={field.value}
                change={(e: { value?: string }) =>
                  field.onChange((e as { value?: string })?.value ?? "")
                }
              />
            )}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <Controller
              name="city"
              control={control}
              render={({ field }) => (
                <SyncfusionInput
                  label={intl.formatMessage({ id: "clients.addProperty.city" })}
                  placeholder={intl.formatMessage({
                    id: "clients.addProperty.cityPlaceholder",
                  })}
                  value={field.value}
                  change={(e: { value?: string }) =>
                    field.onChange((e as { value?: string })?.value ?? "")
                  }
                />
              )}
            />
            <Controller
              name="province"
              control={control}
              render={({ field }) => (
                <SyncfusionInput
                  label={intl.formatMessage({
                    id: "clients.addProperty.province",
                  })}
                  placeholder={intl.formatMessage({
                    id: "clients.addProperty.provincePlaceholder",
                  })}
                  value={field.value}
                  change={(e: { value?: string }) =>
                    field.onChange((e as { value?: string })?.value ?? "")
                  }
                />
              )}
            />
          </div>
        </form>
      </Modal>
    </>
  );
}
