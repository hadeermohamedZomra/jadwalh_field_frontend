/**
 * Shared TypeScript types for API responses
 */

export interface ApiResponse<T = any> {
    data: T;
    message?: string;
    success?: boolean;
}

export interface PaginatedResponse<T> {
    data: T[];
    meta: {
        current_page: number;
        last_page: number;
        limit: number;
        total: number;
    };
}

/** Nested address in service request API response */
export interface ServiceRequestAddressApi {
    id: number;
    city: string;
    province: string;
    street: string;
}

/** Nested client in service request API response */
export interface ServiceRequestClientApi {
    id: number;
    name: string;
    email: string;
    /** When `0`, `title_value` is omitted from the display name. */
    title_key?: number | null;
    title_value?: string | null;
    first_name?: string | null;
    last_name?: string | null;
    company_name?: string | null;
    status_key?: number;
    status_value?: string;
}

/** API item for GET {{url}}/:tenant/client/service-requests */
export interface ServiceRequestApi {
    id: number;
    status: string;
    status_value: string;
    /** When present, preferred over parsing `status_value` for `service_request_status_enum`. */
    status_key?: number;
    /** Present on some API versions; list mapper falls back to `request_name`. */
    title?: string;
    request_name?: string;
    /** Job list rows: display number e.g. `"#555"`. */
    number?: string | null;
    created_at: string;
    address?: ServiceRequestAddressApi;
    client?: ServiceRequestClientApi;
}

export type ServiceRequestsListResponse = PaginatedResponse<ServiceRequestApi>;

/** API response from GET {{url}}/:tenant/client/service-requests/view/:id */
export interface ServiceRequestViewApi {
    id: number;
    title: string;
    request_id: string;
    status_key: number;
    /** Localized label or numeric id depending on API version. */
    status_value: string | number;
    /** Optional slug / secondary label when `status_value` is numeric. */
    status?: string;
    overview_details: string;
    created_at: string;
    /** Show endpoint may send ids only; nested `client` / `address` optional. */
    client_id?: number;
    address_id?: number;
    /** Alias some APIs use instead of `address_id`. */
    property_id?: number;
    has_assessment: boolean;
    client?: {
        id: number;
        name: string;
        email: string;
        company_name: string | null;
        /** When `0`, `title_value` is omitted from the display name. */
        title_key?: number | null;
        title_value?: string | null;
        first_name?: string | null;
        last_name?: string | null;
        image_url?: string | null;
        status_key?: number;
        status_value?: string;
    };
    address?: {
        id: number;
        title: string;
        street: string;
        city: string;
        province: string;
        short_address: string | null;
    };
    attachments?: Array<{
        id: number;
        url: string;
        name: string;
        type?: string;
        size?: string | number;
    }>;
    /** Some show payloads put assignees here instead of nested under assessments. */
    user_ids?: (number | string)[];
    assessments: {
        instructions: string | null;
        start_date: string | null;
        start_time: string | null;
        end_date: string | null;
        end_time: string | null;
        is_schedule_later: boolean;
        is_any_time: boolean;
        /** Full user objects or numeric ids (when API sends `users`). */
        users?: (number | User)[];
        /** Id-only assignees (when API omits `users`); e.g. `["1"]` or `[1]`. */
        user_ids?: (number | string)[];
        is_send_email_for_users: boolean;
        reminder_key?: number;
        /** Alias used by some APIs instead of `reminder_key`. */
        reminder?: number;
        reminder_value: string;
    } | null;
    notes: NoteApi[];
    products: unknown[];
    is_assessment_completed: boolean;
}

export interface ValidationError {
    [field: string]: string[];
}

export interface ApiError {
    message: string;
    errors?: ValidationError;
    status?: number;
}

// User types (profile from auth/me may include first_name, last_name)
export interface User {
    id: number;
    name: string;
    email: string;
    first_name?: string;
    last_name?: string;
    created_at?: string;
    updated_at?: string;
    image_url?: string | null;
}

