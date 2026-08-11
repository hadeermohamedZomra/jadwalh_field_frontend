import type { AddMemberFormData, DaySchedule } from "../../../types";
import type { IntlShape } from "react-intl";
import {
  buildCustomFieldsJsonPayload,
  type CustomFieldRenderDefinition,
  type CustomFieldsFormMap,
} from "@/modules/customFields/form/customFieldFormValues";

export const MAX_PHOTO_SIZE = 2 * 1024 * 1024; // 2MB
export const MAX_ADDRESS_LENGTH = 100;

export function toPlusCode(raw: string): string {
    if (!raw) return "+1";
    return raw.startsWith("+") ? raw : `+${raw}`;
}

export function splitName(fullName: string) {
    const parts = fullName.trim().split(/\s+/);
    return {
        first_name: parts[0] ?? "",
        last_name: parts.slice(1).join(" ") || (parts[0] ?? ""),
    };
}

interface CustomFieldDtoOptions {
    customFieldDefinitions?: CustomFieldRenderDefinition[];
    customFieldValues?: CustomFieldsFormMap;
}

function buildCustomFieldsDto(
    options: CustomFieldDtoOptions | undefined,
): unknown[] {
    return buildCustomFieldsJsonPayload(
        options?.customFieldDefinitions ?? [],
        options?.customFieldValues,
    );
}

export function buildAddDto(
    data: AddMemberFormData,
    options?: CustomFieldDtoOptions,
) {
    const { first_name, last_name } = splitName(data.first_name + " " + data.last_name);
    return {
        first_name,
        last_name,
        email: data.email,
        phone_country_code: data.phone_code,
        phone_national_number: data.phone_number,
        role: data.permission_level,
        street_1: data.street_1,
        city: data.city,
        province: data.province,
        short_address: data.short_address,
        image: data.image ?? undefined,
        survey: data.surveys_opt_in ? 1 : 0,
        reassign_incomplete_invoice_reminders: data.reassign_invoice_reminders ? 1 : 0,
        invitation_language: data.invitation_language,
        custom_fields: buildCustomFieldsDto(options),
    };
}

export function buildEditDto(
    data: AddMemberFormData,
    isPhotoRemoved: boolean,
    options?: CustomFieldDtoOptions,
) {
    return {
        first_name: data.first_name,
        last_name: data.last_name,
        email: data.email,
        phone_country_code: data.phone_code,
        phone_national_number: data.phone_number,
        role: data.permission_level,
        street_1: data.street_1,
        city: data.city,
        province: data.province,
        short_address: data.short_address,
        image: data.image ?? undefined,
        remove_image: isPhotoRemoved,
        survey: data.surveys_opt_in ? 1 : 0,
        reassign_incomplete_invoice_reminders: data.reassign_invoice_reminders ? 1 : 0,
        invitation_language: data.invitation_language,
        custom_fields: buildCustomFieldsDto(options),
    };
}

export function formatScheduleDisplay(
    day: DaySchedule | undefined,
    intl: IntlShape,
): string {
    if (!day || !day.is_open)
        return intl.formatMessage({ id: "addMember.unavailable" });
    if (day.start && day.end) return `${day.start} \u2013 ${day.end}`;
    return intl.formatMessage({ id: "addMember.unavailable" });
}

export function syncfusionChangeHandler(
    onChange: (value: string) => void,
): (e: { value?: string }) => void {
    return (e) => onChange(e?.value ?? "");
}

export function maxLengthChangeHandler(
    onChange: (value: string) => void,
    maxLength: number,
): (e: { value?: string }) => void {
    return (e) => {
        const val = e?.value ?? "";
        if (val.length <= maxLength) onChange(val);
    };
}
