export type InvoiceVariable =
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
  | "JOB_NUMBER";

export interface EmailTemplateVariableItem {
  placeholder: InvoiceVariable;
  labelEn: string;
  labelAr: string;
  previewValue: string;
}

export interface EmailTemplateVariableGroup {
  categoryEn: string;
  categoryAr: string;
  items: EmailTemplateVariableItem[];
}

export const VARIABLE_GROUPS: EmailTemplateVariableGroup[] = [
  {
    categoryEn: "General",
    categoryAr: "عام",
    items: [
      {
        placeholder: "CURRENT_DATE",
        labelEn: "Current Date",
        labelAr: "التاريخ الحالي",
        previewValue: "22 Jun 2026",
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
        previewValue: "$250.00",
      },
      {
        placeholder: "CLIENT_COMPANY_NAME",
        labelEn: "Company Name",
        labelAr: "اسم شركة العميل",
        previewValue: "Nile Tech Solutions",
      },
      {
        placeholder: "CLIENT_NAME",
        labelEn: "Name",
        labelAr: "اسم العميل",
        previewValue: "Ahmed Hassan",
      },
      {
        placeholder: "CLIENT_FIRST_NAME",
        labelEn: "First Name",
        labelAr: "الاسم الأول",
        previewValue: "Ahmed",
      },
      {
        placeholder: "CLIENT_LAST_NAME",
        labelEn: "Last Name",
        labelAr: "اسم العائلة",
        previewValue: "Hassan",
      },
      {
        placeholder: "CLIENT_TITLE",
        labelEn: "Title",
        labelAr: "اللقب",
        previewValue: "Mr.",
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
        labelAr: "اسم شركتك",
        previewValue: "Al Masry Services Co.",
      },
      {
        placeholder: "DEFAULT_EMAIL",
        labelEn: "Contact Email",
        labelAr: "البريد الإلكتروني",
        previewValue: "info@almasryservices.com",
      },
      {
        placeholder: "COMPANY_PHONE",
        labelEn: "Phone Number",
        labelAr: "رقم الهاتف",
        previewValue: "+20 100 123 4567",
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
        labelAr: "مبلغ العربون",
        previewValue: "$50.00",
      },
      {
        placeholder: "INVOICE_DISCOUNT_AMOUNT",
        labelEn: "Discount Amount",
        labelAr: "مبلغ الخصم",
        previewValue: "$20.00",
      },
      {
        placeholder: "INVOICE_DUE_DATE",
        labelEn: "Due Date",
        labelAr: "تاريخ الاستحقاق",
        previewValue: "30 Jun 2026",
      },
      {
        placeholder: "INVOICE_NUMBER",
        labelEn: "Number",
        labelAr: "رقم الفاتورة",
        previewValue: "INV-00123",
      },
      {
        placeholder: "INVOICE_SUBJECT",
        labelEn: "Subject",
        labelAr: "موضوع الفاتورة",
        previewValue: "Monthly Cleaning Service",
      },
      {
        placeholder: "INVOICE_TOTAL",
        labelEn: "Total",
        labelAr: "إجمالي الفاتورة",
        previewValue: "$500.00",
      },
      {
        placeholder: "INVOICE_TOTAL_AFTER_DEPOSITS",
        labelEn: "Total after deposits",
        labelAr: "الإجمالي بعد العربون",
        previewValue: "$450.00",
      },
      {
        placeholder: "INVOICE_BALANCE",
        labelEn: "Balance",
        labelAr: "المبلغ المستحق",
        previewValue: "$430.00",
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
        labelAr: "رقم المهمة",
        previewValue: "JOB-00456",
      },
    ],
  },
];

export const DEFAULT_TEMPLATE_EN = {
  subject: "Invoice from {{COMPANY_NAME}} - {{INVOICE_SUBJECT}}",
  body: `Hi {{CLIENT_NAME}},

Thank you for your recent business with us.

The invoice total is {{INVOICE_TOTAL}}, with {{INVOICE_BALANCE}} to be paid by {{INVOICE_DUE_DATE}}.

If you have any questions or concerns regarding this invoice, please don't hesitate to get in touch with us at {{DEFAULT_EMAIL}}.

Sincerely,
{{COMPANY_NAME}}`,
};

export const DEFAULT_TEMPLATE_AR = {
  subject: "فاتورة من {{COMPANY_NAME}} - {{INVOICE_SUBJECT}}",
  body: `عزيزي/عزيزتي {{CLIENT_NAME}}،

شكرًا لتعاملك معنا.

إجمالي الفاتورة هو {{INVOICE_TOTAL}}، والمبلغ المستحق السداد هو {{INVOICE_BALANCE}} بحلول تاريخ {{INVOICE_DUE_DATE}}.

إذا كان لديك أي استفسار أو ملاحظة بخصوص هذه الفاتورة، لا تتردد في التواصل معنا على {{DEFAULT_EMAIL}}.

مع تحياتنا،
{{COMPANY_NAME}}`,
};

export const DEFAULT_EMAIL_TEMPLATE = {
  subject_en: DEFAULT_TEMPLATE_EN.subject,
  subject_ar: DEFAULT_TEMPLATE_AR.subject,
  body_en: DEFAULT_TEMPLATE_EN.body,
  body_ar: DEFAULT_TEMPLATE_AR.body,
};

const PREVIEW_VALUE_BY_PLACEHOLDER = new Map<string, string>(
  VARIABLE_GROUPS.flatMap((group) =>
    group.items.map((item) => [
      item.placeholder,
      item.previewValue,
    ] as const),
  ),
);

export function applyPreviewValues(text: string): string {
  return text.replace(/\{\{([A-Z0-9_]+)\}\}/g, (match, key: string) => {
    return PREVIEW_VALUE_BY_PLACEHOLDER.get(key) ?? match;
  });
}

export function wrapPlaceholder(placeholder: InvoiceVariable): string {
  return `{{${placeholder}}}`;
}
