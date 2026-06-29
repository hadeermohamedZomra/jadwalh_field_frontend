import type {
  EmailTemplatePayload,
  EmailTemplateType,
} from "@/services/email-templates-service";

export type EmailTemplateVariable =
  | "CURRENT_DATE"
  | "CLIENT_ACCOUNT_BALANCE"
  | "CLIENT_COMPANY_NAME"
  | "CLIENT_NAME"
  | "CLIENT_FIRST_NAME"
  | "CLIENT_LAST_NAME"
  | "CLIENT_TITLE"
  | "COMPANY_NAME"
  | "DEFAULT_EMAIL"
  | "COMPANY_PHONE"
  | "INVOICE_DEPOSIT_AMOUNT"
  | "INVOICE_DISCOUNT_AMOUNT"
  | "INVOICE_DUE_DATE"
  | "INVOICE_NUMBER"
  | "INVOICE_SUBJECT"
  | "INVOICE_TOTAL"
  | "INVOICE_TOTAL_AFTER_DEPOSITS"
  | "INVOICE_BALANCE"
  | "JOB_NUMBER"
  | "QUOTE_DEPOSIT_AMOUNT"
  | "QUOTE_JOB_TITLE"
  | "QUOTE_DISCOUNT_AMOUNT"
  | "QUOTE_ADDRESS"
  | "QUOTE_NUMBER"
  | "QUOTE_SENT_DATE"
  | "QUOTE_CONSUMER_FINANCING"
  | "QUOTE_TOTAL"
  | "QUOTE_DAYS_AGO_SENT"
  | "QUOTE_LABEL";

/** @deprecated Use EmailTemplateVariable */
export type InvoiceVariable = EmailTemplateVariable;

export interface EmailTemplateVariableItem {
  placeholder: EmailTemplateVariable;
  labelEn: string;
  labelAr: string;
  previewValueEn: string;
  previewValueAr: string;
}

export interface EmailTemplateVariableGroup {
  categoryEn: string;
  categoryAr: string;
  items: EmailTemplateVariableItem[];
}

