import { createSlice } from '@reduxjs/toolkit'
import type { RootState } from './store'

export const REGISTRATION_STORAGE_KEY = 'registration_progress'

/** Step number (4–8) → route path. Used to resume registration after OTP when user returns to app. */
export const REGISTER_STEP_ROUTES: Record<number, string> = {
  4: '/register/business',
  5: '/register/company-size',
  6: '/register/goals',
  7: '/register/focus',
  8: '/register/referral',
}

/** Returns the route for a registration step, or null if step has no route (e.g. 1–3). */
export function getRegistrationStepRoute(step: number): string | null {
  return REGISTER_STEP_ROUTES[step] ?? null
}

export interface RegistrationState {
  currentStep: number
  isComplete: boolean
  /** True after user clicked Finish; cleared when provisioning_status becomes 3. Used to redirect to loading page on reopen. */
  provisioningPending: boolean
  // Step 2
  firstName: string
  lastName: string
  phone: string
  phoneCode: string
  email: string
  // Step 3
  companyName: string
  industryKey: string
  companyWebsite: string
  // Step 4
  companySize: string
  yearsInBusiness: string
  // Step 5
  primaryGoal: string
  // Step 6
  focusAreas: string[]
  // Step 7
  referralSource: string
}

const initialState: RegistrationState = {
  currentStep: 1,
  isComplete: false,
  provisioningPending: false,
  firstName: '',
  lastName: '',
  phone: '',
  phoneCode: '+20',
  email: '',
  companyName: '',
  industryKey: '',
  companyWebsite: '',
  companySize: '',
  yearsInBusiness: '',
  primaryGoal: '',
  focusAreas: [],
  referralSource: '',
}

/** Load persisted registration state from localStorage (for hydration). */
export function loadRegistrationFromStorage(): Partial<RegistrationState> | null {
  try {
    const raw = localStorage.getItem(REGISTRATION_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<RegistrationState>
    if (parsed && typeof parsed.currentStep === 'number' && typeof parsed.isComplete === 'boolean') {
      return parsed
    }
    return null
  } catch {
    return null
  }
}

/** Clear persisted registration from localStorage. */
export function clearRegistrationStorage(): void {
  try {
    localStorage.removeItem(REGISTRATION_STORAGE_KEY)
  } catch {
    // ignore
  }
}

const registrationSlice = createSlice({
  name: 'registration',
  initialState,
  reducers: {
    setRegistrationData: (state, action: { payload: Partial<RegistrationState> }) => {
      return { ...state, ...action.payload }
    },
    setCurrentStep: (state, action: { payload: number }) => {
      state.currentStep = action.payload
    },
    resetRegistration: () => initialState,
  },
})

export const { setRegistrationData, setCurrentStep, resetRegistration } =
  registrationSlice.actions

export const getRegistration = (state: RootState) => state.registration

export default registrationSlice.reducer
