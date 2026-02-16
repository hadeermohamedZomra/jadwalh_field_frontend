/**
 * Shared TypeScript types for API responses
 */

export interface ApiResponse<T = any> {
  data: T
  message?: string
  success?: boolean
}

export interface PaginatedResponse<T> {
  data: T[]
  meta: {
    current_page: number
    last_page: number
    per_page: number
    total: number
  }
}

export interface ValidationError {
  [field: string]: string[]
}

export interface ApiError {
  message: string
  errors?: ValidationError
  status?: number
}

// User types
export interface User {
  id: number
  name: string
  email: string
  created_at?: string
  updated_at?: string
}

export interface CreateUserDto {
  name: string
  email: string
  password?: string
}

export interface UpdateUserDto {
  name?: string
  email?: string
}

// Auth types (OTP-based + Google, mirroring main app)
export interface LoginDto {
  email: string
  password: string
}

export interface RegisterDto {
  name: string
  email: string
  password: string
}

export interface AuthResponse {
  user: User
  token: string
}

// Sign in / send OTP (email only or with name for register)
export interface SignInInputs {
  phone?: string
  email?: string
  first_name?: string
  last_name?: string
}

/** Payload for {{url}}/:connection/client/signup */
export interface SignupPayload {
  first_name: string
  last_name: string
  phone_country_code: string
  phone_national_number: string
  email: string
}

export interface VerifyOtpInputs {
  phone?: string
  email?: string
  otp: string
}

export interface GoogleLoginInputs {
  email: string
  google_id: string
}

export interface GoogleAuthInputs {
  first_name: string
  last_name: string
  email: string
  google_id: string
  access_token: string
  refresh_token: string
  expire_token: string
  phone_code?: string
  phone_number?: string
}

// Registration step update payloads (PUT after initial POST)
export interface BusinessInfoData {
  company_name: string
  industry_id: number
  website?: string
}

export interface CompanySizeData {
  company_size: string
  years_in_business: string
}

export interface GoalsData {
  primary_goal: string
}

export interface FocusAreasData {
  focus_areas: string[]
}

export interface ReferralData {
  referral_source: string
}

/** Payload for POST {{url}}/:tenant/client/business-profile (all steps after verify OTP) */
export interface BusinessProfilePayload {
  first_name: string
  last_name: string
  phone: string
  phone_code: string
  email: string
  company_name: string
  industry_id: number | null
  company_website?: string
  company_size: string
  years_in_business: string
  primary_goal: string
  focus_areas: string[]
  referral_source: string
}

export interface Industry {
  id: number
  name: string
  code: string
}

export interface CompanyFormData {
  company_name: string
  phone_code: string
  phone_number: string
  email: string
  address_title: string
  street_1: string
  city: string
  province: string
  short_address: string
  country: string
  timezone: string
  date_format: string
  time_format: string
  first_day_of_week: string
}


export interface BusinessHours {
  sunday: { is_open: number, start: string | null, end: string | null }
  monday: { is_open: number, start: string | null, end: string | null }
  tuesday: { is_open: number, start: string | null, end: string | null }
  wednesday: { is_open: number, start: string | null, end: string | null }
  thursday: { is_open: number, start: string | null, end: string | null }
  friday: { is_open: number, start: string | null, end: string | null }
  saturday: { is_open: number, start: string | null, end: string | null }
}