export const INVOICE_VARIABLE_GROUPS: EmailTemplateVariableGroup[] = [
  {
    categoryEn: "General",
    categoryAr: "عام",
    items: [
      {
        placeholder: "CURRENT_DATE",
        labelEn: "Current Date",
        labelAr: "التاريخ الحالي",
        previewValueEn: "22 Jun 2026",
        previewValueAr: "٢٢ يونيو ٢٠٢٦",
      },
    ],
  },
  {
    categoryEn: "Client",
    categoryAr: "العميل",
    items: [
      {
        placeholder: "CLIENT_ACCOUNT_BALANCE",
        labelEn: "Account Balance",
        labelAr: "رصيد الحساب",
        previewValueEn: "$250.00",
        previewValueAr: "٤,٥٠٠ ريال",
      },
      {
        placeholder: "CLIENT_COMPANY_NAME",
        labelEn: "Company Name",
        labelAr: "اسم الشركة",
        previewValueEn: "Nile Tech Solutions",
        previewValueAr: "شركة النيل للحلول التقنية",
      },
      {
        placeholder: "CLIENT_NAME",
        labelEn: "Name",
        labelAr: "الاسم",
        previewValueEn: "Ahmed Hassan",
        previewValueAr: "أحمد محمود",
      },
      {
        placeholder: "CLIENT_FIRST_NAME",
        labelEn: "First Name",
        labelAr: "الاسم الأول",
        previewValueEn: "Ahmed",
        previewValueAr: "أحمد",
      },
      {
        placeholder: "CLIENT_LAST_NAME",
        labelEn: "Last Name",
        labelAr: "اسم العائلة",
        previewValueEn: "Hassan",
        previewValueAr: "محمود",
      },
      {
        placeholder: "CLIENT_TITLE",
        labelEn: "Title",
        labelAr: "المسمى الوظيفي",
        previewValueEn: "Mr.",
        previewValueAr: "السيد",
      },
    ],
  },
  {
    categoryEn: "Your Branding",
    categoryAr: "هويتك التجارية",
    items: [
      {
        placeholder: "COMPANY_NAME",
        labelEn: "Company Name",
        labelAr: "اسم الشركة",
        previewValueEn: "Al Masry Services Co.",
        previewValueAr: "شركة أوج للحلول الرقمية",
      },
      {
        placeholder: "DEFAULT_EMAIL",
        labelEn: "Contact Email",
        labelAr: "البريد الإلكتروني للتواصل",
        previewValueEn: "info@almasryservices.com",
        previewValueAr: "info@awj-digital.com",
      },
      {
        placeholder: "COMPANY_PHONE",
        labelEn: "Phone Number",
        labelAr: "رقم الهاتف",
        previewValueEn: "+20 100 123 4567",
        previewValueAr: "+٩٦٦ ٥٠ ١٢٣ ٤٥٦٧",
      },
    ],
  },
  {
    categoryEn: "Invoice",
    categoryAr: "الفاتورة",
    items: [
      {
        placeholder: "INVOICE_DEPOSIT_AMOUNT",
        labelEn: "Deposit Amount",
        labelAr: "مبلغ العربون / الدفعة المقدمة",
        previewValueEn: "$50.00",
        previewValueAr: "١,٥٠٠ ريال",
      },
      {
        placeholder: "INVOICE_DISCOUNT_AMOUNT",
        labelEn: "Discount Amount",
        labelAr: "مبلغ الخصم",
        previewValueEn: "$20.00",
        previewValueAr: "٥٠٠ ريال",
      },
      {
        placeholder: "INVOICE_DUE_DATE",
        labelEn: "Due Date",
        labelAr: "تاريخ الاستحقاق",
        previewValueEn: "30 Jun 2026",
        previewValueAr: "٣٠ يونيو ٢٠٢٦",
      },
      {
        placeholder: "INVOICE_NUMBER",
        labelEn: "Number",
        labelAr: "الرقم",
        previewValueEn: "INV-00123",
        previewValueAr: "#٩٨٧٦٥",
      },
      {
        placeholder: "INVOICE_SUBJECT",
        labelEn: "Subject",
        labelAr: "الموضوع",
        previewValueEn: "Monthly Cleaning Service",
        previewValueAr: "خدمة تنظيف شهرية",
      },
      {
        placeholder: "INVOICE_TOTAL",
        labelEn: "Total",
        labelAr: "الإجمالي",
        previewValueEn: "$500.00",
        previewValueAr: "٥,٠٠٠ ريال",
      },
      {
        placeholder: "INVOICE_TOTAL_AFTER_DEPOSITS",
        labelEn: "Total after deposits",
        labelAr: "الإجمالي بعد الخصومات / الدفعات المقدمة",
        previewValueEn: "$450.00",
        previewValueAr: "٤,٥٠٠ ريال",
      },
      {
        placeholder: "INVOICE_BALANCE",
        labelEn: "Balance",
        labelAr: "الرصيد المستحق",
        previewValueEn: "$430.00",
        previewValueAr: "٤,٠٠٠ ريال",
      },
    ],
  },
  {
    categoryEn: "Job",
    categoryAr: "العمل / الوظيفة",
    items: [
      {
        placeholder: "JOB_NUMBER",
        labelEn: "Number",
        labelAr: "الرقم",
        previewValueEn: "JOB-00456",
        previewValueAr: "#٩٨٧٦٥",
      },
    ],
  },
];

/** @deprecated Use INVOICE_VARIABLE_GROUPS */
export const VARIABLE_GROUPS = INVOICE_VARIABLE_GROUPS;

