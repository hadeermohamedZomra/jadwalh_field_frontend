import { useRef } from "react";
import { useIntl } from "react-intl";
import { useFormContext } from "react-hook-form";
import { FormLabel, FieldErrorMessage } from "@jadwalh-field/ui";
import { MAX_PHOTO_SIZE } from "../utils/form";
import type { AddMemberFormData } from "../../../types";

interface PhotoUploaderProps {
    photoPreview: string | null;
    photoError: string | null;
    onPhotoChange: (file: File, previewUrl: string) => void;
    onPhotoRemove: () => void;
    onPhotoError: (error: string) => void;
}

export function PhotoUploader({
    photoPreview,
    photoError,
    onPhotoChange,
    onPhotoRemove,
    onPhotoError,
}: PhotoUploaderProps) {
    const { formatMessage } = useIntl();
    const {
        register,
        setValue,
        clearErrors,
        formState: { errors },
    } = useFormContext<AddMemberFormData>();
    const fileInputRef = useRef<HTMLInputElement>(null);

    // Register the field so setError/clearErrors work reliably with handleSubmit.
    register("image");

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        if (file.size > MAX_PHOTO_SIZE) {
            onPhotoError(formatMessage({ id: "addMember.photoExceeded" }));
            return;
        }

        clearErrors("image");
        setValue("image", file, { shouldDirty: true });
        const reader = new FileReader();
        reader.onload = (ev) =>
            onPhotoChange(file, ev.target?.result as string);
        reader.readAsDataURL(file);
    };

    const handleRemove = () => {
        clearErrors("image");
        setValue("image", null, { shouldDirty: true });
        if (fileInputRef.current) fileInputRef.current.value = "";
        onPhotoRemove();
    };

    return (
        <div>
            <FormLabel>
                {formatMessage({ id: "addMember.photo" })}
            </FormLabel>
            <div className="flex items-center gap-4 mt-1">
                <div className="w-16 h-16 rounded-full bg-[#E5E7EB] flex items-center justify-center overflow-hidden shrink-0">
                    {photoPreview ? (
                        <img
                            src={photoPreview}
                            alt="avatar"
                            className="w-full h-full object-cover"
                        />
                    ) : (
                        <svg
                            width="32"
                            height="32"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="#9CA3AF"
                            strokeWidth="1.5"
                        >
                            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                            <circle cx="12" cy="7" r="4" />
                        </svg>
                    )}
                </div>
                <div className="flex flex-col gap-1">
                    <div className="flex gap-2">
                        <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="inline-flex h-[38px] items-center rounded-lg border border-[#D1D5DB] bg-white px-3 text-sm font-medium text-[#060606] transition-colors hover:bg-[#F9FAFB] cursor-pointer"
                        >
                            {formatMessage({ id: "addMember.uploadPhoto" })}
                        </button>
                        {photoPreview && (
                            <button
                                type="button"
                                onClick={handleRemove}
                                className="text-sm text-[#EF4444] underline cursor-pointer bg-transparent border-none p-0"
                            >
                                {formatMessage({
                                    id: "addMember.removePhoto",
                                })}
                            </button>
                        )}
                    </div>
                    <p className="text-xs text-[#6B7280]">
                        {formatMessage({ id: "addMember.photoMaxSize" })}
                    </p>
                    {(errors.image?.message || photoError) && (
                        <FieldErrorMessage
                            message={(errors.image?.message as string) ?? photoError!}
                            className="mt-0"
                        />
                    )}
                </div>
                <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleChange}
                />
            </div>
        </div>
    );
}