export interface CreateUserDto {
    name: string;
    email: string;
    password?: string;
}

export interface UpdateUserDto {
    name?: string;
    email?: string;
}

// Auth types (OTP-based + Google, mirroring main app)
export interface LoginDto {
    email: string;
    password: string;
}

export interface RegisterDto {
    name: string;
    email: string;
    password: string;
}

export interface AuthResponse {
    user: User;
    token: string;
}

// Sign in / send OTP (email only or with name for register)
export interface SignInInputs {
    phone?: string;
    email?: string;
    first_name?: string;
    last_name?: string;
}

/** Payload for {{url}}/:connection/client/signup */
export interface SignupPayload {
    first_name: string;
    last_name: string;
    phone_country_code: string;
    phone_national_number: string;
    email: string;
}

/** Payload for POST {{url}}/:tenant/client/users/accept-invitation */
export interface AcceptInvitationPayload {
    first_name: string;
    last_name: string;
    phone_country_code: string;
    phone_national_number: string;
    email: string;
    token: string;
}

export interface VerifyOtpInputs {
    phone?: string;
    email?: string;
    otp: string;
}

export interface GoogleLoginInputs {
    email: string;
    google_id: string;
}

/** Same field names as SignupPayload for first_name, last_name, email, phone. */
export interface GoogleAuthInputs {
    first_name: string;
    last_name: string;
    email: string;
    google_id: string;
    phone_country_code?: string;
    phone_national_number?: string;
}

// Registration step update payloads (PUT after initial POST)
export interface BusinessInfoData {
    company_name: string;
    industry_id: number;
    website?: string;
}

export interface CompanySizeData {
    company_size: string;
    years_in_business: string;
}

export interface GoalsData {
    primary_goal: string;
}

export interface FocusAreasData {
    focus_areas: string[];
}

export interface ReferralData {
    referral_source: string;
}

/** Payload for POST {{url}}/:tenant/client/business-profile (all steps after verify OTP) */
export interface BusinessProfilePayload {
    industry_key: string;
    company_name: string;
    website_url: string;
    employee_count: number;
    business_years: number;
    onboarding_goal: number;
    onboarding_focus_areas: number[];
    acquisition_source: number;
}

export interface Industry {
    id: number;
    name: string;
    code?: string;
    sort_order?: number;
    is_active?: number;
    /** Optional display label (e.g. localized); use for step 4 title when present */
    label?: string;
}

/** Country from system/client/countries (for phone code dropdown, same pattern as industries). */
export interface Country {
    id: number;
    name: string;
    /** Phone dial code e.g. "966" or "+966" */
    phone_code: string;
    /** ISO 3166-1 alpha-2 e.g. "SA" */
    code_alpha_2?: string;
    /** Optional display label e.g. "+966" */
    country_phone_code_label?: string;
}

/** API response from GET company details (nested structure) */
/** Optional tax line items returned/saved with company profile (when API supports them). */
export interface CompanyTaxRatePayload {
    id?: number;
    name: string;
    rate_percent: string;
    internal_description: string;
    is_default: boolean;
}

/** Tax group on company profile (when API supports it). */
export interface CompanyTaxGroupPayload {
    id?: number;
    name: string;
    internal_description: string;
    is_default?: boolean;
    /** Zero-based indices into the `tax_rates` array for this request. */
    member_indices?: number[];
    tax_rate_ids?: number[];
}

/**
 * Compact tax payload for `member/settings/update` (no full tax_rates / tax_groups arrays).
 */
export interface CompanyProfileTaxSummaryPayload {
    tax_id_name: string;
    tax_id: string;
    default_tax_id: number | null;
}

export interface CompanyDetailsTaxListItemApi {
    id?: number;
    name?: string;
    description?: string;
    internal_description?: string;
    is_default?: boolean;
    is_group?: boolean;
    member_tax_ids?: number[];
    tax_rate_ids?: number[];
    rate?: number | string;
    rate_percent?: string;
}