export const QUOTE_VARIABLE_GROUPS: EmailTemplateVariableGroup[] = [
  {
    categoryEn: "General",
    categoryAr: "عام",
    items: [
      {
        placeholder: "CURRENT_DATE",
        labelEn: "Current Date",
        labelAr: "التاريخ الحالي",
        previewValueEn: "June 28, 2026",
        previewValueAr: "٢٨ يونيو ٢٠٢٦",
      },
    ],
  },
  {
    categoryEn: "Client",
    categoryAr: "العميل",
    items: [
      {
        placeholder: "CLIENT_ACCOUNT_BALANCE",
        labelEn: "Account Balance",
        labelAr: "رصيد الحساب",
        previewValueEn: "$1,200.00",
        previewValueAr: "٤,٥٠٠ ريال",
      },
      {
        placeholder: "CLIENT_COMPANY_NAME",
        labelEn: "Company Name",
        labelAr: "اسم الشركة",
        previewValueEn: "Apex Digital Solutions",
        previewValueAr: "شركة أوج للحلول الرقمية",
      },
      {
        placeholder: "CLIENT_NAME",
        labelEn: "Name",
        labelAr: "الاسم",
        previewValueEn: "John Doe",
        previewValueAr: "أحمد محمود",
      },
      {
        placeholder: "CLIENT_FIRST_NAME",
        labelEn: "First Name",
        labelAr: "الاسم الأول",
        previewValueEn: "John",
        previewValueAr: "أحمد",
      },
      {
        placeholder: "CLIENT_LAST_NAME",
        labelEn: "Last Name",
        labelAr: "اسم العائلة",
        previewValueEn: "Doe",
        previewValueAr: "محمود",
      },
      {
        placeholder: "CLIENT_TITLE",
        labelEn: "Title",
        labelAr: "المسمى الوظيفي",
        previewValueEn: "Mr.",
        previewValueAr: "السيد",
      },
    ],
  },
  {
    categoryEn: "Your Branding",
    categoryAr: "هويتك التجارية",
    items: [
      {
        placeholder: "COMPANY_NAME",
        labelEn: "Company Name",
        labelAr: "اسم الشركة",
        previewValueEn: "Apex Digital Solutions",
        previewValueAr: "شركة أوج للحلول الرقمية",
      },
      {
        placeholder: "DEFAULT_EMAIL",
        labelEn: "Contact Email",
        labelAr: "البريد الإلكتروني للتواصل",
        previewValueEn: "support@apexdigital.com",
        previewValueAr: "info@awj-digital.com",
      },
      {
        placeholder: "COMPANY_PHONE",
        labelEn: "Phone Number",
        labelAr: "رقم الهاتف",
        previewValueEn: "+1 (555) 019-2834",
        previewValueAr: "+٩٦٦ ٥٠ ١٢٣ ٤٥٦٧",
      },
    ],
  },
  {
    categoryEn: "Quote",
    categoryAr: "عرض السعر",
    items: [
      {
        placeholder: "QUOTE_DEPOSIT_AMOUNT",
        labelEn: "Deposit Amount",
        labelAr: "مبلغ الدفعة المقدمة",
        previewValueEn: "$300.00",
        previewValueAr: "١,٥٠٠ ريال",
      },
      {
        placeholder: "QUOTE_JOB_TITLE",
        labelEn: "Job Title",
        labelAr: "المسمى الوظيفي للعمل",
        previewValueEn: "E-commerce Website Development",
        previewValueAr: "تصميم وتطوير متجر إلكتروني",
      },
      {
        placeholder: "QUOTE_DISCOUNT_AMOUNT",
        labelEn: "Discount Amount",
        labelAr: "قيمة الخصم",
        previewValueEn: "$100.00",
        previewValueAr: "٥٠٠ ريال",
      },
      {
        placeholder: "QUOTE_ADDRESS",
        labelEn: "Address",
        labelAr: "العنوان",
        previewValueEn: "123 Main Street, New York, NY",
        previewValueAr: "شارع العليا، الرياض، السعودية",
      },
      {
        placeholder: "QUOTE_NUMBER",
        labelEn: "Number",
        labelAr: "الرقم",
        previewValueEn: "#98765",
        previewValueAr: "#٩٨٧٦٥",
      },
      {
        placeholder: "QUOTE_SENT_DATE",
        labelEn: "Sent Date",
        labelAr: "تاريخ الإرسال",
        previewValueEn: "June 25, 2026",
        previewValueAr: "٢٥ يونيو ٢٠٢٦",
      },
      {
        placeholder: "QUOTE_CONSUMER_FINANCING",
        labelEn: "Consumer Financing",
        labelAr: "تمويل المستهلك",
        previewValueEn: "Financing available: Up to 12 months 0% APR",
        previewValueAr: "متاح خيار التقسيط حتى ١٢ شهرًا بدون فوائد",
      },
      {
        placeholder: "QUOTE_TOTAL",
        labelEn: "Total",
        labelAr: "الإجمالي",
        previewValueEn: "$1,500.00",
        previewValueAr: "٥,٠٠٠ ريال",
      },
      {
        placeholder: "QUOTE_DAYS_AGO_SENT",
        labelEn: "Days ago quote was sent",
        labelAr: "عدد الأيام منذ إرسال عرض السعر",
        previewValueEn: "3 days ago",
        previewValueAr: "٣ أيام",
      },
      {
        placeholder: "QUOTE_LABEL",
        labelEn: "Quote label",
        labelAr: "تسمية عرض السعر",
        previewValueEn: "Digital Store Proposal",
        previewValueAr: "مقترح مشروع المتجر الرقمي",
      },
    ],
  },
];

