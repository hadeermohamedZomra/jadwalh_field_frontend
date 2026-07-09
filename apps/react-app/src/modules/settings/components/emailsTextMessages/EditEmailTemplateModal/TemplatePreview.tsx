import type { ReactNode } from "react";
import { applyPreviewValues, type EmailTemplateVariableGroup } from "../emailTemplateVariables";

export interface TemplatePreviewProps {
  subject: string;
  body: string;
  activeLang: "en" | "ar";
  variableGroups: EmailTemplateVariableGroup[];
}

/** Match international phone numbers so RTL preview can force LTR like the rest of the app. */
const PHONE_PATTERN =
  /(\+\d[\d\s().-]{6,}\d)/g;

function renderPreviewText(text: string, forceLtrPhones: boolean): ReactNode {
  if (!text) return "\u00A0";
  if (!forceLtrPhones) return text;

  const parts = text.split(PHONE_PATTERN);
  if (parts.length === 1) return text;

  return parts.map((part, index) => {
    if (index % 2 === 1) {
      return (
        <span
          key={`phone-${index}`}
          dir="ltr"
          className="inline-block ![direction:ltr] [unicode-bidi:plaintext]"
        >
          {part}
        </span>
      );
    }
    return part;
  });
}

export function TemplatePreview({
  subject,
  body,
  activeLang,
  variableGroups,
}: TemplatePreviewProps) {
  const previewSubject = applyPreviewValues(subject, variableGroups, activeLang);
  const previewBody = applyPreviewValues(body, variableGroups, activeLang);
  const isArabic = activeLang === "ar";

  return (
    <div
      dir={isArabic ? "rtl" : "ltr"}
      className={`email-template-preview flex min-h-[220px] flex-1 flex-col rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] p-4 ${
        isArabic ? "text-right" : "text-left"
      }`}
      style={
        isArabic
          ? { direction: "rtl", textAlign: "right" }
          : { direction: "ltr", textAlign: "left" }
      }
    >
      <p className="email-template-preview-subject m-0 break-words text-sm font-medium text-[#111827]">
        {renderPreviewText(previewSubject, isArabic)}
      </p>
      <div
        className="my-3 h-px w-full shrink-0 bg-[#E5E7EB]"
        aria-hidden
      />
      <div className="email-template-preview-body min-h-0 flex-1 overflow-y-auto whitespace-pre-wrap break-words text-sm leading-relaxed text-[#374151]">
        {renderPreviewText(previewBody, isArabic)}
      </div>
    </div>
  );
}