/** GET `data.taxes` — VAT id/name, default ids, and mixed rate/group `list`. */
export interface CompanyDetailsTaxesApiBlock {
    tax_id?: string;
    tax_name?: string;
    tax_id_name?: string;
    default_tax_id?: number | string | null;
    /** @deprecated Prefer `is_default` on each `list` item. */
    default_single_tax?: number | string | null;
    /** @deprecated Prefer `is_default` on each `list` item. */
    default_group_tax?: number | string | null;
    /** Single item or array of single taxes (`is_group: false`) and tax groups (`is_group: true`). */
    list?: CompanyDetailsTaxListItemApi[] | CompanyDetailsTaxListItemApi;
}

/** Finance account item from GET company details or dedicated finance-accounts endpoints. */
export interface FinanceAccountApi {
    id: number;
    title_en: string;
    title_ar: string;
    account_type: "bank" | "cash";
    is_system?: boolean | number;
}

/** Finance account item from the /settings/accounts endpoint. */
export interface AccountApiResponse {
    id: number;
    name_en: string;
    name_ar: string;
    type: number;
    is_system_defined: boolean;
}

export interface AccountCreatePayload {
    name_en: string;
    name_ar: string;
    type: number;
}

export interface AccountUpdatePayload {
    name_en: string;
    name_ar: string;
    type?: number;
}

export interface CompanyDetailsApiResponse {
    company_profile: {
        name_en: string;
        name_ar?: string;
        phone_country_code: string;
        phone_national_number: string;
        email: string;
        cr_number?: string;
        tax_id?: string;
        tax_id_name?: string;
        tax_rates?: CompanyTaxRatePayload[];
        tax_groups?: CompanyTaxGroupPayload[];
        address_title_en: string;
        address_title_ar?: string;
        street_en: string;
        street_ar?: string;
        city_en: string;
        city_ar?: string;
        province_en: string;
        province_ar?: string;
        short_address: string;
        vat_number?: string;
        is_short_address_verified?: number | boolean;
    };
    /** Optional compact tax summary (legacy / alternate API). */
    tax?: CompanyProfileTaxSummaryPayload;
    /** New API: taxes with `list` of rates and groups. */
    taxes?: CompanyDetailsTaxesApiBlock;
    /** Finance accounts from the API (when backend returns them). */
    finance_accounts?: FinanceAccountApi[];
    regional_settings: {
        country: string;
        timezone: string;
        date_format: string;
        time_format: string;
        first_day_of_week: string;
    };
}

/** Flat form data (for form state and submit payload) */
export interface CompanyFormData {
    company_profile: {
        name_en: string;
        name_ar: string;
        phone_country_code: string;
        phone_national_number: string;
        email: string;
        cr_number: string;
        /** Legacy top-level fields when not using root `tax`. */
        tax_id?: string;
        tax_id_name?: string;
        /** Omitted when tax lines are maintained via dedicated tax CRUD endpoints. */
        tax_rates?: CompanyTaxRatePayload[];
        tax_groups?: CompanyTaxGroupPayload[];
        address_title_en: string;
        address_title_ar: string;
        street_en: string;
        street_ar: string;
        city_en: string;
        city_ar: string;
        province_en: string;
        province_ar: string;
        short_address: string;
        vat_number: string;
        is_short_address_verified?: number | boolean;
    };
    /** Compact tax summary — sibling of `company_profile` on company update PUT. */
    tax?: CompanyProfileTaxSummaryPayload;
    regional_settings: {
        country: string;
        timezone: string;
        date_format: string;
        time_format: string;
        first_day_of_week: string;
    };
}

/** PUT .../member/settings/business-profile/essential */
export interface BusinessProfileEssentialPayload {
    about: string;
    policies: string;
    services: string;
}

/** PUT .../member/settings/business-profile/brand (JSON or multipart when `logo` is set) */
export interface BusinessProfileBrandPayload {
    primary_color: string;
    accent_color: string;
    /** When set, the request is sent as multipart with field name `logo` */
    logo?: File;
    /** 1 when the user removed an existing server logo; 0 otherwise */
    remove_logo: 0 | 1;
}