export const DEFAULT_INVOICE_TEMPLATE_EN = {
  subject: "Invoice from {{COMPANY_NAME}} - {{INVOICE_SUBJECT}}",
  body: `Hi {{CLIENT_NAME}},

Thank you for your recent business with us.

The invoice total is {{INVOICE_TOTAL}}, with {{INVOICE_BALANCE}} to be paid by {{INVOICE_DUE_DATE}}.

If you have any questions or concerns regarding this invoice, please don't hesitate to get in touch with us at {{DEFAULT_EMAIL}}.

Sincerely,
{{COMPANY_NAME}}`,
};

export const DEFAULT_INVOICE_TEMPLATE_AR = {
  subject: "فاتورة من {{COMPANY_NAME}} - {{INVOICE_SUBJECT}}",
  body: `عزيزي/عزيزتي {{CLIENT_NAME}}،

شكرًا لتعاملك معنا.

إجمالي الفاتورة هو {{INVOICE_TOTAL}}، والمبلغ المستحق السداد هو {{INVOICE_BALANCE}} بحلول تاريخ {{INVOICE_DUE_DATE}}.

إذا كان لديك أي استفسار أو ملاحظة بخصوص هذه الفاتورة، لا تتردد في التواصل معنا على {{DEFAULT_EMAIL}}.

مع تحياتنا،
{{COMPANY_NAME}}`,
};

export const DEFAULT_EMAIL_TEMPLATE: EmailTemplatePayload = {
  subject_en: DEFAULT_INVOICE_TEMPLATE_EN.subject,
  subject_ar: DEFAULT_INVOICE_TEMPLATE_AR.subject,
  body_en: DEFAULT_INVOICE_TEMPLATE_EN.body,
  body_ar: DEFAULT_INVOICE_TEMPLATE_AR.body,
};

export const DEFAULT_QUOTE_TEMPLATE_EN = {
  subject: "Quote from {{COMPANY_NAME}} - {{CURRENT_DATE}}",
  body: `Hi {{CLIENT_NAME}},

Thank you for asking us to quote on your project.

The quote total is {{QUOTE_TOTAL}} as of {{QUOTE_SENT_DATE}}. {{QUOTE_CONSUMER_FINANCING}}

If you have any questions or concerns regarding this quote, please don't hesitate to get in touch with us at {{DEFAULT_EMAIL}}.`,
};

export const DEFAULT_QUOTE_TEMPLATE_AR = {
  subject: "عرض سعر من {{COMPANY_NAME}} - {{CURRENT_DATE}}",
  body: `مرحبًا {{CLIENT_NAME}}،

شكرًا لطلبك الحصول على عرض سعر لمشروعك.

إجمالي عرض السعر هو {{QUOTE_TOTAL}} بتاريخ {{QUOTE_SENT_DATE}}. {{QUOTE_CONSUMER_FINANCING}}

إذا كان لديك أي أسئلة أو استفسارات بشأن عرض السعر هذا، فلا تتردد في التواصل معنا عبر {{DEFAULT_EMAIL}}.`,
};

