import { useEffect } from "react";
import { useIntl } from "react-intl";
import { Modal, SyncfusionInput, FieldErrorMessage } from "@jadwalh-field/ui";
import { Controller, useForm } from "react-hook-form";
import { ErrorMessage } from "@hookform/error-message";

interface AddTagFormValues {
    tagTitle: string;
}

export interface AddTagModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (tagTitle: string) => void;
}

export function AddTagModal({ isOpen, onClose, onSave }: AddTagModalProps) {
    const intl = useIntl();

    const { control, handleSubmit, reset, formState: { errors } } = useForm<AddTagFormValues>({
        defaultValues: { tagTitle: "" },
    });

    useEffect(() => {
        if (isOpen) reset({ tagTitle: "" });
    }, [isOpen, reset]);

    const handleSave = handleSubmit((data) => {
        onSave(data.tagTitle.trim());
        onClose();
    });

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={intl.formatMessage({ id: "client.details.addTag.title" })}
            maxWidth="400px"
            buttons={[
                {
                    click: onClose,
                    buttonModel: {
                        content: intl.formatMessage({ id: "client.details.addTag.cancel" }),
                    },
                },
                {
                    click: handleSave,
                    buttonModel: {
                        isPrimary: true,
                        content: intl.formatMessage({ id: "client.details.addTag.save" }),
                    },
                },
            ]}
        >
            <form className="flex flex-col gap-4" onSubmit={handleSave}>
                <Controller
                    name="tagTitle"
                    control={control}
                    rules={{
                        required: intl.formatMessage({ id: "client.details.addTag.required" }),
                        validate: (value) =>
                            /[^a-zA-Z0-9\u0600-\u06FF\s]/.test(value)
                                ? intl.formatMessage({ id: "client.details.addTag.specialChars" })
                                : true,
                    }}
                    render={({ field }) => (
                        <div className="flex flex-col gap-1">
                            <SyncfusionInput
                                label={intl.formatMessage({ id: "client.details.addTag.label" })}
                                placeholder={intl.formatMessage({ id: "client.details.addTag.placeholder" })}
                                value={field.value}
                                change={(e: { value?: string }) =>
                                    field.onChange((e as { value?: string })?.value ?? "")
                                }
                                error={!!errors.tagTitle}
                                htmlAttributes={{ maxlength: "20" }}
                            />
                            <ErrorMessage
                                errors={errors}
                                name="tagTitle"
                                render={({ message }) => (
                                    <FieldErrorMessage message={message} className="mt-1" />
                                )}
                            />
                        </div>
                    )}
                />
            </form>
        </Modal>
    );
}