export interface BusinessProfileApiResponse {
    essential_info: {
        about: string;
        privacy_policy: string;
        terms_of_service: string;
    };
    brand_assets: {
        primary_color: string;
        accent_color: string;
        /** URL string, or object shape returned by the API (see business profile). */
        logo:
            | string
            | { url: string; name?: string; size?: string | number }
            | null;
    };
    social_networks: {
        facebook_url: string;
        instagram_url: string;
        linkedin_url: string;
        x_url: string;
        google_url: string;
        youtube_url: string;
    };
}
/** PUT .../member/settings/business-profile/social */
export interface BusinessProfileSocialPayload {
    facebook_url: string;
    instagram_url: string;
    linkedin_url: string;
    x_url: string;
    google_url: string;
    youtube_url: string;
}

export interface BusinessHours {
    sunday: { is_open: number; start: string | null; end: string | null };
    monday: { is_open: number; start: string | null; end: string | null };
    tuesday: { is_open: number; start: string | null; end: string | null };
    wednesday: { is_open: number; start: string | null; end: string | null };
    thursday: { is_open: number; start: string | null; end: string | null };
    friday: { is_open: number; start: string | null; end: string | null };
    saturday: { is_open: number; start: string | null; end: string | null };
}

// Team management types
export interface TeamMember {
    id: number;
    first_name: string;
    last_name: string;
    full_name: string;
    email: string;
    phone_country_code: string;
    phone_national_number: string;
    image_url: string | null;
    role_key: number;
    role_value: string;
    status_key: number;
    status_value: string;
    street_1: string;
    city: string;
    province: string;
    short_address: string | null;
    invitation_language_key: number;
    invitation_language_value: string;
    survey: number;
    reassign_incomplete_invoice_reminders: number;
    schedules: ApiScheduleDay[];
    custom_fields?: unknown[];
}

export interface User {
    id: number;
    name: string;
}

export interface AddTeamMemberDto {
    first_name: string;
    last_name: string;
    email: string;
    phone_country_code: string;
    phone_national_number: string;
    role: string;
    street_1: string;
    city: string;
    province: string;
    short_address: string;
    image?: File;
    survey: number;
    reassign_incomplete_invoice_reminders: number;
    invitation_language: string;
    custom_fields?: CustomFieldJsonDtoRow[];
}

export interface EditTeamMemberDto {
    first_name: string;
    last_name: string;
    email: string;
    phone_country_code: string;
    phone_national_number: string;
    role: string;
    street_1: string;
    city: string;
    province: string;
    short_address: string;
    image?: File;
    remove_image?: boolean;
    survey: number;
    reassign_incomplete_invoice_reminders: number;
    invitation_language: string;
    custom_fields?: CustomFieldJsonDtoRow[];
}

// Schedule types (API contract)

// GET response: array of day objects
export interface ApiScheduleDay {
    day: string;
    is_open: number;
    start: string | null;
    end: string | null;
}

export type ApiScheduleResponse = ApiScheduleDay[];

// PUT body: keyed object with boolean is_open
export interface ApiScheduleDayWrite {
    is_open: boolean;
    start: string | null;
    end: string | null;
}

export interface ApiScheduleWrite {
    sunday: ApiScheduleDayWrite;
    monday: ApiScheduleDayWrite;
    tuesday: ApiScheduleDayWrite;
    wednesday: ApiScheduleDayWrite;
    thursday: ApiScheduleDayWrite;
    friday: ApiScheduleDayWrite;
    saturday: ApiScheduleDayWrite;
}

export interface UpdateScheduleDto extends ApiScheduleWrite {
    _method: "put";
}