export const DEFAULT_QUOTE_TEMPLATE: EmailTemplatePayload = {
  subject_en: DEFAULT_QUOTE_TEMPLATE_EN.subject,
  subject_ar: DEFAULT_QUOTE_TEMPLATE_AR.subject,
  body_en: DEFAULT_QUOTE_TEMPLATE_EN.body,
  body_ar: DEFAULT_QUOTE_TEMPLATE_AR.body,
};

export const DEFAULT_QUOTE_APPROVAL_TEMPLATE_EN = {
  subject: "Thank you for approving quote {{QUOTE_NUMBER}}",
  body: `Hi {{CLIENT_NAME}},

We've received your approval of quote {{QUOTE_NUMBER}}. Thank you for choosing us—we'll be in touch soon with next steps.

Please find a signed copy of the approved quote below.

If you have any questions or concerns, please don't hesitate to get in touch with us at {{DEFAULT_EMAIL}}.

We appreciate your business.

Sincerely,
{{COMPANY_NAME}}`,
};

export const DEFAULT_QUOTE_APPROVAL_TEMPLATE_AR = {
  subject: "شكرًا لك على الموافقة على عرض السعر {{QUOTE_NUMBER}}",
  body: `مرحبًا {{CLIENT_NAME}}،

لقد تلقينا موافقتك على عرض السعر {{QUOTE_NUMBER}}. شكرًا لاختيارك لنا—سنتواصل معك قريبًا بخصوص الخطوات التالية.

تجد أدناه نسخة موقعة من عرض السعر المعتمد.

إذا كان لديك أي أسئلة أو استفسارات، فلا تتردد في التواصل معنا عبر {{DEFAULT_EMAIL}}.

نحن نقدر تعاملك معنا.

مع خالص التحية،
{{COMPANY_NAME}}`,
};

export const DEFAULT_QUOTE_APPROVAL_TEMPLATE: EmailTemplatePayload = {
  subject_en: DEFAULT_QUOTE_APPROVAL_TEMPLATE_EN.subject,
  subject_ar: DEFAULT_QUOTE_APPROVAL_TEMPLATE_AR.subject,
  body_en: DEFAULT_QUOTE_APPROVAL_TEMPLATE_EN.body,
  body_ar: DEFAULT_QUOTE_APPROVAL_TEMPLATE_AR.body,
};

export interface EmailTemplateConfig {
  titleKey: string;
  variableGroups: EmailTemplateVariableGroup[];
  defaults: EmailTemplatePayload;
}

export const EMAIL_TEMPLATE_CONFIG: Record<
  EmailTemplateType,
  EmailTemplateConfig
> = {
  "new-invoice": {
    titleKey: "settings.emailsTextMessages.editNewInvoiceTemplateTitle",
    variableGroups: INVOICE_VARIABLE_GROUPS,
    defaults: DEFAULT_EMAIL_TEMPLATE,
  },
  "new-quote": {
    titleKey: "settings.emailsTextMessages.editNewQuoteTemplateTitle",
    variableGroups: QUOTE_VARIABLE_GROUPS,
    defaults: DEFAULT_QUOTE_TEMPLATE,
  },
  "quote-approval": {
    titleKey: "settings.emailsTextMessages.editQuoteApprovalTemplateTitle",
    variableGroups: QUOTE_VARIABLE_GROUPS,
    defaults: DEFAULT_QUOTE_APPROVAL_TEMPLATE,
  },
};

function buildPreviewValueMap(
  groups: EmailTemplateVariableGroup[],
  lang: "en" | "ar",
): Map<string, string> {
  return new Map(
    groups.flatMap((group) =>
      group.items.map((item) => [
        item.placeholder,
        lang === "ar" ? item.previewValueAr : item.previewValueEn,
      ] as const),
    ),
  );
}

export function applyPreviewValues(
  text: string,
  groups: EmailTemplateVariableGroup[],
  lang: "en" | "ar",
): string {
  const previewMap = buildPreviewValueMap(groups, lang);
  return text.replace(/\{\{([A-Z0-9_]+)\}\}/g, (match, key: string) => {
    return previewMap.get(key) ?? match;
  });
}

export function wrapPlaceholder(placeholder: EmailTemplateVariable | string): string {
  return `{{${placeholder}}}`;
}