// Clients list (GET .../client/clients paginated response)
export interface ClientListItemApi {
    id: number;
    status_key: number;
    status_value: string;
    first_name: string;
    last_name: string;
    company_name: string | null;
    number_of_addresses: number;
    /** VAT/account number available on the list endpoint for quick invoice checks. */
    vat_account_number?: string | null;
    vatAccountNumber?: string | null;
    /** Displayed as "last activity"; backend may send snake_case or camelCase */
    created_at?: string | null;
    createdAt?: string | null;
    last_active_at?: string | null;
    lastActiveAt?: string | null;
    updated_at?: string | null;
    updatedAt?: string | null;
    title_key?: number;
    title_value?: string;
    /** Client override; when null, invoice form uses Work Settings default. */
    default_payment_term_id?: number | null;
    defaultPaymentTermId?: number | null;
    is_company?: number | boolean;
    isCompany?: number | boolean;
}

export interface ClientsListMeta {
    current_page: number;
    from: number;
    last_page: number;
    links: Array<{
        url: string | null;
        label: string;
        page: number | null;
        active: boolean;
    }>;
    path: string;
    per_page: number;
    to: number;
    total: number;
}

export interface ClientsListLinks {
    first: string;
    last: string;
    prev: string | null;
    next: string | null;
}

export interface ClientsListStats {
    lead: number;
    active: number;
    all: number;
}

export interface ClientsListResponse {
    data: ClientListItemApi[];
    links: ClientsListLinks;
    meta: ClientsListMeta;
    stats: ClientsListStats;
}

export interface AllClientsListResponse {
    clients: ClientListItemApi[];
    links: ClientsListLinks;
    meta: ClientsListMeta;
    stats: ClientsListStats;
}

/** Row returned by GET .../member/clients/detailed-list — contains full contact + address data inline. */
export interface ClientDetailedListItemApi {
    id: number;
    title_key?: number | null;
    title_value?: string | null;
    first_name: string;
    last_name: string;
    company_name: string | null;
    is_company?: number | boolean;
    email?: string | null;
    /** Composed phone string some API versions return directly. */
    phone?: string | null;
    phone_country_code?: string | null;
    phone_national_number?: string | null;
    status_key?: number;
    status_value?: string;
    number_of_addresses?: number;
    addresses?: PropertyAddressApi[];
}

export interface ClientDetailedListResponse {
    clients: ClientDetailedListItemApi[];
}
// Clients
export interface ClientCommunicationSettingsApi {
    outstanding_quote_follow_ups: number;
    overdue_invoice_follow_ups: number;
    upcoming_assessment_or_visit_reminders: number;
    job_closure_follow_ups: number;
}

export interface ClientContactApi {
    id: number;
    title?: number;
    title_key?: number;
    title_value?: string;
    first_name: string;
    last_name: string;
    role: string;
    language?: number;
    language_key?: number;
    phone_country_code: string;
    phone_national_number: string;
    email?: string;
    is_billing?: boolean | number;
    job_closure_follow_ups?: number;
    upcoming_assessment_or_visit_reminders?: number;
    outstanding_quote_follow_ups?: number;
    overdue_invoice_follow_ups?: number;
}

export interface PropertyAddressApi {
    id: number;
    title: string;
    short_address?: string;
    street: string;
    city: string;
    province: string;
    is_billing?: boolean | number;
    client?: ClientDetailApi;
}

export interface PropertyAddressesListResponse {
    data: PropertyAddressApi[];
    links: ClientsListLinks;
    meta: ClientsListMeta;
}

export interface AllPropertyAddressesListResponse {
    addresses: PropertyAddressApi[];
    links: ClientsListLinks;
    meta: ClientsListMeta;
}

export interface PropertyAddressShowApi extends PropertyAddressApi {
    contacts?: ClientContactApi[];
    created_at?: string;
    custom_fields?: unknown[];
}

export interface PropertyAddressViewClientApi {
    id: number;
    title_key?: number;
    title_value?: string;
    status_key?: number;
    status_value?: string;
    first_name?: string;
    last_name?: string;
}

export interface PropertyAddressViewApi extends Omit<
    PropertyAddressApi,
    "client"
> {
    client?: PropertyAddressViewClientApi;
    contacts?: ClientContactApi[];
    created_at?: string;
    custom_fields?: unknown[];
}

export interface TagApi {
    id: number;
    name: string;
    /** Present on tenant tag list for filters (clients using this tag). */
    clients_count?: number;
}

export interface NoteApi {
    id: number;
    created_by: {
        first_name: string;
        last_name: string;
        image_url: string | null;
    };
    details: string;
    images: Array<{
        id?: number;
        url?: string;
        name?: string;
        size?: string | number;
    }>;
    created_at: string;
    attachments: NoteImage[];
    /**
     * Omitted on some list payloads. Backend may send:
     * - `[{ id, value }, ...]`
     * - `{ quotes?: { id, value } | number, jobs?: ..., invoices?: ... }`
     */
    related_links?:
        | { id: number; value: string }[]
        | Partial<
              Record<
                  "quotes" | "jobs" | "invoices",
                  number | { id: number; value: string }
              >
          >;
}

export interface NoteImage {
    id: number;
    url: string;
    name: string;
    /** API may send a byte count or a formatted string (e.g. "99.33 KB"). */
    size?: string | number;
}
export interface Note {
    id: string;
    authorFirstName: string;
    authorLastName: string;
    authorAvatar?: string;
    createdAt: string;
    content: string;
    images?: NoteImage[];
    /** Linked entity ids: quotes / jobs / invoices (see note modal). */
    related_links?: { quotes?: number; jobs?: number; invoices?: number };
}

/** Simplified contact shape returned by the view endpoint */
export interface ClientViewContactApi {
    id: number;
    title_key?: number;
    title_value?: string;
    first_name: string;
    last_name: string;
    phone_country_code: string;
    phone_national_number: string;
    email?: string;
}

/** Response shape from GET .../clients/view/:id */
export interface ClientViewApi {
    id: number;
    title: number;
    first_name: string;
    last_name: string;
    company_name: string | null;
    /**
     * View payload may send `TagApi[]`, snake_case (`tag_name`, `tag_id`), `{ data: [...] }`, or legacy string names only.
     * Mapper normalizes all of these.
     */
    tags?: TagApi[] | string[] | unknown;
    contacts: ClientViewContactApi[];
    notes: NoteApi[];
    created_at: string;
    title_key?: number;
    title_value?: string;
    status_key?: number;
    status_value?: string;
    phone_country_code: string;
    phone_national_number: string;
    email: string;
    /**
     * Optional pre-formatted strings for delete-confirmation (e.g. "1 address",
     * "3 jobs and 1 visits", "1 request") when the view API provides them.
     */
    client_name?: string;
    addresses?: string;
    jobs_and_visits?: string;
    requests?: string;
    custom_fields?: ClientCustomFieldViewRow[] | unknown;
    balance?: number | string | null;
    /** Lifetime Value (LTV): total value generated by the client. */
    lifetime_value?: number | string | null;
}

export interface ClientDetailApi {
    id: number;
    title: number | string;
    title_key?: number;
    first_name: string;
    last_name: string;
    company_name: string;
    is_company: number | boolean;
    language?: number;
    language_key?: number;
    email: string;
    phone_country_code: string;
    phone_national_number: string;
    lead_source_id: number | null;
    lead_source_name?: string | null;
    communication_settings: ClientCommunicationSettingsApi;
    contacts: ClientContactApi[];
    addresses: PropertyAddressApi[];
    tags?: TagApi[];
    notes?: NoteApi[];
    custom_fields?: unknown[];
    status_key?: number;
    status_value?: string;
    created_at?: string;
    updated_at?: string;
    title_value?: string;
    is_billing?: boolean | number;
    vat_account_number?: string;
    billing_address_id?: number | null;
    billing_contact_id?: number | null;
}

export type CustomFieldJsonValue =
    | string
    | number
    | boolean
    | string[]
    | Record<string, unknown>;

/** Option row inside a client custom field (view API). */
export interface ClientCustomFieldViewOption {
    id: number;
    value: string | null;
    is_default?: boolean;
}

/** Full custom field row returned by GET .../clients/view/:id (and similar). */
export interface ClientCustomFieldViewRow {
    id: number;
    title: string;
    type_key: string;
    default_value?: CustomFieldJsonValue | null;
    options: ClientCustomFieldViewOption[];
    value: CustomFieldJsonValue;
}

export interface CustomFieldJsonDtoRow {
    id: number | string;
    value: CustomFieldJsonValue;
}

export interface ClientCommunicationSettingsDto {
    outstanding_quote_follow_ups: boolean;
    overdue_invoice_follow_ups: boolean;
    upcoming_assessment_or_visit_reminders: boolean;
    job_closure_follow_ups: boolean;
}

export interface ClientContactDto {
    id?: number;
    title: number;
    first_name: string;
    last_name: string;
    role: string;
    language: number;
    phone_country_code: string;
    phone_national_number: string;
    email: string;
    job_closure_follow_ups: boolean;
    upcoming_assessment_or_visit_reminders: boolean;
    outstanding_quote_follow_ups: boolean;
    overdue_invoice_follow_ups: boolean;
}

export interface PropertyAddressDto {
    id?: number;
    title: string;
    short_address: string;
    street: string;
    city: string;
    province: string;
    is_billing?: boolean;
    custom_fields?: CustomFieldJsonDtoRow[];
}

export interface AddClientDto {
    title: number;
    first_name: string;
    last_name: string;
    company_name?: string | null;
    is_company: boolean;
    language: number;
    phone_country_code: string;
    phone_national_number: string;
    email: string;
    lead_source_id: number;
    /** API expects these four at root level, not nested */
    job_closure_follow_ups: boolean;
    upcoming_assessment_or_visit_reminders: boolean;
    outstanding_quote_follow_ups: boolean;
    overdue_invoice_follow_ups: boolean;
    contacts: ClientContactDto[];
    addresses: PropertyAddressDto[];
    custom_fields?: CustomFieldJsonDtoRow[];
    is_billing?: boolean;
    vat_account_number?: string;
}

export interface EditClientDto extends AddClientDto {
    _method?: "PUT" | "put";
}

export interface LeadSourceApi {
    id: number;
    name: string;
    /** When true or 1, user-defined; used instead of positional "first N built-in" heuristics. */
    is_custom?: boolean | number | null;
}

export interface CreateLeadSourceDto {
    name: string;
}

export interface UpdateLeadSourceDto {
    name: string;
}

export interface Timezone {
    id: number;
    label: string;
    code: string;
}

export interface ProfileCurrencyApi {
    code?: string;
    symbol?: string;
}

export type ProfileCurrencyValue = ProfileCurrencyApi;

/** Company branding on `GET …/member/profile` (`profile.company`). */
export interface ProfileCompanyApi {
    name?: string | null;
    name_en?: string | null;
    name_ar?: string | null;
    email?: string | null;
    phone_country_code?: string | null;
    phone_national_number?: string | null;
}

export interface ProfileDataApi {
    /** Signed-in user id from `GET …/member/profile`. */
    id?: number;
    full_name: string;
    currency: ProfileCurrencyValue;
    email: string;
    /** When `1`, the user's email is not verified yet (`email_status_value` often `"Pending"`). */
    email_status_key?: number;
    email_status_value?: string;
    /** When `false`, the user's email is not verified yet. */
    email_verified?: boolean;
    /** When `true`, the user's email is verified (`profile/me`). */
    is_verified?: boolean;
    /** @deprecated Prefer `company.name`. */
    company_name?: string;
    /** Preferred source for send-email `{{COMPANY_NAME}}`, `{{DEFAULT_EMAIL}}`, `{{COMPANY_PHONE}}`. */
    company?: ProfileCompanyApi | null;
    image_url: string | null;
    permissions: string[];
    features_flags: Record<string, boolean>;
    provisioning_status: number;
    role_key: number;
    role_value: string;
    status_key: number;
    status_value: string;
    regional_settings: {
        date_format: string;
        timezone: string;
    };
}

export interface Contact {
    id?: number;
    title: number | string;
    title_key?: number;
    first_name: string;
    last_name: string;
    role: string;
    language?: number;
    language_key?: number;
    phone_country_code: string;
    phone_national_number: string;
    email: string;
    is_billing?: boolean;
    outstanding_quote_follow_ups: boolean;
    overdue_invoice_follow_ups: boolean;
    upcoming_assessment_or_visit_reminders: boolean;
    job_closure_follow_ups: boolean;
}

// Products and Services (POST/PUT .../client/products-and-services)
export interface ProductServiceCreateRequest {
    item_type: number;
    name: string;
    description: string;
    cost: number;
    markup: number;
    unit_price: number;
    is_exempt_from_tax: boolean;
    is_online_booking_enabled: boolean;
    booking_type: number;
    service_duration: number;
    allow_quantity_selection: boolean;
    min_quantity: number;
    max_quantity: number;
}

/** Nested image payload from products-and-services show/list (when not a flat `image_url` string). */
export interface ProductServiceImageApi {
    id?: number;
    image_name?: string | null;
    image_size?: string | null;
    image_url?: string | null;
}

/** Slim row from GET .../member/products-and-services/list (catalog picker). */
export interface ProductServiceListRowApi {
    id: number;
    name: string;
    /** Shown under the name in the add-request catalog dropdown when present. */
    description?: string | null;
    item_type?: number;
    item_type_key?: number;
    item_type_value?: string | null;
    /** List endpoint alias for item_type_key (1 = product, 2 = service). */
    type_key?: number;
    /** List endpoint alias for item_type_value (e.g. "Product", "Service"). */
    type_value?: string | null;
    cost?: number | string | null;
    markup?: number | string | null;
    mark_up?: number | string | null;
    unit_price?: number | string | null;
    /** Some list responses send camelCase. */
    unitPrice?: number | string | null;
    image_url?: string | null;
}

/** Envelope for list endpoint when items live under `products_and_services`. */
export interface ProductsAndServicesListEnvelope {
    products_and_services?: ProductServiceListRowApi[];
    data?: ProductServiceApi[];
}

/** List item from GET .../member/products-and-services/list (snake_case) */
export interface ProductServiceApi {
    id: number;
    item_type?: number;
    /** Numeric key when backend sends item_type_key instead of item_type */
    item_type_key?: number;
    /** Display/key from backend (e.g. "product", "service") — use for form and type column */
    item_type_value?: string | null;
    /** Alias for item_type_key on some list/detail responses. */
    type_key?: number;
    /** Alias for item_type_value on some list/detail responses. */
    type_value?: string | null;
    name: string;
    description: string;
    cost: number;
    /** Some endpoints may send the snake_case alias instead. */
    mark_up?: number | string | null;
    markup: number;
    /** Metadata from list parsing so request-form defaults only apply when fields are absent. */
    hasExplicitCost?: boolean;
    hasExplicitMarkup?: boolean;
    unit_price: number;
    is_exempt_from_tax: boolean;
    is_online_booking_enabled: boolean;
    booking_type?: number;
    /** Show/detail often sends this instead of `booking_type`; may be numeric code or slug. */
    booking_type_key?: number | string;
    service_duration?: number;
    /** Numeric key when backend sends service_duration_key instead of service_duration (e.g. 150 for 2h 30m) */
    service_duration_key?: number;
    allow_quantity_selection: boolean;
    min_quantity: number;
    max_quantity: number;
    image_url?: string | null;
    /** Present on some show/detail responses next to `image_url`. */
    image_name?: string | null;
    image_size?: string | null;
    /** Some responses nest file metadata here instead of top-level `image_url`. */
    image?: ProductServiceImageApi | null;
}
